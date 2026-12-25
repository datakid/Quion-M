#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use quion_m::{decode_name, is_network, list, openable, requested, Grants};
use serde::Serialize;
use tauri::{ipc, AppHandle, State, Url, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};

#[derive(Serialize)]
struct Entry {
    name: String,
    path: String,
}

#[tauri::command]
async fn open_source(
    app: AppHandle,
    grants: State<'_, Grants>,
    path: String,
    folder: bool,
) -> Result<Option<Vec<Entry>>, String> {
    let root = requested(&path)?;
    if !grants.approved(&root) {
        let kind = if folder {
            "the data files in this folder"
        } else {
            "this file"
        };
        let warning = if is_network(&path) {
            "\n\nThis is a network location."
        } else {
            ""
        };
        let allowed = app
            .dialog()
            .message(format!("A query wants to read {kind}:\n\n{path}{warning}"))
            .title("Allow reading?")
            .buttons(MessageDialogButtons::OkCancelCustom("Allow".into(), "Cancel".into()))
            .blocking_show();
        if !allowed {
            return Ok(None);
        }
    }
    let files = if folder {
        list(&root)?
    } else if quion_m::readable(&root) && root.is_file() {
        vec![root.clone()]
    } else {
        return Err(format!("File not found or unsupported: {path}"));
    };
    grants.allow(&root, &files);
    Ok(Some(
        files
            .iter()
            .map(|file| Entry {
                name: file.file_name().unwrap_or_default().to_string_lossy().into_owned(),
                path: file.to_string_lossy().into_owned(),
            })
            .collect(),
    ))
}

#[tauri::command]
fn read_source(grants: State<'_, Grants>, path: String) -> Result<ipc::Response, String> {
    grants.read(&requested(&path)?).map(ipc::Response::new)
}

#[tauri::command]
async fn save_file(app: AppHandle, request: ipc::Request<'_>) -> Result<bool, String> {
    let ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("Expected file bytes".into());
    };
    let name = decode_name(
        request
            .headers()
            .get("x-name")
            .and_then(|v| v.to_str().ok())
            .unwrap_or_default(),
    );
    let Some(target) = app.dialog().file().set_file_name(name).blocking_save_file() else {
        return Ok(false);
    };
    let target = target.into_path().map_err(|e| e.to_string())?;
    std::fs::write(target, bytes).map_err(|e| format!("Cannot save file: {e}"))?;
    Ok(true)
}

#[tauri::command]
fn startup_file(grants: State<'_, Grants>) -> Option<Entry> {
    let path = std::env::args_os()
        .skip(1)
        .map(std::path::PathBuf::from)
        .find(|p| openable(p) && p.is_file())?;
    let path = std::path::absolute(path).ok()?;
    grants.allow(&path, std::slice::from_ref(&path));
    Some(Entry {
        name: path.file_name()?.to_string_lossy().into_owned(),
        path: path.to_string_lossy().into_owned(),
    })
}

fn internal(url: &Url) -> bool {
    url.scheme() == "tauri" || url.scheme() == "blob" || url.host_str() == Some("tauri.localhost")
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Grants::default())
        .invoke_handler(tauri::generate_handler![open_source, read_source, save_file, startup_file])
        .setup(|app| {
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("Quion M")
                .inner_size(1280.0, 800.0)
                .min_inner_size(720.0, 520.0)
                .disable_drag_drop_handler()
                .initialization_script(include_str!("bridge.js"))
                .on_navigation(internal)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Quion M could not start");
}
