import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Tá On? — Status dos servidores de VALORANT";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function getLandscape() {
  "use cache";
  const data = await readFile(join(process.cwd(), "public", "estacao.svg"));
  return data.toString("base64");
}

export default async function Image() {
  const landscape = await getLandscape();
  const ink = "#191a19";
  const paper = "#f1ede2";

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: paper,
        color: ink,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          height: 83,
          background: ink,
          color: paper,
          paddingLeft: 54,
          fontSize: 30,
          letterSpacing: 5,
        }}
      >
        <svg width="50" height="44" viewBox="0 0 40 34">
          <path
            fill="#ff5033"
            d="M0 33 3.5 21H11L7.5 33ZM11 33 17.4 11H25L18.6 33ZM22 33 31.3 1H39L29.7 33Z"
          />
        </svg>
        <span style={{ marginLeft: 28 }}>VALORANT</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 262,
          top: 83,
          width: 1680,
          height: 468,
          backgroundImage: `url(data:image/svg+xml;base64,${landscape})`,
          backgroundSize: "1680px 468px",
        }}
      />
      <div style={{ display: "flex", marginLeft: 48, marginTop: 90, transform: "skewX(-6deg)" }}>
        <svg width="540" height="215" viewBox="0 0 378 150">
          <path
            fill={ink}
            fillRule="evenodd"
            d="M0 25H70V56H50V150H19V56H0ZM76 25H120L136 150H104L102 129H91L89 150H59ZM96 57L92 103H101ZM88 18L100 0H127L108 18Z"
          />
          <path
            fill="#e63d22"
            fillRule="evenodd"
            d="M154 40L169 25H212L227 40V135L212 150H169L154 135ZM184 53V122H197V53ZM235 25H264L281 81V25H309V150H281L263 91V150H235ZM317 40L332 25H363L378 40V79L359 99V111H330V88L350 69V51H344V65H317ZM330 119H359V150H330Z"
          />
        </svg>
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          bottom: 0,
          left: 0,
          width: 1200,
          height: 80,
          alignItems: "center",
          paddingLeft: 54,
          background: ink,
          color: paper,
          fontSize: 28,
          letterSpacing: 3,
        }}
      >
        STATUS DOS SERVIDORES
      </div>
    </div>,
    size,
  );
}
