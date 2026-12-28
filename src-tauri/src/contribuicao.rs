use crate::{arquivos::id_para_arquivo, midias::decodificar};
use serde::Deserialize;
use serde_json::value::RawValue;
use std::collections::HashSet;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use tempfile::Builder;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Contribuicao {
    id: String,
    guia: String,
    catalogo: String,
    mapa: Option<String>,
    midias: Vec<Imagem>,
    relatorio: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Imagem {
    nome: String,
    dados: String,
}

#[derive(Deserialize)]
struct Entrada<'a> {
    id: String,
    #[serde(borrow)]
    ficha: &'a RawValue,
    #[serde(borrow)]
    mapa: Option<&'a RawValue>,
}

fn conferir_fontes(dados: &Contribuicao) -> Result<(), String> {
    let entrada = serde_json::from_str::<Entrada<'_>>(&dados.catalogo)
        .map_err(|_| "Entrada do catálogo inválida.")?;
    if entrada.id != dados.id
        || !entrada.ficha.get().starts_with('{')
        || entrada.mapa.is_some() != dados.mapa.is_some()
    {
        return Err("A entrada do catálogo diverge dos arquivos preparados.".into());
    }
    for fonte in std::iter::once(&dados.guia).chain(dados.mapa.iter()) {
        if serde_json::from_str::<&RawValue>(fonte).is_err() || !fonte.starts_with('{') {
            return Err("A fonte editorial precisa ser um objeto JSON.".into());
        }
    }
    Ok(())
}

fn gravar(caminho: &Path, bytes: &[u8]) -> Result<(), String> {
    OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(caminho)
        .and_then(|mut arquivo| {
            arquivo.write_all(bytes)?;
            arquivo.sync_all()
        })
        .map_err(|erro| format!("Falha ao gravar a contribuição. {erro}"))
}

fn criar_pasta(pasta: &Path) -> Result<(), String> {
    fs::create_dir(pasta).map_err(|erro| format!("Falha ao criar a pasta da contribuição. {erro}"))
}

pub fn exportar(pasta: &Path, dados: Contribuicao) -> Result<PathBuf, String> {
    let id = id_para_arquivo(Some(&dados.id)).ok_or("ID de guia inválido.")?;
    if id.starts_with('-')
        || id.ends_with('-')
        || id.contains("--")
        || !dados.midias.is_empty()
            && matches!(
                id,
                "con"
                    | "prn"
                    | "aux"
                    | "nul"
                    | "com1"
                    | "com2"
                    | "com3"
                    | "com4"
                    | "com5"
                    | "com6"
                    | "com7"
                    | "com8"
                    | "com9"
                    | "lpt1"
                    | "lpt2"
                    | "lpt3"
                    | "lpt4"
                    | "lpt5"
                    | "lpt6"
                    | "lpt7"
                    | "lpt8"
                    | "lpt9"
            )
    {
        return Err("O ID do guia é incompatível com nomes de pasta.".into());
    }
    if dados.guia.is_empty()
        || dados.catalogo.is_empty()
        || dados.relatorio.is_empty()
        || dados.mapa.as_ref().is_some_and(String::is_empty)
    {
        return Err("A contribuição está incompleta.".into());
    }
    conferir_fontes(&dados)?;
    let mut nomes = HashSet::new();
    for imagem in &dados.midias {
        if !nomes.insert(&imagem.nome) {
            return Err("Duas imagens têm o mesmo destino.".into());
        }
        let url = format!(
            "https://kawan-bastos.github.io/casa-da-platina/midias/{id}/{}",
            imagem.nome
        );
        let referencia = format!("\"{url}\"");
        if !dados.guia.contains(&referencia)
            && !dados.catalogo.contains(&referencia)
            && !dados
                .mapa
                .as_ref()
                .is_some_and(|mapa| mapa.contains(&referencia))
        {
            return Err("O destino de uma imagem não corresponde aos arquivos preparados.".into());
        }
    }
    let destino = Builder::new()
        .prefix(&format!("contribuicao-{id}-"))
        .tempdir_in(pasta)
        .map_err(|erro| format!("Não foi possível criar uma pasta exclusiva. {erro}"))?;
    let raiz = destino.path();
    let marcador = raiz.join("EXPORTACAO-INCOMPLETA.txt");
    gravar(
        &marcador,
        b"Exportacao incompleta. Gere uma nova contribuicao.",
    )?;
    let conteudo = raiz.join("conteudo");
    criar_pasta(&conteudo)?;
    gravar(
        &conteudo.join(format!("guia-{id}.json")),
        dados.guia.as_bytes(),
    )?;
    #[cfg(test)]
    crate::arquivos::ensaio::interromper("contribuicao");
    gravar(
        &raiz.join("entrada-catalogo.json"),
        dados.catalogo.as_bytes(),
    )?;
    if let Some(mapa) = dados.mapa {
        gravar(&conteudo.join(format!("mapa-{id}.json")), mapa.as_bytes())?;
    }
    if !dados.midias.is_empty() {
        let midias = conteudo.join("midias");
        criar_pasta(&midias)?;
        let pasta_do_guia = midias.join(id);
        criar_pasta(&pasta_do_guia)?;
        let mut total = 0;
        for imagem in dados.midias {
            let bytes = decodificar(&imagem.nome, &imagem.dados)?;
            total += bytes.len();
            if total > 32 * 1024 * 1024 {
                return Err("As imagens excedem 32 MiB.".into());
            }
            gravar(&pasta_do_guia.join(imagem.nome), &bytes)?;
        }
    }
    gravar(
        &raiz.join("relatorio-de-exportacao.md"),
        dados.relatorio.as_bytes(),
    )?;
    fs::remove_file(marcador)
        .map_err(|erro| format!("Não foi possível concluir a exportação. {erro}"))?;
    Ok(destino.keep())
}

