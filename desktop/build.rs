use std::{fs, path::Path};

fn web() -> std::io::Result<()> {
    let root = Path::new("..");
    let dist = Path::new("dist");
    let manifest = fs::read_to_string(root.join("source.js"))?;
    let listed = manifest
        .split_once("const paths=`")
        .and_then(|(_, rest)| rest.split_once('`'))
        .map(|(list, _)| list)
        .expect("source.js has no file list");
    if dist.exists() {
        fs::remove_dir_all(dist)?;
    }
    println!("cargo:rerun-if-changed=../source.js");
    for file in listed.split_whitespace() {
        let target = dist.join(file);
        println!("cargo:rerun-if-changed=../{file}");
        fs::create_dir_all(target.parent().unwrap_or(dist))?;
        fs::copy(root.join(file), target)?;
    }
    Ok(())
}

fn main() {
    web().expect("could not stage the web app");
    #[cfg(feature = "app")]
    tauri_build::build();
}
