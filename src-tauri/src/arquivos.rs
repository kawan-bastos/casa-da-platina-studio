use serde::{Deserialize, Serialize};
use std::fs::{self, File, OpenOptions};
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use tempfile::{Builder, NamedTempFile};

pub const EXTENSAO: &str = "platina-studio";
const LIMITE_FONTE: u64 = 16 * 1024 * 1024;
const LIMITE_PROJETO: u64 = 128 * 1024 * 1024;

#[derive(Serialize)]
pub struct ArquivoLido {
    nome: String,
    texto: String,
}

fn ler_texto(caminho: &Path, limite: u64) -> Result<String, String> {
    let dados = fs::metadata(caminho)
        .map_err(|erro| format!("Não foi possível abrir o arquivo. {erro}"))?;
    if !dados.is_file() || dados.len() > limite {
        return Err(format!(
            "Selecione um arquivo de até {} MiB.",
            limite / (1024 * 1024)
        ));
    }
    let mut bytes = Vec::new();
    File::open(caminho)
        .and_then(|arquivo| arquivo.take(limite + 1).read_to_end(&mut bytes))
        .map_err(|erro| format!("Não foi possível ler o arquivo. {erro}"))?;
    if bytes.len() as u64 > limite {
        return Err("O arquivo excede o limite de leitura.".into());
    }
    String::from_utf8(bytes).map_err(|_| "Salve o arquivo como UTF-8 e tente novamente.".into())
}

pub fn ler(caminho: &Path, projeto: bool) -> Result<ArquivoLido, String> {
    Ok(ArquivoLido {
        nome: caminho
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .into_owned(),
        texto: ler_texto(
            caminho,
            if projeto {
                LIMITE_PROJETO
            } else {
                LIMITE_FONTE
            },
        )?,
    })
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Cabecalho<'a> {
    formato: &'a str,
    versao_projeto: u32,
}

fn eh_projeto(texto: &str) -> bool {
    serde_json::from_str::<Cabecalho<'_>>(texto.trim_start_matches('\u{feff}'))
        .is_ok_and(|item| item.formato == "casa-da-platina-studio" && item.versao_projeto == 1)
}

pub fn salvar(caminho: &Path, texto: &str) -> Result<(), String> {
    if !caminho
        .extension()
        .is_some_and(|extensao| extensao.eq_ignore_ascii_case(EXTENSAO))
    {
        return Err(format!(
            "Use a extensão .{EXTENSAO} para salvar um projeto."
        ));
    }
    if texto.len() as u64 > LIMITE_PROJETO || !eh_projeto(texto) {
        return Err("O projeto excede o limite de 128 MiB ou tem um cabeçalho inválido.".into());
    }
    let substituir =
        match fs::symlink_metadata(caminho) {
            Ok(item) if item.is_file() && eh_projeto(&ler_texto(caminho, LIMITE_PROJETO)?) => true,
            Ok(_) => return Err(
                "Escolha outro nome. O destino já existe e não é um projeto compatível do Studio."
                    .into(),
            ),
            Err(erro) if erro.kind() == io::ErrorKind::NotFound => false,
            Err(erro) => return Err(format!("Não foi possível verificar o destino. {erro}")),
        };
    let pasta = caminho.parent().ok_or("Selecione a pasta do projeto.")?;
    let mut temporario = NamedTempFile::new_in(pasta)
        .map_err(|erro| format!("Não foi possível preparar a gravação. {erro}"))?;
    temporario
        .write_all(texto.as_bytes())
        .and_then(|()| temporario.as_file().sync_all())
        .map_err(|erro| format!("Não foi possível gravar o projeto. {erro}"))?;
    let resultado = if substituir {
        temporario.persist(caminho)
    } else {
        temporario.persist_noclobber(caminho)
    };
    resultado
        .map(|_| ())
        .map_err(|erro| format!("Não foi possível concluir a gravação. {}", erro.error))
}

