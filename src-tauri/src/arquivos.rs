use serde::{Deserialize, Serialize};
use serde_json::value::RawValue;
use std::fs::{self, File, OpenOptions};
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use tempfile::Builder;

pub const EXTENSAO: &str = "platina-studio";
const LIMITE_FONTE: u64 = 16 * 1024 * 1024;
pub const LIMITE_PROJETO: u64 = 128 * 1024 * 1024;

#[derive(Serialize)]
pub struct ArquivoLido {
    pub nome: String,
    pub texto: String,
}

pub fn ler_texto(caminho: &Path, limite: u64) -> Result<String, String> {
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
    if projeto {
        validar_extensao(caminho)?;
    }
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
    formato: String,
    versao_projeto: u32,
    revisao_contrato: String,
    tipo: String,
    #[serde(borrow, default, deserialize_with = "campo_bruto")]
    rascunho: Option<&'a RawValue>,
    #[serde(borrow, default, deserialize_with = "campo_bruto")]
    original: Option<&'a RawValue>,
    #[serde(borrow, default, deserialize_with = "campo_bruto")]
    origem: Option<&'a RawValue>,
    #[serde(borrow, default, deserialize_with = "campo_bruto")]
    formato_origem: Option<&'a RawValue>,
}

fn campo_bruto<'a, D: serde::Deserializer<'a>>(campo: D) -> Result<Option<&'a RawValue>, D::Error> {
    <&RawValue>::deserialize(campo).map(Some)
}

#[derive(Deserialize)]
struct DadosDoGuia<'a> {
    #[serde(borrow)]
    guia: &'a RawValue,
    #[serde(borrow, default, deserialize_with = "campo_bruto")]
    catalogo: Option<&'a RawValue>,
    #[serde(borrow, default, deserialize_with = "campo_bruto")]
    mapa: Option<&'a RawValue>,
}

#[derive(Deserialize)]
struct Guia<'a> {
    #[serde(borrow, rename = "ficha")]
    _ficha: &'a RawValue,
}

fn tem_guia(campo: &RawValue) -> bool {
    campo.get().starts_with('{')
        && serde_json::from_str::<DadosDoGuia<'_>>(campo.get()).is_ok_and(|dados| {
            dados.guia.get().starts_with('{')
                && serde_json::from_str::<Guia<'_>>(dados.guia.get()).is_ok()
                && [dados.catalogo, dados.mapa]
                    .into_iter()
                    .flatten()
                    .all(|campo| campo.get().starts_with('{'))
        })
}

pub fn eh_projeto(texto: &str) -> bool {
    serde_json::from_str::<Cabecalho<'_>>(texto.trim_start_matches('\u{feff}')).is_ok_and(|item| {
        item.formato == "casa-da-platina-studio"
            && item.versao_projeto == 1
            && item.revisao_contrato.len() == 40
            && item
                .revisao_contrato
                .bytes()
                .all(|c| c.is_ascii_digit() || (b'a'..=b'f').contains(&c))
            && match item.tipo.as_str() {
                "guia" => item.rascunho.is_some_and(tem_guia) && item.original.is_none_or(tem_guia),
                "leitura" => {
                    item.original.is_some()
                        && item
                            .origem
                            .is_some_and(|origem| origem.get().starts_with('"'))
                        && item
                            .formato_origem
                            .and_then(|formato| serde_json::from_str::<String>(formato.get()).ok())
                            .is_some_and(|formato| {
                                matches!(
                                    formato.as_str(),
                                    "guia legado"
                                        | "pacote local instalável"
                                        | "formato desconhecido"
                                )
                            })
                }
                _ => false,
            }
    })
}

pub fn validar_extensao(caminho: &Path) -> Result<(), String> {
    if !caminho
        .extension()
        .is_some_and(|extensao| extensao.eq_ignore_ascii_case(EXTENSAO))
    {
        return Err(format!(
            "Use a extensão .{EXTENSAO} para salvar um projeto."
        ));
    }
    Ok(())
}

pub fn validar_projeto(texto: &str) -> Result<(), String> {
    if texto.len() as u64 > LIMITE_PROJETO || !eh_projeto(texto) {
        return Err("O projeto excede o limite de 128 MiB ou tem um cabeçalho inválido.".into());
    }
    Ok(())
}

pub fn ler_destino(caminho: &Path) -> Result<Option<String>, String> {
    validar_extensao(caminho)?;
    match fs::symlink_metadata(caminho) {
        Ok(item) if item.is_file() && !item.is_symlink() => {
            let texto = ler_texto(caminho, LIMITE_PROJETO)?;
            validar_projeto(&texto)?;
            Ok(Some(texto))
        }
        Ok(_) => Err("Escolha um arquivo de projeto regular do Studio.".into()),
        Err(erro) if erro.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(erro) => Err(format!("Não foi possível verificar o destino. {erro}")),
    }
}

#[cfg(test)]
pub mod ensaio {
    use std::cell::Cell;

    thread_local! {
        pub static CORTE: Cell<Option<&'static str>> = const { Cell::new(None) };
    }

    pub fn interromper(etapa: &str) {
        if CORTE.get() == Some(etapa) {
            std::process::exit(73);
        }
    }
}

