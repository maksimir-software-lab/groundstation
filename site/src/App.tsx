import { Headline } from "./components/Headline";
import { Screenshot } from "./components/Screenshot";
import { Starfield } from "./components/Starfield";
import { APP_VERSION, DOWNLOAD_URL, IS_DOWNLOAD_AVAILABLE, MINIMUM_MACOS_VERSION } from "./config";

const Download = () => (
  <div class="download">
    {IS_DOWNLOAD_AVAILABLE ? (
      <>
        <a
          class="button"
          href={DOWNLOAD_URL}
          download={`Groundstation-${APP_VERSION}.dmg`}
          aria-describedby="requirements"
        >
          Download for free
          <span aria-hidden="true">↓</span>
        </a>
        <p id="requirements" class="meta">
          Version {APP_VERSION} · Apple silicon · macOS {MINIMUM_MACOS_VERSION} or later
        </p>
      </>
    ) : (
      <>
        <p>Coming soon for Mac</p>
        <p class="meta">Apple silicon · macOS {MINIMUM_MACOS_VERSION} or later</p>
      </>
    )}
  </div>
);

export const App = () => (
  <div class="page" id="top">
    <Starfield />
    <header class="navigation">
      <a class="brand" href="#top">
        <img src={`${import.meta.env.BASE_URL}icon.png`} alt="" width="34" height="34" />
        Groundstation
      </a>
      <a class="preview-link" href="#orbit">
        Screenshots
      </a>
    </header>
    <main>
      <section class="intro">
        <Headline level="h1" lines={["Track satellites", "on your Mac."]} />
        <p class="subtitle">
          See when the International Space Station will fly over your home and where to look for it. Follow its orbit or explore thousands of other satellites.
        </p>
        <Download />
      </section>
      <Screenshot />
    </main>
    <footer>
      <div class="company">
        <span>© 2026 Maksimir software lab d.o.o.</span>
        <nav aria-label="Company and project">
          <a href="/imprint">Imprint</a>
          <a href="/privacy">Privacy</a>
          <a href="https://stargaze.maksimir.dev/">Stargaze</a>
        </nav>
      </div>
      <span class="credits">
        Satellite orbits from CelesTrak · Night lights from NASA Black Marble · Maps © OpenStreetMap contributors
      </span>
    </footer>
  </div>
);
