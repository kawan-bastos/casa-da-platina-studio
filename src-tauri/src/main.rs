#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod armazenamento;
mod arquivos;
mod contribuicao;
mod midias;
mod visualizacao;

use armazenamento::{Armazenamento, Gravacao, Inicio, ProjetoAberto, Registro};
use arquivos::{ArquivoLido, ArquivosExportados, EXTENSAO};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{Emitter, Manager, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

#[derive(Default)]
struct ProtecaoDaJanela(AtomicBool);

async fn executar<T: Send + 'static>(
    operacao: impl FnOnce() -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(operacao)
        .await
        .map_err(|erro| format!("A operação de arquivo foi interrompida. {erro}"))?
}

#[tauri::command]
async fn ler_arquivo(janela: WebviewWindow, conquistas: Option<bool>) -> Result<Option<ArquivoLido>, String> {
    executar(move || {
        let dialogo = janela
            .dialog()
            .file()
            .set_parent(&janela)
            .add_filter("JSON", &["json"]);
        let dialogo = if conquistas == Some(true) {
            dialogo.set_title("Importar conquistas").add_filter("CSV", &["csv"])
        } else {
            dialogo.set_title("Selecionar arquivo JSON")
        };
        let Some(selecionado) = dialogo.blocking_pick_file() else {
            return Ok(None);
        };
        let caminho = selecionado
            .into_path()
            .map_err(|_| "Selecione um arquivo local.")?;
        arquivos::ler(&caminho, false).map(Some)
    })
    .await
}

#[tauri::command]
async fn exportar_conquistas(
    janela: WebviewWindow,
    texto: String,
    csv: bool,
    tipo: Option<String>,
) -> Result<Option<String>, String> {
    executar(move || {
        if texto.len() > 16 * 1024 * 1024 {
            return Err("O arquivo ultrapassa 16 MiB. Exporte uma seleção menor.".into());
        }
        let (titulo, nome) = match tipo.as_deref() {
            None => ("Exportar conquistas", "conquistas"),
            Some("roteiro") if !csv => ("Exportar roteiro", "roteiro"),
            Some("checklist") if !csv => ("Exportar checklist", "checklist"),
            Some("marcadores") if !csv => ("Exportar marcadores", "marcadores"),
            Some("informacoes") if !csv => ("Exportar informações", "informacoes"),
            Some("contexto") if !csv => ("Exportar contexto editorial", "contexto-editorial"),
            _ => return Err("Formato de exportação inválido.".into()),
        };
        let extensao = if csv { "csv" } else { "json" };
        let Some(selecionado) = janela
            .dialog()
            .file()
            .set_parent(&janela)
            .set_title(titulo)
            .set_file_name(format!("{nome}.{extensao}"))
            .add_filter(if csv { "CSV" } else { "JSON" }, &[extensao])
            .blocking_save_file()
        else {
            return Ok(None);
        };
        let caminho = selecionado.into_path().map_err(|_| "Selecione um caminho local.")?;
        if !caminho.extension().is_some_and(|e| e.eq_ignore_ascii_case(extensao)) {
            return Err(format!("Use a extensão .{extensao}."));
        }
        arquivos::gravar_atomico(&caminho, &[texto.as_bytes()], || Ok(false))?;
        Ok(Some(caminho.to_string_lossy().into_owned()))
    })
    .await
}

#[tauri::command]
async fn selecionar_projeto(
    janela: WebviewWindow,
    sessao: String,
) -> Result<Option<ProjetoAberto>, String> {
    executar(move || {
        let Some(selecionado) = janela
            .dialog()
            .file()
            .set_parent(&janela)
            .set_title("Abrir projeto do Studio")
            .add_filter("Projeto do Studio", &[EXTENSAO])
            .blocking_pick_file()
        else {
            return Ok(None);
        };
        let caminho = selecionado
            .into_path()
            .map_err(|_| "Selecione um arquivo local.")?;
        armazenar(&janela, |dados| dados.abrir_projeto(&sessao, &caminho)).map(Some)
    })
    .await
}

