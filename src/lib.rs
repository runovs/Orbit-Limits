//! Platform-independent analytics. Run cargo test --lib on each host.
pub mod forecast;
pub mod usage;

pub fn codex_home()->Option<std::path::PathBuf>{
    let home=if cfg!(windows){"USERPROFILE"}else{"HOME"};
    std::env::var_os("CODEX_HOME").filter(|p|!p.is_empty()).map(std::path::PathBuf::from)
        .or_else(||std::env::var_os(home).map(|p|std::path::PathBuf::from(p).join(".codex")))
}
