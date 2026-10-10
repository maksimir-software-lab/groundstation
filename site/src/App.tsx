import { For } from "solid-js";

import { Headline } from "./components/Headline";
import { Reveal } from "./components/Reveal";
import { Ridges } from "./components/Ridges";
import { Screenshot } from "./components/Screenshot";
import { Starfield } from "./components/Starfield";
import { DOWNLOAD_URL, MINIMUM_MACOS_VERSION } from "./config";

const SCREENSHOT_WIDTH_PX = 1_280;
const SCREENSHOT_HEIGHT_PX = 820;
const GEOSTATIONARY_WIDTH_PX = 740;
const GEOSTATIONARY_HEIGHT_PX = 560;

const GESTURES = [
  { word: "Drag", caption: "to turn the Earth" },
  { word: "Scroll", caption: "to fly closer" },
  { word: "Click", caption: "to pick a satellite" },
] as const;

const DETAILS = [
  {
    title: "Every active satellite",
    text: "The full CelesTrak catalog, propagated with SGP4 and refreshed as it changes.",
  },
  {
    title: "Passes you can see",
    text: "Predicted passes over you, with the ones lit by the Sun against a dark sky marked.",
  },
  {
    title: "Your horizon",
    text: "Real elevation data raises the mountains that hide low passes.",
  },
] as const;

const DownloadButton = (props: { label: string }) => (
  <a class="button button-primary" href={DOWNLOAD_URL} download>
    {props.label}
    <span class="button-hint" aria-hidden="true">
      ↓
    </span>
  </a>
);

const Navigation = () => (
  <header class="navigation">
    <a class="brand" href="#top" aria-label="Groundstation home">
      <img src="/icon.png" alt="" width="28" height="28" />
      <span>Groundstation</span>
    </a>
    <a class="button button-small" href={DOWNLOAD_URL} download>
      Download
    </a>
  </header>
);

const Hero = () => (
  <section class="hero" id="top">
    <Starfield />
    <Ridges />
    <div class="hero-content">
      <p class="eyebrow word" style={{ "--delay": "0s" }}>
        A satellite tracker for macOS
      </p>
      <Headline level="h1" lines={["Everything in orbit,", "live."]} delayInSeconds={0.15} />
      <p class="subtitle word" style={{ "--delay": "0.7s" }}>
        Every active satellite around Earth, tracked from where you stand.
      </p>
      <div class="actions word" style={{ "--delay": "0.85s" }}>
        <DownloadButton label="Download for Mac" />
        <a class="button button-quiet" href="#orbit">
          See it
        </a>
      </div>
    </div>
  </section>
);

const Feature = (props: {
  id?: string;
  lines: string[];
  text: string;
  source: string;
  alt: string;
  width: number;
  height: number;
  isFramed?: boolean;
}) => (
  <section class="feature" id={props.id}>
    <Reveal class="feature-copy">
      <Headline lines={props.lines} />
      <p class="subtitle word" style={{ "--delay": "0.35s" }}>
        {props.text}
      </p>
    </Reveal>
    <Reveal class="feature-media">
      <Screenshot
        source={props.source}
        alt={props.alt}
        width={props.width}
        height={props.height}
        isFramed={props.isFramed}
      />
    </Reveal>
  </section>
);

const Gestures = () => (
  <section class="gestures">
    <Reveal>
      <Headline lines={["Three gestures."]} />
      <div class="gesture-row">
        <For each={GESTURES}>
          {(gesture, index) => (
            <div class="gesture word" style={{ "--delay": `${0.25 + index() * 0.12}s` }}>
              <span class="gesture-word">{gesture.word}</span>
              <span class="gesture-caption">{gesture.caption}</span>
            </div>
          )}
        </For>
      </div>
    </Reveal>
  </section>
);

const Details = () => (
  <section class="details">
    <Reveal class="detail-grid">
      <For each={DETAILS}>
        {(detail, index) => (
          <div class="detail word" style={{ "--delay": `${index() * 0.1}s` }}>
            <h3>{detail.title}</h3>
            <p>{detail.text}</p>
          </div>
        )}
      </For>
    </Reveal>
  </section>
);

const Closing = () => (
  <section class="closing">
    <Starfield />
    <Reveal class="closing-content">
      <Headline lines={["Look up."]} />
      <div class="actions word" style={{ "--delay": "0.3s" }}>
        <DownloadButton label="Download for Mac" />
      </div>
      <p class="meta word" style={{ "--delay": "0.45s" }}>
        Free · macOS {MINIMUM_MACOS_VERSION} or later · Apple silicon
      </p>
    </Reveal>
  </section>
);

const Footer = () => (
  <footer class="footer">
    <span>© 2026 Nico Möhn</span>
    <span class="footer-credits">
      Satellites from CelesTrak · Stars from HYG · Milky Way from ESA/Gaia/DPAC · Maps ©
      OpenStreetMap contributors · Terrain from AWS Terrain Tiles
    </span>
  </footer>
);

export const App = () => (
  <>
    <Navigation />
    <main>
      <Hero />
      <section class="showcase" id="orbit">
        <Reveal>
          <Screenshot
            source="/shots/orbit.jpg"
            alt="Groundstation showing Earth wrapped in satellites, one orbit highlighted with its upcoming passes"
            width={SCREENSHOT_WIDTH_PX}
            height={SCREENSHOT_HEIGHT_PX}
          />
        </Reveal>
      </section>
      <Feature
        lines={["Low orbit to", "geostationary."]}
        text="Step back from the swarm of low orbits to the ring of satellites parked over the equator."
        source="/shots/geostationary.jpg"
        alt="Earth inside the ring of geostationary satellites"
        width={GEOSTATIONARY_WIDTH_PX}
        height={GEOSTATIONARY_HEIGHT_PX}
      />
      <Gestures />
      <Details />
      <Closing />
    </main>
    <Footer />
  </>
);
