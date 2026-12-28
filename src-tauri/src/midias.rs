use base64::{engine::general_purpose::STANDARD, Engine};
use serde::Serialize;
use std::fs::File;
use std::io::Read;
use std::path::Path;
use tauri::WebviewWindow;
use tauri_plugin_dialog::DialogExt;

const LIMITE: u64 = 12 * 1024 * 1024;

#[derive(Serialize)]
pub struct Imagem {
    nome: String,
    dados: String,
}

fn ler(caminho: &Path) -> Result<Imagem, String> {
    let nome = caminho
        .file_name()
        .and_then(|nome| nome.to_str())
        .filter(|nome| nome.len() <= 255 && !nome.chars().any(char::is_control))
        .ok_or("Escolha uma imagem com nome válido.")?;
    let extensao = caminho
        .extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or_default();
    let arquivo = File::open(caminho).map_err(|_| "Não foi possível abrir a imagem.")?;
    let info = arquivo
        .metadata()
        .map_err(|_| "Não foi possível consultar a imagem.")?;
    if !info.is_file() || info.len() == 0 || info.len() > LIMITE {
        return Err("Escolha uma imagem regular, não vazia, de até 12 MiB.".into());
    }
    let mut bytes = Vec::new();
    arquivo
        .take(LIMITE + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| "Não foi possível ler a imagem.")?;
    if bytes.len() as u64 != info.len() {
        return Err("O arquivo mudou durante a leitura. Selecione-o novamente.".into());
    }
    let extensao = extensao.to_ascii_lowercase();
    if !formato_valido(&extensao, &bytes) {
        return Err(
            "O conteúdo não corresponde a uma imagem PNG, JPEG, WebP ou AVIF válida.".into(),
        );
    }
    Ok(Imagem {
        nome: nome.to_owned(),
        dados: STANDARD.encode(bytes),
    })
}

fn formato_valido(extensao: &str, bytes: &[u8]) -> bool {
    match extensao {
        "png" => bytes.starts_with(b"\x89PNG\r\n\x1a\n") && bytes.ends_with(b"IEND\xaeB\x60\x82"),
        "jpg" | "jpeg" => bytes.starts_with(b"\xff\xd8\xff") && bytes.ends_with(b"\xff\xd9"),
        "webp" => {
            bytes.starts_with(b"RIFF")
                && bytes.get(8..12) == Some(&b"WEBP"[..])
                && bytes.get(4..8).is_some_and(|t| {
                    u32::from_le_bytes([t[0], t[1], t[2], t[3]]) as usize == bytes.len() - 8
                })
        }
        "avif" => bytes.get(4..8) == Some(&b"ftyp"[..]) && bytes.get(8..12) == Some(&b"avif"[..]),
        _ => false,
    }
}

pub fn decodificar(nome: &str, dados: &str) -> Result<Vec<u8>, String> {
    let (base, extensao) = nome.rsplit_once('.').ok_or("Nome de destino inválido.")?;
    if base.is_empty()
        || nome.len() > 150
        || !base
            .bytes()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
        || dados.len() as u64 > LIMITE * 4 / 3
    {
        return Err("Nome ou tamanho de imagem inválido.".into());
    }
    let bytes = STANDARD
        .decode(dados)
        .map_err(|_| "A imagem do projeto está corrompida.")?;
    if !formato_valido(extensao, &bytes) {
        return Err("A imagem do projeto está corrompida.".into());
    }

    Ok(bytes)
}

#[tauri::command]
pub async fn copiar_imagem(
    janela: WebviewWindow,
    nome: String,
    dados: String,
) -> Result<bool, String> {
    crate::executar(move || {
        let bytes = decodificar(&nome, &dados)?;
        let Some(arquivo) = janela
            .dialog()
            .file()
            .set_parent(&janela)
            .set_title("Salvar cópia da imagem para revisão")
            .set_file_name(&nome)
            .blocking_save_file()
        else {
            return Ok(false);
        };
        let caminho = arquivo
            .into_path()
            .map_err(|_| "Selecione um caminho local.")?;
        if caminho.file_name().and_then(|n| n.to_str()) != Some(nome.as_str()) {
            return Err(
                "Mantenha o nome preparado para que o endereço corresponda ao arquivo.".into(),
            );
        }
        gravar_copia(&caminho, &bytes)?;
        Ok(true)
    })
    .await
}

fn gravar_copia(caminho: &Path, bytes: &[u8]) -> Result<(), String> {
    let pasta = caminho.parent().ok_or("Selecione a pasta de destino.")?;
    let mut temporario = tempfile::NamedTempFile::new_in(pasta)
        .map_err(|_| "Não foi possível criar a cópia temporária.")?;
    std::io::Write::write_all(&mut temporario, bytes)
        .and_then(|()| temporario.as_file().sync_all())
        .map_err(|_| "Não foi possível gravar a imagem.")?;
    temporario
        .persist_noclobber(caminho)
        .map_err(|_| "A cópia falhou. Confira se o arquivo já existe ou escolha outra pasta.")?;
    Ok(())
}

#[tauri::command]
pub async fn selecionar_imagem(janela: WebviewWindow) -> Result<Option<Imagem>, String> {
    crate::executar(move || {
        let Some(arquivo) = janela
            .dialog()
            .file()
            .set_parent(&janela)
            .set_title("Importar imagem para o projeto")
            .add_filter("Imagens", &["png", "jpg", "jpeg", "webp", "avif"])
            .blocking_pick_file()
        else {
            return Ok(None);
        };
        let caminho = arquivo
            .into_path()
            .map_err(|_| "Selecione um arquivo local.")?;
        ler(&caminho).map(Some)
    })
    .await
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn copia_png_sem_sobrescrever_arquivo_existente() {
        let pasta = tempfile::tempdir().unwrap();
        let origem = pasta.path().join("capa.png");
        let copia = pasta.path().join("capa-2.png");
        let png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";
        let bytes = STANDARD.decode(png).unwrap();
        std::fs::write(&origem, &bytes).unwrap();
        assert_eq!(ler(&origem).unwrap().dados, png);
        gravar_copia(&copia, &bytes).unwrap();
        assert!(gravar_copia(&copia, b"outro").is_err());
        assert_eq!(std::fs::read(origem).unwrap(), bytes);
        assert_eq!(std::fs::read(copia).unwrap(), bytes);
    }

    #[test]
    fn rejeita_extensao_incompativel_e_arquivo_grande_sem_alterar_origem() {
        let pasta = tempfile::tempdir().unwrap();
        let caminho = pasta.path().join("capa.png");
        std::fs::write(&caminho, b"<svg/>").unwrap();
        assert!(ler(&caminho).is_err());
        assert_eq!(std::fs::read(&caminho).unwrap(), b"<svg/>");
        File::create(&caminho).unwrap().set_len(LIMITE + 1).unwrap();
        assert!(ler(&caminho).is_err());
    }
}
