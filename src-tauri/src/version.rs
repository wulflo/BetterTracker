/// Single source of truth for build-time version information.
///
/// These values are embedded into the binary at compile time from `build.rs`,
/// which reads the repository's `VERSION` file, the git commit and the build
/// date. The application never reads `VERSION` at runtime.
pub const VERSION: &str = env!("APP_VERSION");
pub const COMMIT: &str = env!("GIT_COMMIT");
pub const BUILD_DATE: &str = env!("BUILD_DATE");
include!(concat!(env!("OUT_DIR"), "/version_consts.rs"));

#[derive(serde::Serialize, Clone)]
pub struct AppInfo {
    pub version: String,
    pub commit: String,
    pub build_date: String,
    pub vault_schema_version: u32,
    pub install_format: String,
}

pub fn app_info() -> AppInfo {
    AppInfo {
        version: VERSION.to_string(),
        commit: COMMIT.to_string(),
        build_date: BUILD_DATE.to_string(),
        vault_schema_version: VAULT_SCHEMA_VERSION,
        install_format: detect_install_format().to_string(),
    }
}

/// Parsea un SemVer estricto `major.minor.patch` (con `v` inicial opcional).
/// Rechaza pre-release, metadatos de build, componentes no numéricos y
/// desbordamientos. Se usa para enlazar la versión anunciada con la firmada.
pub fn parse_semver_strict(value: &str) -> Option<(u64, u64, u64)> {
    let core = value.strip_prefix('v').unwrap_or(value);
    if !core.chars().all(|c| c.is_ascii_digit() || c == '.') {
        return None;
    }
    let mut parts = core.split('.');
    let major = parts.next()?.parse::<u64>().ok()?;
    let minor = parts.next()?.parse::<u64>().ok()?;
    let patch = parts.next()?.parse::<u64>().ok()?;
    if parts.next().is_some() {
        return None;
    }
    Some((major, minor, patch))
}

/// Comparación SemVer estricta para usos de seguridad. Devuelve -1/0/1 o un
/// error cuando alguna de las versiones no es `major.minor.patch` estricto.
pub fn compare_versions_strict(a: &str, b: &str) -> Result<i8, String> {
    let a = parse_semver_strict(a).ok_or_else(|| format!("Versión no válida: {a}"))?;
    let b = parse_semver_strict(b).ok_or_else(|| format!("Versión no válida: {b}"))?;
    Ok(if a < b {
        -1
    } else if a > b {
        1
    } else {
        0
    })
}

/// Minimal SemVer comparison (major.minor.patch). Returns -1/0/1.
/// Usado por llamadores no relacionados con la seguridad que toleran
/// sufijos de revisión (`1.2.3-1`). Nunca compara cadenas directamente.
pub fn compare_versions(a: &str, b: &str) -> i8 {
    let parse = |s: &str| -> (u64, u64, u64) {
        let core = s.split('-').next().unwrap_or(s).split('+').next().unwrap_or(s);
        let mut parts = core.split('.');
        let maj = parts.next().and_then(|x| x.parse().ok()).unwrap_or(0);
        let min = parts.next().and_then(|x| x.parse().ok()).unwrap_or(0);
        let pat = parts.next().and_then(|x| x.parse().ok()).unwrap_or(0);
        (maj, min, pat)
    };
    let (a1, a2, a3) = parse(a);
    let (b1, b2, b3) = parse(b);
    if (a1, a2, a3) < (b1, b2, b3) {
        -1
    } else if (a1, a2, a3) > (b1, b2, b3) {
        1
    } else {
        0
    }
}

