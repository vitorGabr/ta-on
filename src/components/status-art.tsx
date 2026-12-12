import { useId } from "react";
import type { Severity, State } from "@/lib/regions";

const labels = {
  operando: "Antena com ondas de sinal contínuas",
  incidente: "Triângulo de alerta com falhas de transmissão",
  manutencao_agendada: "Relógio marcado por uma contagem regressiva",
  em_manutencao: "Engrenagem sobre faixas de obras",
  sem_dados: "Transmissão interrompida por estática",
};

function Fracture({ severity }: { severity: Severity | null }) {
  const shift = severity === "critical" ? 13 : severity === "warning" ? 6 : 1;
  return (
    <>
      <path
        fill="currentColor"
        d="M117 19h13l39 67h-17l-28-47-29 47H78ZM75 91h17l-21 36h107l-21-36h16l25 43-5 9H54l-5-9ZM115 62h18l-3 24h-13ZM117 91h13l-2 13h-9ZM117 110h14v12h-14Z"
      />
      <g transform={`translate(${shift} 0)`} fill="currentColor">
        <path d="M55 85h41v6H71v-3H55ZM104 85h30v6h-30ZM149 85h37v6h-37ZM194 87h11v2h-11Z" />
        <path d="M62 103h21v4H62ZM165 103h21v4h-21ZM35 139h32v3H35ZM185 139h24v3h-24Z" />
      </g>
      <path
        d="M49 116h48m68 0h46M108 51h32m-80 55h24m77 0h21M79 133h66"
        stroke="var(--ink)"
        strokeWidth={shift / 3}
      />
      <path
        d="M87 69h27m41 4h13m-92 51h20m105 4h21M29 106h21M46 96h17m117 16h28"
        stroke="currentColor"
        strokeWidth="2"
      />
    </>
  );
}

function Illustration({ state, severity }: ArtProps) {
  switch (state) {
    case "incidente":
      return <Fracture severity={severity} />;
    case "operando":
      return (
        <g fill="none" stroke="currentColor" strokeWidth="7">
          <path d="M99 149l25-85 25 85m-39-38 32 26h-36l31-26Z" />
          <circle cx="124" cy="65" r="10" fill="currentColor" />
          <path d="M102 39q-25 26 0 52m44-52q25 26 0 52" />
          <path className="wave" d="M86 24q-40 41 0 82m76-82q40 41 0 82" />
        </g>
      );
    case "manutencao_agendada":
      return (
        <g stroke="currentColor" fill="none">
          <circle cx="124" cy="90" r="52" strokeDasharray="5 6" strokeWidth="9" />
          <path
            d="M72 90a52 52 0 1 0 52-52M109 23h30m-15 0v15m-45 6 9 10m36 6v30l25 16"
            strokeWidth="10"
          />
          <path d="M33 68h39M48 81h14m-40 34h48" strokeWidth="3" />
        </g>
      );
    case "em_manutencao":
      return (
        <g fill="currentColor" transform="translate(124 84)">
          <path
            fillRule="evenodd"
            d="M48 0a48 48 0 1 1-96 0 48 48 0 1 1 96 0ZM24 0a24 24 0 1 1-48 0 24 24 0 1 1 48 0Z"
          />
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} transform={`rotate(${45 * i})`} d="M-11-40l3-22H8l3 22Z" />
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} transform={`translate(${16 * i - 96} 66)`} d="M0 0h8L0 12h-8Z" />
          ))}
        </g>
      );
    case "sem_dados":
      return (
        <g stroke="currentColor">
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              strokeWidth={(i % 4) + 1}
              strokeDasharray={`${(i % 9) + 4} ${(i % 7) + 2} ${(i % 33) + 1} 8`}
              d={`M${37 + ((i * 19) % 36)} ${37 + 3 * i}h${98 + ((i * 27) % 44)}`}
            />
          ))}
          <path d="M72 142 176 24" stroke="var(--ink)" strokeWidth="25" />
          <path d="M72 142 176 24" strokeWidth="8" />
        </g>
      );
  }
}

type ArtProps = { state: State; severity: Severity | null };
export function StatusArt(props: ArtProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 248 170" role="img" aria-label={labels[props.state]} className="status-art">
      <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".85" fill="currentColor" />
      </pattern>
      <path d="M12 80L176 1H240V112L131 169H12Z" fill={`url(#${id})`} opacity=".32" />
      <g stroke="currentColor" fill="none" opacity=".64">
        <circle cx="124" cy="85" r="79" strokeDasharray="97 34 24 28 69 50" strokeWidth=".8" />
        <circle cx="124" cy="85" r="72" strokeDasharray="1 7" strokeWidth="4" />
        <path d="M22 32h12m-6-6v12m188 90h12m-6-6v12M124 0v14M22 85h30m143 0h48M124 155v15" />
      </g>
      <Illustration {...props} />
    </svg>
  );
}
