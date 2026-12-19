import { createSignal, For } from "solid-js";

const ORBIT = { image: "orbit", label: "Orbit view", alt: "An orbit highlighted around Earth alongside upcoming satellite passes" };

const VIEWS = [
  ORBIT,
  { image: "chase", label: "Ride with the ISS", alt: "The path of the International Space Station over Earth’s sunlit horizon" },
  { image: "close", label: "Hubble", alt: "Hubble’s orbit over Africa and the lights of Europe" },
  { image: "tiangong", label: "Tiangong", alt: "Tiangong’s orbit above East Asia at dusk" },
  { image: "ring", label: "GOES 16", alt: "The wide orbit of the GOES 16 weather satellite around Earth" },
  { image: "close2", label: "Night over Japan", alt: "Hubble’s path over the lights of Japan" },
];

const IMAGE_WIDTHS_IN_PX = [448, 640, 832, 1_024, 1_280];
const getImageUrl = (image: string, widthInPx: number) =>
  `${import.meta.env.BASE_URL}shots/${image}-${widthInPx}.webp`;

const SWIPE_THRESHOLD_IN_PX = 44;

const getAdjacentView = (view: typeof ORBIT, direction: -1 | 1) =>
  VIEWS.at((VIEWS.indexOf(view) + direction + VIEWS.length) % VIEWS.length) ?? ORBIT;

const ROTATION_BY_DIRECTION = {
  previous: "rotate(180 8 8)",
  next: "",
  down: "rotate(90 8 8)",
};

const Chevron = (props: { direction: keyof typeof ROTATION_BY_DIRECTION }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M6 3.5 10.5 8 6 12.5"
      transform={ROTATION_BY_DIRECTION[props.direction]}
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export const Screenshot = () => {
  const [selectedView, setSelectedView] = createSignal(ORBIT);
  const [maybeTouchStart, setTouchStart] = createSignal<Touch>();

  return (
    <figure id="orbit" class="screenshots" aria-label="Groundstation screenshots">
      <img
        sizes="(max-width: 400px) calc(100vw - 40px), (max-width: 880px) 90vw, (max-width: 1600px) 51.6vw, 826px"
        srcset={IMAGE_WIDTHS_IN_PX.map((widthInPx) =>
          `${getImageUrl(selectedView().image, widthInPx)} ${widthInPx}w`
        ).join(", ")}
        src={getImageUrl(selectedView().image, 832)}
        alt={selectedView().alt}
        width="1280"
        height="820"
        draggable={false}
        onTouchStart={(event) => {
          setTouchStart(event.touches.length === 1 ? event.touches.item(0) ?? undefined : undefined);
        }}
        onTouchCancel={() => setTouchStart(undefined)}
        onTouchEnd={(event) => {
          const maybeStart = maybeTouchStart();
          const maybeEnd = event.changedTouches.item(0);
          setTouchStart(undefined);

          if (!maybeStart || !maybeEnd) {
            return;
          }

          const distanceInPx = maybeStart.clientX - maybeEnd.clientX;

          if (Math.abs(distanceInPx) > Math.max(SWIPE_THRESHOLD_IN_PX, Math.abs(maybeStart.clientY - maybeEnd.clientY))) {
            setSelectedView(getAdjacentView(selectedView(), distanceInPx > 0 ? 1 : -1));
          }
        }}
      />
      <figcaption class="view-picker">
        <button type="button" aria-label="Previous view" onClick={() => setSelectedView(getAdjacentView(selectedView(), -1))}>
          <Chevron direction="previous" />
        </button>
        <label class="object-picker">
          <span aria-live="polite">{selectedView().label}</span>
          <Chevron direction="down" />
          <select
            aria-label="Choose a satellite view"
            value={selectedView().image}
            onChange={(event) => {
              setSelectedView(VIEWS.at(event.currentTarget.selectedIndex) ?? ORBIT);
            }}
          >
            <For each={VIEWS}>
              {(view) => <option value={view.image}>{view.label}</option>}
            </For>
          </select>
        </label>
        <button type="button" aria-label="Next view" onClick={() => setSelectedView(getAdjacentView(selectedView(), 1))}>
          <Chevron direction="next" />
        </button>
      </figcaption>
    </figure>
  );
};