/// Explicit, documented install-format detection. Never infers from file paths.
pub fn detect_install_format() -> &'static str {
    // La build de Microsoft Store no incluye el plugin updater; el frontend
    // debe mostrar el aviso de la tienda aunque no haya variables de entorno.
    #[cfg(all(target_os = "windows", feature = "microsoft-store"))]
    {
        return "msix";
    }

    // Snap y Flatpak se actualizan desde su tienda. El updater de Tauri
    // descargaría un AppImage/.deb y lo instalaría con dpkg, algo que no puede
    // reemplazar un paquete de solo lectura ni actualizaría la revisión.
    if std::env::var_os("SNAP").is_some() || std::env::var_os("SNAP_NAME").is_some() {
        return "snap";
    }
    if std::env::var_os("FLATPAK_ID").is_some()
        || std::path::Path::new("/.flatpak-info").exists()
    {
        return "flatpak";
    }
    if std::env::var("APPIMAGE")
        .map(|v| !v.is_empty())
        .unwrap_or(false)
    {
        return "appimage";
    }
    if let Ok(value) = std::env::var("TAURI_INSTALL_FORMAT") {
        match value.as_str() {
            "deb" => return "deb",
            "rpm" => return "rpm",
            "appimage" => return "appimage",
            "msi" => return "msi",
            "nsis" => return "nsis",
            "exe" => return "exe",
            "apk" => return "apk",
            _ => {}
        }
    }
    #[cfg(target_os = "android")]
    {
        "apk"
    }
    #[cfg(target_os = "windows")]
    {
        "windows"
    }
    #[cfg(target_os = "linux")]
    {
        detect_linux_package_format().unwrap_or("linux")
    }
    #[cfg(not(any(target_os = "android", target_os = "windows", target_os = "linux")))]
    {
        "unknown"
    }
}

/// En Linux, un binario instalado por el sistema no lleva `TAURI_INSTALL_FORMAT`
/// en el entorno. Sin esta comprobación, un `.deb`/`.rpm` se mostraba como
/// "linux" y la app decía que no se podía actualizar. Distinguimos dpkg de rpm
/// por la base de datos del gestor y solo cuando el ejecutable vive en una ruta
/// de instalación del sistema (no en una carpeta personal o portátil).
#[cfg(target_os = "linux")]
fn detect_linux_package_format() -> Option<&'static str> {
    use std::path::Path;
    let exe = std::env::current_exe().ok()?;
    let path = exe.to_string_lossy();
    let installed = path.starts_with("/usr/bin/")
        || path.starts_with("/usr/local/bin/")
        || path.starts_with("/usr/lib/")
        || path.starts_with("/opt/");
    if !installed {
        return None;
    }
    if Path::new("/var/lib/dpkg/status").exists() || Path::new("/etc/debian_version").exists() {
        return Some("deb");
    }
    if Path::new("/etc/redhat-release").exists()
        || Path::new("/etc/fedora-release").exists()
        || Path::new("/var/lib/rpm").exists()
    {
        return Some("rpm");
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compare_versions_works() {
        assert_eq!(compare_versions("0.1.0", "0.1.0"), 0);
        assert!(compare_versions("0.2.0", "0.1.0") > 0);
        assert!(compare_versions("0.1.0", "0.2.0") < 0);
        // revision suffixes ignored
        assert_eq!(compare_versions("1.2.3-1", "1.2.3"), 0);
    }

    #[test]
    fn parses_only_strict_semver() {
        assert_eq!(parse_semver_strict("1.2.3"), Some((1, 2, 3)));
        assert_eq!(parse_semver_strict("v1.2.3"), Some((1, 2, 3)));
        assert_eq!(parse_semver_strict("0.0.0"), Some((0, 0, 0)));
        for invalid in [
            "",
            "v",
            "1",
            "1.2",
            "1.2.3.4",
            "1.2.x",
            "1.2.-3",
            "1.2.+3",
            "1.2.3-rc1",
            "1.2.3+build",
            "v 1.2.3",
            "V1.2.3",
            "+1.2.3",
            "1.2.3\n",
            "18446744073709551616.0.0",
        ] {
            assert_eq!(parse_semver_strict(invalid), None, "{invalid}");
        }
    }

    #[test]
    fn compares_strict_versions() {
        assert_eq!(compare_versions_strict("1.2.3", "v1.2.3").unwrap(), 0);
        assert_eq!(compare_versions_strict("1.2.3", "1.2.4").unwrap(), -1);
        assert_eq!(compare_versions_strict("2.0.0", "1.9.9").unwrap(), 1);
        assert!(compare_versions_strict("1.2.3-rc1", "1.2.3").is_err());
        assert!(compare_versions_strict("1.2.3", "banana").is_err());
    }

    #[test]
    fn embedded_version_is_strict() {
        assert!(VERSION.chars().all(|c| c.is_ascii_digit() || c == '.'));
        assert_eq!(VERSION.split('.').count(), 3);
    }
}