use std::path::Path;

use anyhow::{Context, Result};
use flate2::read::GzDecoder;
use groundstation_astro::catalog::{
    NameTable, ObjectNames, StarDetails, StarRecord, encode_records,
};
use serde::Deserialize;

use crate::{download, write_compressed};

/// Naked-eye stars, enough for a backdrop to satellite passes.
pub const DEFAULT_LIMITING_MAGNITUDE: f32 = 6.5;
const HYG_URL: &str =
    "https://codeberg.org/astronexus/hyg/media/branch/main/data/hyg/CURRENT/hyg_v44.csv.gz";
const UNKNOWN_DISTANCE_PC: f64 = 100_000.0;
const DEFAULT_COLOR_INDEX: f32 = 0.6;
const SUN_CATALOG_ID: u32 = 0;
const GREEK_LETTER_BY_BAYER_ABBREVIATION: [(&str, &str); 24] = [
    ("Alp", "α"),
    ("Bet", "β"),
    ("Gam", "γ"),
    ("Del", "δ"),
    ("Eps", "ε"),
    ("Zet", "ζ"),
    ("Eta", "η"),
    ("The", "θ"),
    ("Iot", "ι"),
    ("Kap", "κ"),
    ("Lam", "λ"),
    ("Mu", "μ"),
    ("Nu", "ν"),
    ("Xi", "ξ"),
    ("Omi", "ο"),
    ("Pi", "π"),
    ("Rho", "ρ"),
    ("Sig", "σ"),
    ("Tau", "τ"),
    ("Ups", "υ"),
    ("Phi", "φ"),
    ("Chi", "χ"),
    ("Psi", "ψ"),
    ("Ome", "ω"),
];
const SUPERSCRIPT_BY_DIGIT: [(char, char); 10] = [
    ('0', '⁰'),
    ('1', '¹'),
    ('2', '²'),
    ('3', '³'),
    ('4', '⁴'),
    ('5', '⁵'),
    ('6', '⁶'),
    ('7', '⁷'),
    ('8', '⁸'),
    ('9', '⁹'),
];

#[derive(Deserialize)]
struct HygRow {
    id: u32,
    hip: Option<u32>,
    proper: String,
    rarad: f64,
    decrad: f64,
    dist: f64,
    pmra: f64,
    pmdec: f64,
    mag: f32,
    ci: Option<f32>,
    bayer: String,
    flam: Option<u32>,
    con: String,
}

struct Star {
    record: StarRecord,
    details: StarDetails,
    names: ObjectNames,
}

pub fn build(output_directory: &Path, limiting_magnitude: f32) -> Result<()> {
    let compressed = download(HYG_URL)?;
    let mut reader = csv::Reader::from_reader(GzDecoder::new(compressed.as_slice()));
    let mut stars = reader
        .deserialize::<HygRow>()
        .filter_map(|row| match row {
            Ok(row) if row.id != SUN_CATALOG_ID && row.mag <= limiting_magnitude => {
                Some(Ok(star_from_row(row)))
            }
            Ok(_) => None,
            Err(error) => Some(Err(error)),
        })
        .collect::<Result<Vec<_>, _>>()
        .context("parsing HYG catalog")?;
    stars.sort_by(|left, right| left.record.magnitude().total_cmp(&right.record.magnitude()));

    let records: Vec<StarRecord> = stars.iter().map(|star| star.record).collect();
    let details: Vec<StarDetails> = stars.iter().map(|star| star.details).collect();
    let names: Vec<(u32, ObjectNames)> = stars
        .into_iter()
        .zip(0_u32..)
        .filter(|(star, _)| star.names.common_name.is_some() || !star.names.designations.is_empty())
        .map(|(star, index)| (index, star.names))
        .collect();

    write_compressed(
        &output_directory.join("stars.bin.zst"),
        &encode_records(&records),
    )?;
    write_compressed(
        &output_directory.join("star_details.bin.zst"),
        &encode_records(&details),
    )?;
    write_compressed(
        &output_directory.join("star_names.tsv.zst"),
        NameTable::encode(&names).as_bytes(),
    )?;

    Ok(())
}

fn star_from_row(row: HygRow) -> Star {
    let maybe_distance_pc = (row.dist > 0.0 && row.dist < UNKNOWN_DISTANCE_PC).then_some(row.dist);
    let designations = [
        bayer_designation(&row.bayer, &row.con),
        row.flam.map(|number| format!("{number} {}", row.con)),
    ]
    .into_iter()
    .flatten()
    .collect();

    Star {
        record: StarRecord::encode(
            row.rarad,
            row.decrad,
            [row.pmra, row.pmdec],
            row.mag,
            row.ci.unwrap_or(DEFAULT_COLOR_INDEX),
        ),
        details: StarDetails::new(row.hip.unwrap_or(0), maybe_distance_pc),
        names: ObjectNames {
            common_name: Some(row.proper).filter(|name| !name.is_empty()),
            designations,
        },
    }
}

fn bayer_designation(bayer: &str, constellation: &str) -> Option<String> {
    let (letter, maybe_index) = bayer
        .split_once('-')
        .map_or((bayer, None), |(letter, index)| (letter, Some(index)));
    let (_, greek_letter) = GREEK_LETTER_BY_BAYER_ABBREVIATION
        .iter()
        .find(|(abbreviation, _)| *abbreviation == letter)?;
    let superscript: String = maybe_index
        .unwrap_or_default()
        .chars()
        .filter_map(|digit| {
            SUPERSCRIPT_BY_DIGIT
                .iter()
                .find(|(candidate, _)| *candidate == digit)
                .map(|(_, superscript)| *superscript)
        })
        .collect();

    Some(format!("{greek_letter}{superscript} {constellation}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_bayer_designations() {
        assert_eq!(bayer_designation("Alp", "CMa").as_deref(), Some("α CMa"));
        assert_eq!(bayer_designation("Alp-2", "Cen").as_deref(), Some("α² Cen"));
        assert_eq!(bayer_designation("", "Cen"), None);
    }
}