#[cfg(test)]
mod testes {
    use super::*;

    fn pacote() -> Contribuicao {
        Contribuicao {
            id: "farol".into(),
            guia: r#"{"ficha":{"capa":"https://kawan-bastos.github.io/casa-da-platina/midias/farol/capa.png"}}"#.into(),
            catalogo: r#"{"id":"farol","ficha":{"formato":1}}"#.into(),
            mapa: None,
            midias: vec![Imagem {
                nome: "capa.png".into(),
                dados: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=".into(),
            }],
            relatorio: "# Relatório".into(),
        }
    }

    #[test]
    fn contribuicao_interrompida_conserva_aviso_e_permite_nova_tentativa() {
        const TESTE: &str = "contribuicao::testes::contribuicao_interrompida_conserva_aviso_e_permite_nova_tentativa";
        if std::env::var_os("STUDIO_TESTE_CONTRIBUICAO").is_some() {
            crate::arquivos::ensaio::CORTE.set(Some("contribuicao"));
            exportar(Path::new("."), pacote()).unwrap();
            panic!("O processo deveria ter sido interrompido");
        }
        let pasta = tempfile::tempdir().unwrap();
        let estado = std::process::Command::new(std::env::current_exe().unwrap())
            .args(["--exact", TESTE])
            .current_dir(pasta.path())
            .env("STUDIO_TESTE_CONTRIBUICAO", "1")
            .status()
            .unwrap();
        assert_eq!(estado.code(), Some(73));
        let parcial = fs::read_dir(pasta.path())
            .unwrap()
            .next()
            .unwrap()
            .unwrap()
            .path();
        assert!(parcial.join("EXPORTACAO-INCOMPLETA.txt").is_file());
        assert!(parcial.join("conteudo/guia-farol.json").is_file());
        assert!(!parcial.join("entrada-catalogo.json").exists());
        let completa = exportar(pasta.path(), pacote()).unwrap();
        assert_ne!(parcial, completa);
        assert!(!completa.join("EXPORTACAO-INCOMPLETA.txt").exists());
        assert!(parcial.join("EXPORTACAO-INCOMPLETA.txt").exists());
    }

    #[test]
    fn cada_tentativa_cria_uma_pasta_exclusiva() {
        let pasta = tempfile::tempdir().unwrap();
        let primeiro = exportar(pasta.path(), pacote()).unwrap();
        let segundo = exportar(pasta.path(), pacote()).unwrap();
        assert_ne!(primeiro, segundo);
        assert!(primeiro.join("conteudo/guia-farol.json").is_file());
        assert!(primeiro.join("conteudo/midias/farol/capa.png").is_file());
        assert!(primeiro.join("entrada-catalogo.json").is_file());
        assert!(primeiro.join("relatorio-de-exportacao.md").is_file());
        assert!(!primeiro.join("EXPORTACAO-INCOMPLETA.txt").exists());
        assert!(!primeiro.join("conteudo/mapa-farol.json").exists());
        assert!(!primeiro.join("conteudo/catalogo-dos-guias.json").exists());
    }

    #[test]
    fn recusa_nomes_inseguros_colisoes_e_imagem_corrompida() {
        let pasta = tempfile::tempdir().unwrap();
        let mut dados = pacote();
        dados.id = "../fora".into();
        assert!(exportar(pasta.path(), dados).is_err());
        let mut dados = pacote();
        dados.midias[0].nome = "../fora.png".into();
        assert!(exportar(pasta.path(), dados).is_err());
        let mut dados = pacote();
        dados.midias.extend(pacote().midias);
        assert!(exportar(pasta.path(), dados).is_err());
        let mut dados = pacote();
        dados.midias[0].dados = "invalido".into();
        assert!(exportar(pasta.path(), dados).is_err());
        assert_eq!(fs::read_dir(pasta.path()).unwrap().count(), 0);
    }

    #[test]
    fn falha_de_escrita_preserva_o_arquivo_existente() {
        let pasta = tempfile::tempdir().unwrap();
        let caminho = pasta.path().join("existente");
        gravar(&caminho, b"antes").unwrap();
        assert!(gravar(&caminho, b"depois").is_err());
        assert_eq!(fs::read(caminho).unwrap(), b"antes");
    }
}
