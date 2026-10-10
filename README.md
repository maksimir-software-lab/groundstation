<p align="center">
  <img src="site/public/icon.png" width="112" height="112" alt="Groundstation app icon" />
</p>

<h1 align="center">Groundstation</h1>

<p align="center">
  Everything in orbit, live. A fast, native satellite tracker for macOS.
</p>

<p align="center">
  <img src="site/public/shots/orbit.jpg" alt="Groundstation showing Earth wrapped in satellites, one orbit highlighted with its upcoming passes" />
</p>

Groundstation tracks every active satellite around Earth in real time, from where you stand. Pick one to see its orbit, when it next passes over you, how high it climbs and whether you can see it with your own eyes. It is written in Rust and draws with Metal through wgpu.

Groundstation shares its design and engine with [Stargaze](https://github.com/maksimir-software-lab/stargaze), its sibling app for stargazing and astronomy.

## Features

- **Every active satellite**: the full CelesTrak catalog, propagated with SGP4 and interpolated for smooth, cheap motion
- **Orbit view**: Earth wrapped in its satellites, from the low-orbit swarm out to the geostationary ring, with a soft atmospheric glow
- **Fly along**: zoom all the way in and the camera settles behind the selected satellite, or above your own location
- **Passes**: upcoming passes over you with their peak elevation, marked when the satellite is sunlit against a dark sky and visible by eye
- **Sky plot, ground track and live telemetry** for the selected satellite
- **Groups**: stations, navigation, weather, communications, science and Starlink, highlighted in gold, or shown alone
- **Sky view**: satellites crossing your sky with fading trails, over your real horizon traced from elevation data
- **Your location** on a 3D globe with OpenStreetMap detail, and your height above the ground
- **Time travel**: rewind, fast-forward or scrub through a night to plan passes

## Install

Download the latest DMG from the [releases](https://github.com/maksimir-software-lab/groundstation/releases), open it and drag Groundstation to Applications.

Requires macOS 13 or later on Apple silicon.

## Controls

| Input | Action |
| --- | --- |
| Drag | Turn the Earth, or look around the sky |
| Scroll or pinch | Zoom; close in to ride along with a satellite |
| Click | Pick a satellite |
| `O` | Switch between the orbit and sky views |
| `/` | Find a satellite |
| `F` | Follow the selection |
| `T` | Time controls |
| `W` | Location |
| `L` | Layers |
| `Space` | Pause time |
| `?` | All shortcuts |

## Build from source

You need Xcode's command line tools and [rustup](https://rustup.rs). The toolchain is pinned in `rust-toolchain.toml` and installs itself on first build.

```sh
cargo run --release
```

Useful options:

```sh
cargo run --release -- --latitude 43.86 --longitude 18.41 --target ISS
cargo run --release -- --satellite-groups stations,starlink
cargo run --release -- --help
```

Before committing:

```sh
cargo fmt --all
cargo clippy --workspace --all-targets
cargo test --workspace
```

## Data and assets

Satellites are downloaded from CelesTrak at launch and cached; with `--offline` the app uses the cache only. The catalogs and textures in `assets/` are generated, compact binaries, checked in so a build needs no downloads. `cargo xtask` rebuilds them:

| Command | What it builds |
| --- | --- |
| `cargo xtask catalogs` | Every catalog in `assets/catalogs` |
| `cargo xtask stars` | Naked-eye stars from HYG |
| `cargo xtask textures` | Milky Way, planets and Earth in `assets/textures` |
| `cargo xtask solar-system` | Moon and minor planet ephemerides |
| `cargo xtask places` | GeoNames places for the location picker |
| `cargo xtask coastlines` | Land outlines for the ground track map |

Downloads are cached in `target/xtask-cache`.

## Releasing

```sh
cargo xtask bundle
```

builds `target/release/Groundstation.app`. For a signed, notarized DMG:

```sh
GROUNDSTATION_SIGNING_IDENTITY="Developer ID Application: …" \
GROUNDSTATION_NOTARY_PROFILE=<notarytool keychain profile> \
cargo xtask release
```

Instead of a keychain profile, notarization can use an App Store Connect API key through `APPLE_NOTARY_KEY_PATH`, `APPLE_NOTARY_KEY_ID` and `APPLE_NOTARY_ISSUER_ID`. Without notarization credentials the DMG is signed but not notarized; `--is-unsigned` builds an ad-hoc signed DMG for local testing. Credentials stay in your keychain; only their names come from the environment.

The bundle step compiles the app icon from `assets/Groundstation.icon` with `actool` and writes `Acknowledgements.txt`, with every data license and the license of every Rust crate compiled in.

## Project layout

| Path | Contents |
| --- | --- |
| `crates/app` | The macOS app: GPUI interface, ground station, orbit view, scene building, settings |
| `crates/render` | wgpu renderer and WGSL shaders: sky, stars, bodies, orbit view, bloom, globe |
| `crates/astro` | Astronomy: time scales, frames, satellites and pass prediction, Solar System |
| `crates/assets` | Texture and catalog formats, compression, transcoding |
| `xtask` | Asset builders, bundling and releases |
| `site` | Landing page (SolidJS 2, Vite): `pnpm --dir site dev` |

## Credits

Satellite orbital elements from CelesTrak, courtesy of T.S. Kelso. Stars from the HYG database. Milky Way from ESA/Gaia/DPAC. Planet textures from Solar System Scope. Night lights from NASA's Black Marble. Places from GeoNames. Maps © OpenStreetMap contributors, via OpenMapTiles and OpenFreeMap. Terrain from AWS Terrain Tiles. Full notices are in `assets/catalogs/NOTICE`, `assets/textures/NOTICE` and the app's Acknowledgements.

## License

Groundstation is available under either the [MIT License](LICENSE-MIT) or the [Apache License 2.0](LICENSE-APACHE), at your option. Data derived from CC BY-SA sources (HYG, Gaia) is distributed under CC BY-SA, as noted in the asset notices.
