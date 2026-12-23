#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod arquivos;

use arquivos::{ArquivoLido, ArquivosExportados, EXTENSAO};
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{Manager, WebviewWindow};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};

#[derive(Default)]
struct Edicao {
    pendente: AtomicBool,
    confirmando_saida: AtomicBool,
}

async fn executar<T: Send + 'static>(
    operacao: impl FnOnce() -> Result<Option<T>, String> + Send + 'static,
) -> Result<Option<T>, String> {
    tauri::async_runtime::spawn_blocking(operacao)
        .await
        .map_err(|erro| format!("A operação de arquivo foi interrompida. {erro}"))?
}

#[tauri::command]
async fn ler_arquivo(janela: WebviewWindow, projeto: bool) -> Result<Option<ArquivoLido>, String> {
    executar(move || {
        let dialogo = janela.dialog().file().set_parent(&janela);
        let dialogo = if projeto {
            dialogo
                .set_title("Abrir projeto do Studio")
                .add_filter("Projeto do Studio", &[EXTENSAO])
        } else {
            dialogo
                .set_title("Selecionar arquivo JSON")
                .add_filter("JSON", &["json"])
        };
        let Some(selecionado) = dialogo.blocking_pick_file() else {
            return Ok(None);
        };
        let caminho = selecionado
            .into_path()
            .map_err(|_| "Selecione um arquivo local.")?;
        arquivos::ler(&caminho, projeto).map(Some)
    })
    .await
}

#[tauri::command]
async fn salvar_projeto(
    janela: WebviewWindow,
    texto: String,
    id: Option<String>,
) -> Result<Option<String>, String> {
    executar(move || {
        let nome = arquivos::id_para_arquivo(id.as_deref())
            .map_or_else(|| "projeto".into(), |id| format!("guia-{id}"));
        let selecionado = janela
            .dialog()
            .file()
            .set_parent(&janela)
            .set_title("Salvar projeto do Studio")
            .set_file_name(format!("{nome}.{EXTENSAO}"))
            .add_filter("Projeto do Studio", &[EXTENSAO])
            .blocking_save_file();
        let Some(selecionado) = selecionado else {
            return Ok(None);
        };
        let caminho = selecionado
            .into_path()
            .map_err(|_| "Selecione um caminho local.")?;
        arquivos::salvar(&caminho, &texto)?;
        Ok(Some(caminho.to_string_lossy().into_owned()))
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
fn marcar_pendente(edicao: tauri::State<'_, Edicao>, pendente: bool) {
    edicao.pendente.store(pendente, Ordering::SeqCst);
}

fn main() {
    tauri::Builder::default()
        .manage(Edicao::default())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            ler_arquivo,
            salvar_projeto,
            exportar_dados,
            marcar_pendente
        ])
        .on_window_event(|janela, evento| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = evento {
                let estado = janela.state::<Edicao>();
                if !estado.pendente.load(Ordering::SeqCst) {
                    return;
                }
                api.prevent_close();
                if estado.confirmando_saida.swap(true, Ordering::SeqCst) {
                    return;
                }
                let janela = janela.clone();
                janela
                    .clone()
                    .dialog()
                    .message("Há alterações no projeto que ainda precisam ser salvas.")
                    .title("Fechar o Studio?")
                    .kind(MessageDialogKind::Warning)
                    .buttons(MessageDialogButtons::OkCancelCustom(
                        "Fechar sem salvar".into(),
                        "Continuar no Studio".into(),
                    ))
                    .show(move |fechar| {
                        let estado = janela.state::<Edicao>();
                        estado.confirmando_saida.store(false, Ordering::SeqCst);
                        if fechar {
                            let _ = janela.destroy();
                        }
                    });
            }
        })
        .run(tauri::generate_context!())
        .expect("falha ao iniciar a Casa da Platina Studio");
}
