import type { RegionId } from "@/lib/regions";

const paths = {
  refresh: "M20 4v6h-6M4 20v-6h6M20 10a8.1 8.1 0 0 0-14.8-2M4 14a8.1 8.1 0 0 0 14.8 2",
  arrow: "M5 19 19 5M6 5h13v13",
  back: "M21 12H3m8-8-8 8 8 8",
  next: "M4 12h16m-7-7 7 7-7 7",
  down: "m5 9 7 7 7-7",
  monitor: "M2 4h20v13H2zM8 21h8m-4-4v4",
  controller:
    "M8 6h8q4 0 5 5l1 5q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-5q1-5 5-5ZM6 11h4M8 9v4m7-1v.3M18 10v.3",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 3",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-5 4-5 16 0 20 5-4 5-16 0-20Z",
  check: "m4 13 5 5L21 6",
  close: "M5 5l14 14M5 19 19 5",
  tool: "M5 3l16 16-2 2L3 5ZM15 9l1-5 5-1-1 5-5 1ZM8 14l-5 5 2 2 5-5",
  more: "M12 3v18M3 12h18",
};
export function Icon({ name, size = 20 }: { name: keyof typeof paths | "alert"; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      {name === "alert" ? (
        <path
          fill="currentColor"
          stroke="none"
          fillRule="evenodd"
          d="M11 2h2l11 20H0ZM10.7 9h2.6l-.4 6h-1.8Zm.1 7.5h2.4V19h-2.4Z"
        />
      ) : (
        <path d={paths[name]} />
      )}
    </svg>
  );
}

// Silhuetas estilizadas, sem fronteiras políticas.
const outlines = {
  br: "M9 12l5-4 4 2 2-4 4 4 5-1-1 4 9 3-2 5-4 2-2 6-5 1-4 6-3-3 2-4-4-3v-4l-5 1-5-4 5-5Z",
  latam:
    "M4 4l4 1 3 6 6 1 1-3 2 1-3 4-5-1-5-5ZM17 14l4-3 4 1 5 4 6 2-3 5-3 1-2 4-4 2-3 7-3-3 1-9-5-4 1-5ZM18 6l6 2h-4Z",
  na: "M4 12l1-5 5-1 5 3 4-2 4 1-2 4 4 2 2-6 4 3 3 4-6 2-4 5 1 5-4-3-3 2 1 4 4 2-5-1-7-10 1-6-3-4ZM28 4l9 1-5 5ZM17 5l4-2 5 2-3 2Z",
  eu: "M4 25h6l3-6 6-3-1-3-3 2-1-3 8-9 5 2-2 5-3 4 4 1 3-6 6 1 2 4-3 4 2 3-4 2-1 4-3-1-4 4 2 3-6-4-3-6-2 2 3 5-6-5-4 6-4-1ZM8 13l2-4 2 9-5 1 2-3ZM2 16l3-2 1 4-4 1Z",
  ap: "M3 10l6-5 6 2 6-3 12 2-5 4 2 2-4 3-4-3-1 6-4 1 2 3-2 2-4-6-4 4-1-6-5-1ZM8 23l9 4-5-1ZM21 31l7-4 3 2 2-2 3 7-4 3-5-3-6 1ZM24 21l1-3 2 6ZM18 25l4-2 1 4ZM28 24l7 1-1 3ZM29 18l6-7-1 5Z",
  kr: "M22 4l4 2-1 5 3 5-2 2 4 7-1 5-6 2-5 2-2-3 2-4-3-4 2-2-4-3 2-4-4-1 6-5 2 1ZM16 36l4-1-1 2-4 1Z",
};

export function RegionMark({ id }: { id: RegionId }) {
  return (
    <svg viewBox="0 0 40 40" width="44" height="44" aria-hidden="true" className="region-mark">
      <path
        d="M1 8V1h7m24 0h7v7m0 24v7h-7M8 39H1v-7M0 20h40M20 0v40"
        stroke="currentColor"
        opacity=".42"
        fill="none"
      />
      <path d={outlines[id]} fill="currentColor" />
    </svg>
  );
}
