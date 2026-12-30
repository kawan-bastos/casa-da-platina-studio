use crate::{arquivos, armazenar, executar};
use serde::Deserialize;
use std::io::{BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::mpsc;
use std::thread;
use std::time::{Duration, Instant};
use tauri::WebviewWindow;
use tauri_plugin_dialog::DialogExt;

const INCOMPATIVEL: &str = "Selecione uma versão da Casa da Platina com suporte ao protocolo editorial 1.";
const LIMITE_PEDIDO_MIB: usize = 96;
const PRAZO: Duration = Duration::from_secs(30);

fn escolher(janela: &WebviewWindow, preferencia: &Path, trocar: bool) -> Result<Option<PathBuf>, String> {
    if !trocar && preferencia.exists() {
        let texto = arquivos::ler_texto(preferencia, 256 * 1024)?;
        let caminho = serde_json::from_str(&texto)
            .map_err(|_| "Preferência inválida. Use Trocar executável.")?;
        return Ok(Some(caminho));
    }
    janela
        .dialog()
        .file()
        .set_parent(janela)
        .set_title("Selecione a Casa da Platina com suporte ao modo editorial")
        .add_filter("Executável do Windows", &["exe"])
        .blocking_pick_file()
        .map(|arquivo| arquivo.into_path().map_err(|_| "Selecione um executável local.".into()))
        .transpose()
}

fn executavel(caminho: &Path) -> Result<PathBuf, String> {
    let ausente = "O executável da Casa da Platina está indisponível. Use Trocar executável.";
    if !caminho.is_absolute() || !caminho.is_file() {
        return Err(ausente.into());
    }
    let caminho = caminho.canonicalize().map_err(|_| ausente)?;
    #[cfg(windows)]
    {
        use std::path::{Component, Prefix};
        if !matches!(caminho.components().next(), Some(Component::Prefix(p))
            if matches!(p.kind(), Prefix::Disk(_) | Prefix::VerbatimDisk(_)))
            || !caminho.extension().is_some_and(|ext| ext.eq_ignore_ascii_case("exe"))
        {
            return Err("Selecione um executável .exe em uma unidade local.".into());
        }
    }
    if std::env::current_exe().and_then(|p| p.canonicalize()).ok().as_ref() == Some(&caminho) {
        return Err("Selecione o executável da Casa da Platina.".into());
    }
    Ok(caminho)
}

#[derive(Deserialize)]
#[serde(tag = "estado", rename_all = "lowercase")]
enum Resposta {
    Pronta { versao: u32 },
    Erro { erro: Diagnostico },
}

#[derive(Deserialize)]
struct Diagnostico {
    codigo: String,
    caminho: String,
    mensagem: String,
}

impl Diagnostico {
    fn limite_anterior(&self) -> bool {
        // Ambas as versões respondem pelo protocolo 1. Os limites de pixels e de seções
        // usam o mesmo código, por isso a orientação depende também do caminho e do teto.
        self.codigo == "tamanho_excedido"
            && ((self.caminho == "/" && self.mensagem.contains("40 MiB"))
                || (self.caminho.starts_with("/midias/")
                    && (self.mensagem.contains("8 MiB") || self.mensagem.contains("24 MiB"))))
    }
}

fn ler_resposta(saida: impl Read) -> Result<(), String> {
    let mut linha = String::new();
    BufReader::new(saida)
        .take(64 * 1024)
        .read_line(&mut linha)
        .map_err(|_| "Não foi possível ler a resposta da Casa da Platina.")?;
    if linha.is_empty() {
        return Err(format!("A Casa da Platina encerrou sem resposta editorial. {INCOMPATIVEL}"));
    }
    match serde_json::from_str(&linha) {
        Ok(Resposta::Pronta { versao: 1 }) => Ok(()),
        Ok(Resposta::Erro { erro }) if erro.codigo != "versao_invalida" => {
            let mut mensagem = format!("{} · {} ({})", erro.mensagem, erro.caminho, erro.codigo);
            if erro.limite_anterior() {
                mensagem.push_str(" Use Trocar executável e selecione a versão atualizada da Casa da Platina, com suporte a 16 MiB por PNG, 64 MiB no conjunto e 96 MiB por pedido.");
            }
            Err(mensagem)
        }
        _ => Err(INCOMPATIVEL.into()),
    }
}

fn abrir(caminho: &Path, pedido: String) -> Result<(), String> {
    let mut processo = Command::new(caminho)
        .arg("--visualizacao-editorial")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|erro| format!("Não foi possível iniciar a Casa da Platina. {erro}"))?;
    let mut entrada = processo.stdin.take().expect("entrada configurada com pipe");
    let saida = processo.stdout.take().expect("saída configurada com pipe");
    let (enviar, receber) = mpsc::channel();
    let (escrita, fim_escrita) = mpsc::channel();
    let inicio = Instant::now();
    thread::spawn(move || {
        let resultado = entrada.write_all(pedido.as_bytes())
            .map_err(|erro| format!("Falha ao enviar o rascunho. {erro} {INCOMPATIVEL}"));
        drop(entrada);
        let _ = escrita.send(resultado);
    });
    thread::spawn(move || {
        let _ = enviar.send(ler_resposta(saida));
    });
    // O processo pode manter a janela de diagnóstico aberta após responder.
    thread::spawn(move || {
        let _ = processo.wait();
    });
    // Um executável antigo pode encerrar a leitura antes do fim do pedido. Priorize
    // o diagnóstico da saída padrão sobre o erro de escrita causado pelo pipe fechado.
    receber.recv_timeout(PRAZO.saturating_sub(inicio.elapsed()))
        .map_err(|_| format!("A Casa da Platina não respondeu em 30 segundos. {INCOMPATIVEL}"))??;
    fim_escrita.recv_timeout(PRAZO.saturating_sub(inicio.elapsed()))
        .map_err(|_| "Não foi possível concluir o envio do rascunho em 30 segundos.".to_string())?
}

#[tauri::command]
pub async fn visualizar_guia(janela: WebviewWindow, pedido: String, trocar: bool) -> Result<bool, String> {
    executar(move || {
        if pedido.len() > LIMITE_PEDIDO_MIB * 1024 * 1024 {
            return Err(format!("O pedido JSON em UTF-8, incluindo as imagens em Base64, excede {LIMITE_PEDIDO_MIB} MiB."));
        }
        let preferencia = armazenar(&janela, |dados| Ok(dados.preferencia_editorial()))?;
        let Some(selecionado) = escolher(&janela, &preferencia, trocar)? else {
            return Ok(false);
        };
        let caminho = executavel(&selecionado)?;
        abrir(&caminho, pedido)?;
        if trocar || !preferencia.exists() {
            let json = serde_json::to_vec(&selecionado).map_err(|erro| erro.to_string())?;
            arquivos::gravar_atomico(&preferencia, &[&json], || Ok(true))
                .map_err(|erro| format!("A visualização abriu, mas o caminho não foi salvo. {erro}"))?;
        }
        Ok(true)
    }).await
}
