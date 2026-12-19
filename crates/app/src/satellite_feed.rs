//! `CelesTrak` general perturbation data, cached on disk to respect `CelesTrak`'s
//! request limits and to work offline.

use std::{
    collections::HashSet,
    fs,
    io::Read,
    path::PathBuf,
    time::{Duration, SystemTime},
};

use anyhow::{Context, Result, ensure};
use groundstation_astro::satellites::{Satellite, parse_general_perturbations};

const CELESTRAK_URL: &str = "https://celestrak.org/NORAD/elements/gp.php";
const CACHE_FRESHNESS: Duration = Duration::from_hours(6);
const REQUEST_TIMEOUT: Duration = Duration::from_secs(20);
const MAX_RESPONSE_BYTES: u64 = 64 * 1_024 * 1_024;

pub fn load(groups: &[String], is_offline: bool) -> Vec<Satellite> {
    let mut seen_norad_ids = HashSet::new();

    groups
        .iter()
        .filter_map(|group| match load_group(group, is_offline) {
            Ok(satellites) => Some(satellites),
            Err(error) => {
                log::warn!("satellite group {group} unavailable: {error:#}");
                None
            }
        })
        .flatten()
        .filter(|satellite| seen_norad_ids.insert(satellite.norad_id))
        .collect()
}

fn load_group(group: &str, is_offline: bool) -> Result<Vec<Satellite>> {
    let cache_path = cache_path(group)?;
    let maybe_cached = fs::read_to_string(&cache_path).ok();
    let is_fresh = fs::metadata(&cache_path)
        .and_then(|metadata| metadata.modified())
        .is_ok_and(|modified| {
            SystemTime::now()
                .duration_since(modified)
                .is_ok_and(|age| age < CACHE_FRESHNESS)
        });

    if is_offline || is_fresh {
        if let Some(cached) = &maybe_cached
            && let Ok(satellites) = parse_catalog(cached)
        {
            return Ok(satellites);
        }
        if is_offline {
            return Ok(Vec::new());
        }
    }

    let refreshed = download(group).and_then(|json| {
        let satellites = parse_catalog(&json)?;
        if let Err(error) = write_cache(&cache_path, &json) {
            log::warn!("could not cache satellites: {error:#}");
        }
        Ok(satellites)
    });

    match (refreshed, maybe_cached) {
        (Err(error), Some(cached)) => {
            log::warn!("using cached {group} orbits: {error:#}");
            parse_catalog(&cached)
        }
        (result, _) => result,
    }
}

fn parse_catalog(json: &str) -> Result<Vec<Satellite>> {
    let satellites = parse_general_perturbations(json)?;
    ensure!(!satellites.is_empty(), "no usable orbital elements");
    Ok(satellites)
}

fn download(group: &str) -> Result<String> {
    crate::network::ensure_online(CELESTRAK_URL)?;
    let mut body = String::new();

    ureq::get(CELESTRAK_URL)
        .query("GROUP", group)
        .query("FORMAT", "json")
        .header(
            "User-Agent",
            concat!("groundstation/", env!("CARGO_PKG_VERSION")),
        )
        .config()
        .timeout_global(Some(REQUEST_TIMEOUT))
        .build()
        .call()?
        .into_body()
        .into_reader()
        .take(MAX_RESPONSE_BYTES)
        .read_to_string(&mut body)?;

    Ok(body)
}

fn cache_path(group: &str) -> Result<PathBuf> {
    let sanitized_group: String = group
        .chars()
        .filter(|character| character.is_ascii_alphanumeric() || *character == '-')
        .collect();

    Ok(dirs::cache_dir()
        .context("no cache directory")?
        .join("groundstation")
        .join(format!("gp-{sanitized_group}.json")))
}

fn write_cache(path: &PathBuf, contents: &str) -> Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }

    let temporary = path.with_extension(format!("{}.tmp", std::process::id()));
    fs::write(&temporary, contents)?;
    fs::rename(temporary, path)?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_empty_or_invalid_catalogs() {
        for contents in ["[]", "not a catalog", "[{}]"] {
            assert!(parse_catalog(contents).is_err());
        }
    }

    #[test]
    fn offline_without_a_cache_returns_immediately() {
        assert!(load_group("uncached-test-group", true).unwrap().is_empty());
    }
}
