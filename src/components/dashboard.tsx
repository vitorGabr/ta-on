"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { readPanel, refreshPanel, type Panel, type PanelRegion } from "@/lib/panel";
import { regions, type RegionId } from "@/lib/regions";
import type { RegionStatus } from "@/lib/status";
import { Header, Hero } from "./branding";
import { Badge, Bulletins, DataNotice, Summary } from "./bulletins";
import { Icon, RegionMark } from "./icons";
import { StatusArt } from "./status-art";

type Props = {
  initial: RegionStatus[];
  servedAt: number;
  selected?: RegionId;
};

function RegionLink({ id }: { id: RegionId }) {
  return (
    <Link className="action" href={`/regiao/${id}`} aria-label={`Ver detalhes de ${regions[id]}`}>
      Ver detalhes <Icon name="arrow" size={17} />
    </Link>
  );
}

function Spotlight({
  region,
  zone,
  detail = false,
}: {
  region: PanelRegion;
  zone: string;
  detail?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const updatesId = useId();
  const Heading = detail ? "h1" : "h2";
  return (
    <section
      className="spotlight"
      data-tone={region.severity ?? region.state}
      aria-labelledby="spotlight-heading"
    >
      <div className="spotlight-top">
        <div className="spotlight-title">
          <div className="region-name">
            <Heading id="spotlight-heading">{region.name}</Heading>
            {!detail && <span>{region.id}</span>}
          </div>
          <Badge region={region} />
        </div>
        <StatusArt state={region.state} severity={region.severity} />
      </div>
      <DataNotice region={region} zone={zone} />
      {detail ? (
        <Bulletins region={region} zone={zone} detail />
      ) : (
        <>
          <Summary region={region} zone={zone} />
          <div className="actions">
            <RegionLink id={region.id} />
            <button
              type="button"
              className="expand"
              aria-expanded={expanded}
              aria-controls={updatesId}
              onClick={() => setExpanded(!expanded)}
            >
              Atualizações <Icon name="down" size={16} />
            </button>
          </div>
          <div id={updatesId} hidden={!expanded}>
            {expanded && <Bulletins region={region} zone={zone} />}
          </div>
        </>
      )}
    </section>
  );
}

function RegionList({ entries, zone }: { entries: PanelRegion[]; zone: string }) {
  return (
    <section className="regions" aria-labelledby="regions-heading">
      <div className="section-title">
        <span className="stripes" />
        <h2 id="regions-heading">Outras regiões</h2>
        <span className="ruler" />
        <Icon name="more" size={16} />
      </div>
      {entries.map((region) => (
        <details key={region.id} className="region-row" name="region">
          <summary>
            <RegionMark id={region.id} />
            <span className="row-name">
              <span>{region.name}</span>
              <small>{region.id}</small>
            </span>
            <Badge region={region} compact />
            <Icon name="down" />
          </summary>
          <div className="row-content">
            <div className="row-poster" data-tone={region.severity ?? region.state}>
              <Badge region={region} />
              <StatusArt state={region.state} severity={region.severity} />
            </div>
            <DataNotice region={region} zone={zone} />
            <Bulletins region={region} zone={zone} />
            <RegionLink id={region.id} />
          </div>
        </details>
      ))}
    </section>
  );
}

export function Dashboard({ initial, servedAt, selected }: Props) {
  const [panel, setPanel] = useState<Panel>({
    data: initial,
    offline: false,
    announcement: "",
    feedback: "",
  });
  const { data, offline, announcement, feedback } = panel;
  const [now, setNow] = useState(servedAt);
  const [zone, setZone] = useState("America/Sao_Paulo");
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  const refresh = useCallback(
    async (manual = false) => {
      if (busy.current) return;
      busy.current = true;
      setRefreshing(true);
      if (manual) setPanel((prev) => ({ ...prev, announcement: "", feedback: "" }));
      let result: RegionStatus[] | null = null;
      try {
        const response = await fetch("/api/status", {
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        if (response.ok) result = readPanel(await response.json());
      } catch {
        // Keep the previous snapshot on timeout, network or decoding errors.
      }
      setPanel((prev) => refreshPanel(prev, result, manual, selected ?? "br"));
      setNow(Date.now());
      setRefreshing(false);
      busy.current = false;
    },
    [selected],
  );

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => {
      setPanel((prev) => ({ ...prev, feedback: "" }));
    }, 2400);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 10000);
    const poll = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 60000);
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    const frame = requestAnimationFrame(() => {
      setNow(Date.now());
      setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo");
    });
    return () => {
      window.clearInterval(clock);
      window.clearInterval(poll);
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const focus = data.find((r) => r.id === selected) ?? data[0];
  const lastFetch = focus.fetchedAt ? new Date(focus.fetchedAt) : null;
  const age = lastFetch && Math.max(0, Math.floor((now - lastFetch.getTime()) / 60000));
  const connected = !offline && data.every((r) => r.fetchedAt && !r.stale);
  let connection = "Ao vivo";
  if (offline) connection = "Sem conexão";
  else if (focus.stale) connection = "Sem atualização";
  else if (focus.state === "sem_dados") connection = "Sem dados";
  else if (!connected) connection = "Dados parciais";
  return (
    <>
      <Header>
        <div className="sync">
          <div className="sync-info">
            <span className="live" data-connected={connected}>
              {connection}
            </span>
            {refreshing || feedback ? (
              <span>{refreshing ? "Consultando…" : feedback}</span>
            ) : (
              lastFetch && (
                <time
                  dateTime={lastFetch.toISOString()}
                  title={lastFetch.toLocaleString("pt-BR", { timeZone: zone })}
                >
                  {focus.stale ? "Consulta" : "Atualizado"} há {age} min
                </time>
              )
            )}
          </div>
          <button
            type="button"
            onClick={() => refresh(true)}
            aria-disabled={refreshing}
            aria-label="Atualizar status"
            title="Atualizar status"
          >
            <Icon name="refresh" size={18} />
            <span>Atualizar</span>
          </button>
        </div>
      </Header>
      <main id="conteudo">
        {!selected && <Hero />}
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>
        {selected && (
          <nav aria-label="Navegação da região" className="shell breadcrumb">
            <Link href="/">
              <Icon name="back" size={17} /> Todas as regiões
            </Link>
            <span>Valorant / {focus.id}</span>
          </nav>
        )}
        <div className={`shell panel${selected ? " detail" : ""}`}>
          <Spotlight region={focus} zone={zone} detail={!!selected} />
          <RegionList entries={data.filter((r) => r.id !== focus.id)} zone={zone} />
        </div>
      </main>
    </>
  );
}
