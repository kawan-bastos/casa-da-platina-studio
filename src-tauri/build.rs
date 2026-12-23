fn main() {
    let manifesto = tauri_build::AppManifest::new().commands(&[
        "ler_arquivo",
        "salvar_projeto",
        "exportar_dados",
        "marcar_pendente",
    ]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifesto))
        .expect("falha ao configurar o Tauri");
}