pub fn gravar_atomico(
    caminho: &Path,
    partes: &[&[u8]],
    antes_de_publicar: impl FnOnce() -> Result<bool, String>,
) -> Result<(), String> {
    let pasta = caminho.parent().ok_or("Selecione a pasta do projeto.")?;
    #[cfg(test)]
    ensaio::interromper("antes");
    let mut temporario = Builder::new()
        .prefix(".studio-gravacao-")
        .tempfile_in(pasta)
        .map_err(|erro| format!("Não foi possível preparar a gravação. {erro}"))?;
    #[cfg(test)]
    if ensaio::CORTE.get() == Some("parcial") {
        temporario
            .write_all(&partes[0][..partes[0].len() / 2])
            .unwrap();
        ensaio::interromper("parcial");
    }
    partes
        .iter()
        .try_for_each(|parte| temporario.write_all(parte))
        .and_then(|()| {
            #[cfg(test)]
            {
                ensaio::interromper("escrito");
                if ensaio::CORTE.get() == Some("sincronizacao") {
                    return Err(io::Error::other("Falha simulada de sincronização"));
                }
            }
            temporario.as_file().sync_all()
        })
        .map_err(|erro| format!("Não foi possível gravar o projeto. {erro}"))?;
    let substituir = antes_de_publicar()?;
    #[cfg(test)]
    ensaio::interromper("verificado");
    publicar(temporario, caminho, substituir)
        .map_err(|erro| format!("Não foi possível concluir a gravação. {erro}"))?;
    #[cfg(test)]
    ensaio::interromper("publicado");
    Ok(())
}

#[cfg(windows)]
fn publicar(
    temporario: tempfile::NamedTempFile,
    caminho: &Path,
    substituir: bool,
) -> io::Result<()> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::{
        MoveFileExW, SetFileAttributesW, FILE_ATTRIBUTE_NORMAL, MOVEFILE_REPLACE_EXISTING,
        MOVEFILE_WRITE_THROUGH,
    };

    // Fecha o handle do temporário antes de mover. TempPath remove a sobra em caso de falha.
    let origem = temporario.into_temp_path();
    let amplo = |caminho: &Path| {
        caminho
            .as_os_str()
            .encode_wide()
            .chain([0])
            .collect::<Vec<_>>()
    };
    let (origem_ampla, destino_amplo) = (amplo(&origem), amplo(caminho));
    let flags = MOVEFILE_WRITE_THROUGH
        | if substituir {
            MOVEFILE_REPLACE_EXISTING
        } else {
            0
        };
    // Os caminhos são UTF-16 terminados em NUL e permanecem vivos durante a chamada.
    if unsafe { SetFileAttributesW(origem_ampla.as_ptr(), FILE_ATTRIBUTE_NORMAL) } == 0
        || unsafe { MoveFileExW(origem_ampla.as_ptr(), destino_amplo.as_ptr(), flags) } == 0
    {
        return Err(io::Error::last_os_error());
    }
    Ok(())
}

#[cfg(not(windows))]
fn publicar(
    temporario: tempfile::NamedTempFile,
    caminho: &Path,
    substituir: bool,
) -> io::Result<()> {
    let resultado = if substituir {
        temporario.persist(caminho)
    } else {
        temporario.persist_noclobber(caminho)
    };
    resultado.map_err(|erro| erro.error)?;
    File::open(caminho.parent().expect("destino com pasta"))?.sync_all()
}

pub fn salvar(caminho: &Path, texto: &str, anterior: Option<&str>) -> Result<(), String> {
    validar_extensao(caminho)?;
    validar_projeto(texto)?;
    gravar_atomico(caminho, &[texto.as_bytes()], || {
        let atual = ler_destino(caminho)?;
        if atual.as_deref() != anterior {
            return Err("O arquivo mudou ou foi movido desde a última leitura. Use Salvar como para proteger sua cópia.".into());
        }
        Ok(atual.is_some())
    })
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
        let primeiro = r#"{"formato":"casa-da-platina-studio","versaoProjeto":1,"revisaoContrato":"b6020645d944047829c8f04c8f45bf6b5e5da891","tipo":"guia","rascunho":{"guia":{"ficha":null,"futuro":1e400}}}"#;
        salvar(&caminho, primeiro, None).unwrap();
        let segundo = primeiro.replace("1e400", "-0");
        salvar(&caminho, &segundo, Some(primeiro)).unwrap();
        assert_eq!(ler(&caminho, true).unwrap().texto, segundo);
        let outro = pasta.path().join("original.platina-studio");
        fs::write(&outro, r#"{"ficha":{}}"#).unwrap();
        assert!(salvar(&outro, primeiro, None).is_err());
        assert_eq!(fs::read_to_string(outro).unwrap(), r#"{"ficha":{}}"#);
        assert!(salvar(&pasta.path().join("guia.json"), primeiro, None).is_err());
    }

    #[test]
    fn falhas_antes_e_durante_a_publicacao_preservam_os_bytes_anteriores() {
        let pasta = tempfile::tempdir().unwrap();
        let caminho = pasta.path().join("projeto");
        fs::write(&caminho, "última cópia").unwrap();

        let conflito = gravar_atomico(&caminho, &[b"nova revisao"], || Err("conflito".into()));
        assert!(conflito.is_err());
        let ja_existe = gravar_atomico(&caminho, &[b"nova revisao"], || Ok(false));
        assert!(ja_existe.is_err());
        #[cfg(windows)]
        {
            use std::os::windows::fs::OpenOptionsExt;
            let _aberto = OpenOptions::new()
                .read(true)
                .share_mode(1)
                .open(&caminho)
                .unwrap();
            assert!(gravar_atomico(&caminho, &[b"nova revisao"], || Ok(true)).is_err());
        }
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "última cópia");
        assert_eq!(fs::read_dir(pasta.path()).unwrap().count(), 1);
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
