fn main() {
    println!("cargo:rerun-if-changed=icons/icon.ico");

    let manifesto = tauri_build::AppManifest::new().commands(&[
        "ler_arquivo",
        "selecionar_imagem",
        "copiar_imagem",
        "selecionar_projeto",
        "salvar_projeto",
        "gravar_recuperacao",
        "gerenciar",
        "exportar_dados",
        "exportar_conquistas",
        "exportar_contribuicao",
        "visualizar_guia",
        "fechar_studio",
    ]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifesto))
        .expect("falha ao configurar o Tauri");
}