fn armazenar<T>(
    janela: &WebviewWindow,
    operacao: impl FnOnce(&mut Armazenamento) -> Result<T, String>,
) -> Result<T, String> {
    let estado = janela.state::<Mutex<Armazenamento>>();
    let mut dados = estado
        .lock()
        .map_err(|_| "O armazenamento local está indisponível.")?;
    operacao(&mut dados)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PedidoDeGravacao {
    sessao: String,
    titulo: String,
    texto: String,
    selecionar_destino: bool,
    automatico: bool,
    id_guia: Option<String>,
}

#[tauri::command]
async fn salvar_projeto(
    janela: WebviewWindow,
    pedido: PedidoDeGravacao,
) -> Result<Option<Gravacao>, String> {
    executar(move || {
        let caminho = if pedido.selecionar_destino {
            let nome = arquivos::id_para_arquivo(pedido.id_guia.as_deref())
                .map_or_else(|| "projeto".into(), |id| format!("guia-{id}"));
            let Some(selecionado) = janela
                .dialog()
                .file()
                .set_parent(&janela)
                .set_title("Salvar projeto do Studio")
                .set_file_name(format!("{nome}.{EXTENSAO}"))
                .add_filter("Projeto do Studio", &[EXTENSAO])
                .blocking_save_file()
            else {
                return Ok(None);
            };
            Some(
                selecionado
                    .into_path()
                    .map_err(|_| "Selecione um caminho local.")?,
            )
        } else {
            None
        };
        armazenar(&janela, |dados| {
            dados.gravar_projeto(
                &pedido.sessao,
                &pedido.titulo,
                pedido.texto,
                caminho.as_deref(),
                pedido.automatico,
            )
        })
        .map(Some)
    })
    .await
}

#[tauri::command]
async fn gravar_recuperacao(
    janela: WebviewWindow,
    sessao: String,
    titulo: String,
    texto: String,
) -> Result<(), String> {
    executar(move || {
        armazenar(&janela, |dados| {
            dados.gravar_recuperacao(&sessao, &titulo, &texto)
        })
    })
    .await
}

#[derive(Deserialize)]
#[serde(tag = "acao", rename_all = "camelCase")]
enum Gerencia {
    Inicio,
    AbrirRecente {
        sessao: String,
        caminho: PathBuf,
    },
    RegistrarRecente {
        sessao: String,
        titulo: String,
        anterior: Option<PathBuf>,
    },
    RemoverRecente {
        caminho: Option<PathBuf>,
    },
    Recuperar {
        sessao: String,
    },
    AbrirOriginal {
        sessao: String,
        recuperacao: String,
    },
    Encerrar {
        sessao: String,
        descartar: bool,
    },
    Historico {
        sessao: String,
    },
    Restaurar {
        sessao: String,
        snapshot: String,
        titulo: String,
        atual: String,
    },
}

#[derive(Serialize)]
#[serde(untagged)]
enum Resultado {
    Inicio(Inicio),
    Projeto(ProjetoAberto),
    Historico(Vec<Registro>),
    Restaurado(String),
    Vazio,
}

#[tauri::command]
async fn gerenciar(janela: WebviewWindow, pedido: Gerencia) -> Result<Resultado, String> {
    executar(move || {
        armazenar(&janela, |dados| match pedido {
            Gerencia::Inicio => {
                let inicio = dados.inicio();
                janela
                    .state::<ProtecaoDaJanela>()
                    .0
                    .store(true, Ordering::Release);
                Ok(Resultado::Inicio(inicio))
            }
            Gerencia::AbrirRecente { sessao, caminho } => dados
                .abrir_recente(&sessao, &caminho)
                .map(Resultado::Projeto),
            Gerencia::RegistrarRecente {
                sessao,
                titulo,
                anterior,
            } => dados
                .registrar_recente(&sessao, &titulo, anterior.as_deref())
                .map(|()| Resultado::Vazio),
            Gerencia::RemoverRecente { caminho } => dados
                .remover_recente(caminho.as_deref())
                .map(|()| Resultado::Vazio),
            Gerencia::Recuperar { sessao } => dados.recuperar(&sessao).map(Resultado::Projeto),
            Gerencia::AbrirOriginal {
                sessao,
                recuperacao,
            } => dados
                .abrir_original(&recuperacao, &sessao)
                .map(Resultado::Projeto),
            Gerencia::Encerrar { sessao, descartar } => dados
                .encerrar(&sessao, descartar)
                .map(|()| Resultado::Vazio),
            Gerencia::Historico { sessao } => dados.historico(&sessao).map(Resultado::Historico),
            Gerencia::Restaurar {
                sessao,
                snapshot,
                titulo,
                atual,
            } => dados
                .restaurar(&sessao, &snapshot, &titulo, &atual)
                .map(Resultado::Restaurado),
        })
    })
    .await
}

#[tauri::command]
async fn exportar_dados(
    janela: WebviewWindow,
    dados: ArquivosExportados,
) -> Result<Option<String>, String> {
    executar(move || {
        let selecionado = janela
            .dialog()
            .file()
            .set_parent(&janela)
            .set_title("Escolher pasta para exportação")
            .blocking_pick_folder();
        let Some(selecionado) = selecionado else {
            return Ok(None);
        };
        let pasta = selecionado
            .into_path()
            .map_err(|_| "Selecione uma pasta local.")?;
        arquivos::exportar(&pasta, dados)
            .map(|destino| Some(destino.to_string_lossy().into_owned()))
    })
    .await
}

#[tauri::command]
async fn exportar_contribuicao(
    janela: WebviewWindow,
    dados: contribuicao::Contribuicao,
) -> Result<Option<String>, String> {
    executar(move || {
        let Some(selecionado) = janela
            .dialog()
            .file()
            .set_parent(&janela)
            .set_title("Escolher onde criar a pasta da contribuição")
            .blocking_pick_folder()
        else {
            return Ok(None);
        };
        let pasta = selecionado
            .into_path()
            .map_err(|_| "Selecione uma pasta local.")?;
        contribuicao::exportar(&pasta, dados)
            .map(|destino| Some(destino.to_string_lossy().into_owned()))
    })
    .await
}

#[tauri::command]
fn fechar_studio(janela: WebviewWindow) -> Result<(), String> {
    janela.destroy().map_err(|erro| erro.to_string())
}

fn main() {
    tauri::Builder::default()
        .manage(ProtecaoDaJanela::default())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let pasta = app.path().app_local_data_dir()?;
            #[cfg(debug_assertions)]
            let pasta = std::env::var_os("PLATINA_STUDIO_DADOS_DEBUG")
                .map(PathBuf::from)
                .filter(|pasta| pasta.is_absolute())
                .unwrap_or(pasta);
            app.manage(Mutex::new(
                Armazenamento::abrir(&pasta).map_err(std::io::Error::other)?,
            ));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            ler_arquivo,
            exportar_conquistas,
            midias::selecionar_imagem,
            midias::copiar_imagem,
            selecionar_projeto,
            salvar_projeto,
            gravar_recuperacao,
            gerenciar,
            exportar_dados,
            exportar_contribuicao,
            visualizacao::visualizar_guia,
            fechar_studio
        ])
        .on_window_event(|janela, evento| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = evento {
                if janela.state::<ProtecaoDaJanela>().0.load(Ordering::Acquire) {
                    api.prevent_close();
                    let _ = janela.emit("studio-fechar-solicitado", ());
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("falha ao iniciar a Casa da Platina Studio");
}
