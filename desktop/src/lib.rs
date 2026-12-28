use std::{
    collections::HashSet,
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};

pub const FILE_LIMIT: u64 = 32 * 1024 * 1024;
pub const FOLDER_LIMIT: usize = 100;
const DATA: [&str; 7] = ["xlsx", "xlsm", "xls", "csv", "tsv", "txt", "json"];
const DOCUMENTS: [&str; 6] = ["quoin", "quion", "pq", "m", "xlsx", "xlsm"];

fn has_extension(path: &Path, allowed: &[&str]) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| allowed.iter().any(|a| a.eq_ignore_ascii_case(e)))
}

pub fn readable(path: &Path) -> bool {
    has_extension(path, &DATA)
}

pub fn openable(path: &Path) -> bool {
    has_extension(path, &DOCUMENTS)
}

pub fn requested(text: &str) -> Result<PathBuf, String> {
    let path = PathBuf::from(text);
    if text.contains('\0') || !path.is_absolute() {
        return Err(format!("Not a full path on this computer: {text}"));
    }
    Ok(path)
}

pub fn is_network(text: &str) -> bool {
    text.starts_with("\\\\") || text.starts_with("//")
}

pub fn list(folder: &Path) -> Result<Vec<PathBuf>, String> {
    let entries = fs::read_dir(folder).map_err(|e| format!("Cannot open folder: {e}"))?;
    let mut files = Vec::new();
    for entry in entries {
        let entry = entry.map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().into_owned();
        let path = entry.path();
        if name.starts_with('.') || name.starts_with("~$") || !readable(&path) || !path.is_file() {
            continue;
        }
        files.push(path);
        if files.len() > FOLDER_LIMIT {
            return Err(format!("Folder has more than {FOLDER_LIMIT} data files"));
        }
    }
    if files.is_empty() {
        return Err("Folder has no readable data files".into());
    }
    files.sort();
    Ok(files)
}

#[derive(Default)]
pub struct Grants {
    roots: Mutex<HashSet<PathBuf>>,
    files: Mutex<HashSet<PathBuf>>,
}

impl Grants {
    pub fn approved(&self, root: &Path) -> bool {
        self.roots.lock().is_ok_and(|set| set.contains(root))
    }

    pub fn allow(&self, root: &Path, files: &[PathBuf]) {
        if let (Ok(mut roots), Ok(mut allowed)) = (self.roots.lock(), self.files.lock()) {
            roots.insert(root.to_path_buf());
            allowed.extend(files.iter().cloned());
        }
    }

    pub fn read(&self, path: &Path) -> Result<Vec<u8>, String> {
        if !self.files.lock().is_ok_and(|set| set.contains(path)) {
            return Err("This file has not been approved".into());
        }
        let size = fs::metadata(path).map_err(|e| format!("Cannot read file: {e}"))?.len();
        if size > FILE_LIMIT {
            return Err("File exceeds 32 MiB".into());
        }
        fs::read(path).map_err(|e| format!("Cannot read file: {e}"))
    }
}

pub fn safe_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| if c.is_control() || "\\/:*?\"<>|".contains(c) { '_' } else { c })
        .collect();
    let trimmed = cleaned.trim_matches(|c| c == ' ' || c == '.');
    if trimmed.is_empty() {
        "quoin-export".into()
    } else {
        trimmed.chars().take(120).collect()
    }
}

pub fn decode_name(encoded: &str) -> String {
    let bytes = encoded.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        let hex = (bytes[i] == b'%')
            .then(|| encoded.get(i + 1..i + 3))
            .flatten()
            .and_then(|h| u8::from_str_radix(h, 16).ok());
        match hex {
            Some(byte) => {
                out.push(byte);
                i += 3;
            }
            None => {
                out.push(bytes[i]);
                i += 1;
            }
        }
    }
    safe_name(&String::from_utf8_lossy(&out))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn folder(tag: &str) -> PathBuf {
        let path = std::env::temp_dir().join(format!("quoin-{tag}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&path);
        fs::create_dir_all(&path).unwrap();
        path
    }

    #[test]
    fn only_full_paths_are_accepted() {
        assert!(requested("data.csv").is_err());
        assert!(requested("").is_err());
        assert!(requested("/tmp/a\0.csv").is_err());
        assert!(requested(&std::env::temp_dir().join("a.csv").to_string_lossy()).is_ok());
    }

    #[test]
    fn network_paths_are_recognised() {
        assert!(is_network("\\\\server\\share\\a.csv"));
        assert!(!is_network("C:\\a.csv"));
    }

    #[test]
    fn listing_skips_hidden_lock_and_foreign_files() {
        let dir = folder("list");
        for name in ["b.CSV", "a.xlsx", ".hidden.csv", "~$a.xlsx", "tool.exe"] {
            fs::write(dir.join(name), "x").unwrap();
        }
        fs::create_dir(dir.join("sub.csv")).unwrap();
        let names: Vec<_> = list(&dir)
            .unwrap()
            .iter()
            .map(|p| p.file_name().unwrap().to_owned())
            .collect();
        assert_eq!(names, ["a.xlsx", "b.CSV"]);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn folder_limit_is_enforced() {
        let dir = folder("limit");
        for i in 0..=FOLDER_LIMIT {
            fs::write(dir.join(format!("{i}.csv")), "x").unwrap();
        }
        assert!(list(&dir).is_err());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn reading_needs_approval() {
        let dir = folder("grant");
        let file = dir.join("a.csv");
        fs::write(&file, "a,b").unwrap();
        let grants = Grants::default();
        assert!(grants.read(&file).is_err());
        grants.allow(&file, std::slice::from_ref(&file));
        assert!(grants.approved(&file));
        assert_eq!(grants.read(&file).unwrap(), b"a,b");
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn export_names_cannot_leave_the_chosen_folder() {
        assert_eq!(safe_name("../../etc/passwd"), "_.._etc_passwd");
        assert_eq!(safe_name("..."), "quoin-export");
        assert_eq!(decode_name("%D8%A7%D9%84.csv"), "ال.csv");
        assert_eq!(decode_name("100%.csv"), "100%.csv");
    }
}