// Esta verificação protege nomes de arquivos no IPC, independentemente da validação editorial.
pub fn id_para_arquivo(id: Option<&str>) -> Option<&str> {
    id.filter(|id| {
        !id.is_empty()
            && id.len() <= 100
            && id
                .bytes()
                .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
    })
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ArquivosExportados {
    id: Option<String>,
    guia: Option<String>,
    catalogo: Option<String>,
    mapa: Option<String>,
    original: Option<String>,
}

pub fn exportar(pasta: &Path, dados: ArquivosExportados) -> Result<PathBuf, String> {
    let id = id_para_arquivo(dados.id.as_deref());
    if dados.id.is_some() && id.is_none() {
        return Err("O ID contém caracteres incompatíveis com nomes de arquivo.".into());
    }
    let arquivos = match (dados.guia, dados.original) {
        (Some(guia), None) => [
            ("guia", Some(guia)),
            ("catalogo", dados.catalogo),
            ("mapa", dados.mapa),
        ],
        (None, Some(original)) if dados.catalogo.is_none() && dados.mapa.is_none() => [
            ("original", Some(original)),
            ("catalogo", None),
            ("mapa", None),
        ],
        _ => return Err("Não há dados exportáveis neste projeto.".into()),
    };
    let sufixo = id.map_or_else(String::new, |id| format!("-{id}"));
    let destino = Builder::new()
        .prefix(&format!("studio{sufixo}-"))
        .tempdir_in(pasta)
        .map_err(|erro| format!("Não foi possível criar a pasta de exportação. {erro}"))?;
    for (tipo, texto) in arquivos {
        if let Some(texto) = texto {
            let arquivo = destino.path().join(format!("{tipo}{sufixo}.json"));
            OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(arquivo)
                .and_then(|mut arquivo| {
                    arquivo
                        .write_all(texto.as_bytes())
                        .and_then(|()| arquivo.sync_all())
                })
                .map_err(|erro| format!("Não foi possível exportar {tipo}. {erro}"))?;
        }
    }
    Ok(destino.keep())
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn salva_e_reabre_projetos_sem_sobrescrever_arquivos_de_outro_formato() {
        let pasta = tempfile::tempdir().unwrap();
        let caminho = pasta.path().join("guia-teste.platina-studio");
        let primeiro = r#"{"formato":"casa-da-platina-studio","versaoProjeto":1,"rascunho":1e400}"#;
        salvar(&caminho, primeiro).unwrap();
        let segundo = primeiro.replace("1e400", "-0");
        salvar(&caminho, &segundo).unwrap();
        assert_eq!(ler(&caminho, true).unwrap().texto, segundo);
        let outro = pasta.path().join("original.platina-studio");
        fs::write(&outro, r#"{"ficha":{}}"#).unwrap();
        assert!(salvar(&outro, primeiro).is_err());
        assert_eq!(fs::read_to_string(outro).unwrap(), r#"{"ficha":{}}"#);
        assert!(salvar(&pasta.path().join("guia.json"), primeiro).is_err());
    }

    #[test]
    fn exporta_copias_em_pastas_novas_e_aceita_apenas_nomes_seguros() {
        let pasta = tempfile::tempdir().unwrap();
        let dados = |id: &str| ArquivosExportados {
            id: Some(id.into()),
            guia: Some("{}\n".into()),
            catalogo: Some("{}\n".into()),
            mapa: Some("{}\n".into()),
            original: None,
        };
        assert!(exportar(pasta.path(), dados("../fora")).is_err());
        let primeira = exportar(pasta.path(), dados("elden-ring")).unwrap();
        let segunda = exportar(pasta.path(), dados("elden-ring")).unwrap();
        assert_ne!(primeira, segunda);
        assert_eq!(
            fs::read_to_string(segunda.join("guia-elden-ring.json")).unwrap(),
            "{}\n"
        );
        assert!(segunda.join("catalogo-elden-ring.json").exists());
        assert!(segunda.join("mapa-elden-ring.json").exists());
    }
}
