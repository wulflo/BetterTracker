use std::thread;
use std::time::Duration;
use tauri::{
    plugin::{Builder as PluginBuilder, TauriPlugin},
    Manager, Runtime, Url,
};

pub mod barcode;
pub mod commands;
pub mod manifest;
pub mod vault;
pub mod version;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // La build de Store no registra plugins opcionales en escritorio, así que
    // el binding deja de necesitar `mut`; se mantiene para el resto de builds.
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default();

    // Debe registrarse antes que los demás plugins: si ya hay una instancia,
    // esta segunda se limita a enfocar la ventana existente y termina. Así no
    // se apilan ventanas ni varios procesos escriben en la misma bóveda.
    #[cfg(not(target_os = "android"))]
    {
        builder = builder.plugin(single_instance_plugin());
    }

    let mut builder = builder
        .plugin(navigation_allowlist_plugin())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(commands::UpdateState::default());

    // El actualizador nativo y el relanzado solo existen en escritorio. En
    // Android el frontend descarga el APK y el backend lo publica en Descargas.
    //
    // La build de Microsoft Store (`--no-default-features --features
    // microsoft-store`) no compila el plugin: dentro de un MSIX la app es de
    // solo lectura y las actualizaciones las instala la Store.
    #[cfg(all(not(target_os = "android"), feature = "updater"))]
    {
        builder = builder
            .plugin(tauri_plugin_updater::Builder::new().build())
            .plugin(tauri_plugin_process::init());
    }

    #[cfg(target_os = "android")]
    {
        builder = builder.plugin(tauri_plugin_android_fs::init());
    }

    builder
        .setup(|app| {
            let app_handle = app.handle().clone();
            thread::spawn(move || {
                thread::sleep(Duration::from_secs(10));
                if let Some(w) = app_handle.get_webview_window("main") {
                    if !w.is_visible().unwrap_or(false) {
                        if let Some(s) = app_handle.get_webview_window("splash") {
                            let _ = s.close();
                        }
                        let _ = w.show();
                        let _ = w.set_focus();
                    }
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_app_info,
            commands::frontend_ready,
            commands::open_external,
            commands::get_device_id,
            commands::list_events,
            commands::vault_fingerprint,
            commands::append_event,
            commands::fetch_update_manifest,
            commands::download_and_install_linux_package,
            commands::open_update_file,
            commands::download_android_apk,
            vault::select_vault,
            vault::get_vault_info,
            vault::vault_backup_status,
            vault::vault_run_backup,
            vault::vault_restore_snapshot,
            vault::vault_delete_backups,
            barcode::lookup_barcode,
            barcode::search_foods_remote,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

/// Solo se permiten navegaciones de documento al origen de la propia app:
/// `tauri://localhost` en escritorio, `http(s)://tauri.localhost` en móvil y
/// `http://localhost:1420` mientras arranca Vite en desarrollo.
/// Se compara esquema, host y (cuando procede) puerto para no aceptar dominios
/// que solo se parecen al origen legítimo.
fn is_allowed_navigation(url: &Url) -> bool {
    match (url.scheme(), url.host_str()) {
        ("tauri", Some("localhost")) => url.port().is_none(),
        ("http" | "https", Some("tauri.localhost")) => url.port().is_none(),
        ("http", Some("localhost")) => url.port() == Some(1420),
        _ => false,
    }
}

/// `tauri::Builder` no ofrece `on_navigation` para las ventanas declaradas en
/// `tauri.conf.json`; el hook del plugin se aplica a todos los webviews.
fn navigation_allowlist_plugin<R: Runtime>() -> TauriPlugin<R> {
    PluginBuilder::<R>::new("navigation-allowlist")
        .on_navigation(|_webview, url| is_allowed_navigation(url))
        .build()
}

/// Enfoca la ventana ya abierta cuando se intenta lanzar una segunda instancia.
#[cfg(not(target_os = "android"))]
fn single_instance_plugin<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    let mut builder = tauri_plugin_single_instance::Builder::<R>::new();

    // En Snap el nombre D-Bus lleva el prefijo del paquete. En AppImage, .deb,
    // .rpm y Flatpak coincide con el identificador del bundle.
    if std::env::var_os("SNAP").is_some() {
        builder = builder.dbus_id("snap.better-tracker.better-tracker");
    }

    builder
        .callback(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                if window.is_visible().unwrap_or(false) {
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                    return;
                }
            }

            // Durante el arranque la ventana visible es el splash; si ya se
            // cerró, mostramos la principal aunque el frontend aún cargue.
            if let Some(splash) = app.get_webview_window("splash") {
                let _ = splash.show();
                let _ = splash.set_focus();
                return;
            }
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        })
        .build()
}

#[cfg(test)]
mod navigation_tests {
    use super::is_allowed_navigation;
    use tauri::Url;

    #[test]
    fn allows_app_and_dev_origins() {
        for raw in [
            "tauri://localhost/",
            "http://tauri.localhost/",
            "https://tauri.localhost/",
            "http://localhost:1420/",
        ] {
            let url = Url::parse(raw).expect(raw);
            assert!(is_allowed_navigation(&url), "{raw} debería permitirse");
        }
    }

    #[test]
    fn rejects_external_and_lookalike_origins() {
        for raw in [
            "https://example.com/",
            "http://localhost/",
            "http://localhost:1421/",
            "http://localhost:1420@evil.test/",
            "tauri://localhost.evil.test/",
            "http://tauri.localhost:8080/",
            "data:text/html,<h1>hola</h1>",
            "file:///etc/passwd",
        ] {
            let url = Url::parse(raw).expect(raw);
            assert!(!is_allowed_navigation(&url), "{raw} debería denegarse");
        }
    }
}
