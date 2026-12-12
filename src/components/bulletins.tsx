import { severities, states } from "@/lib/regions";
import type { PanelRegion } from "@/lib/panel";
import { latestUpdate, updateDate } from "@/lib/updates";
import type { StatusItem, StatusUpdate } from "@/lib/status";
import { Icon } from "./icons";

const platforms: Record<string, string> = {
  windows: "PC",
  macos: "macOS",
  xbox: "Xbox",
  ps5: "PS5",
  ps4: "PS4",
  android: "Android",
  ios: "iOS",
};

export function Badge({ region, compact = false }: { region: PanelRegion; compact?: boolean }) {
  const { state, severity } = region;
  const icon = {
    operando: "check",
    incidente: "alert",
    sem_dados: "close",
    dados_parciais: "alert",
    manutencao: "tool",
    em_manutencao: "tool",
    manutencao_agendada: "clock",
  } as const;
  return (
    <span className={`badge ${compact ? "compact" : ""}`} data-tone={severity ?? state}>
      {region.stale && <span className="previous">Anterior</span>}
      <Icon name={icon[state]} size={compact ? 15 : 17} />
      {severity ? (
        <>
          <span className={compact ? "sr-only" : ""}>
            Incidente <span className="slash">/</span>{" "}
          </span>
          {severities[severity]}
        </>
      ) : (
        states[state]
      )}
    </span>
  );
}

function LocalTime({ date, zone }: { date: string | null; zone: string }) {
  if (!date) return null;
  return (
    <time dateTime={date} title={zone}>
      {new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: zone,
      }).format(new Date(date))}
    </time>
  );
}

function English() {
  return (
    <small className="english">
      <Icon name="globe" size={14} />
      texto original em inglês
    </small>
  );
}

function Platforms({ values }: { values: string[] }) {
  if (!values.length) return <p className="muted">Plataformas não informadas</p>;
  return (
    <ul className="platforms" aria-label="Plataformas">
      {values.map((value) => (
        <li key={value}>
          <Icon name={/xbox|ps[45]|console/i.test(value) ? "controller" : "monitor"} size={16} />
          {Object.hasOwn(platforms, value) ? platforms[value] : value}
        </li>
      ))}
    </ul>
  );
}

function Message({ update, time }: { update: StatusUpdate; time?: string | null }) {
  if (!update.message) return <p className="message">Texto indisponível em português e inglês.</p>;
  const { text, locale } = update.message;
  const english = locale === "en_US";
  const index = time ? text.lastIndexOf(time) : -1;
  return (
    <>
      <p lang={english ? "en" : undefined} className="message">
        {time && index !== -1 ? (
          <>
            {text.slice(0, index)}
            <strong>{time}</strong>
            {text.slice(index + time.length)}
          </>
        ) : (
          text
        )}
      </p>
      {english && <English />}
    </>
  );
}

function ItemTitle({ item, heading: Heading = "h3" }: { item: StatusItem; heading?: "h3" | "h4" }) {
  const english = item.title?.locale === "en_US";
  return (
    <div className="item-title">
      <Heading lang={english ? "en" : undefined}>{item.title?.text ?? "Título não informado"}</Heading>
      {english && <English />}
    </div>
  );
}

function Forecast({ item }: { item: StatusItem }) {
  const last = latestUpdate(item.updates);
  let text = "Sem previsão confirmada · nenhum horário de volta identificado no último comunicado";
  if (!item.updates.length) text = "Nenhuma atualização disponível para consulta";
  else if (!last) text = "Não foi possível identificar a atualização mais recente";
  else if (!last.message) return null;
  else if (!updateDate(last)) text = "Data do comunicado indisponível";
  return (
    <p className="forecast">
      <Icon name="clock" size={16} />
      {text}
    </p>
  );
}

export function Summary({ region, zone }: { region: PanelRegion; zone: string }) {
  const item = region.active[0];
  if (!item) return <Empty region={region} />;
  const last = latestUpdate(item.updates);
  return (
    <div className="summary-text">
      {region.state === "dados_parciais" && (
        <p className="bulletin-meta">
          <span>{itemLabel(item)}</span>
        </p>
      )}
      <div className="summary-heading">
        <ItemTitle item={item} />
        {last && <LocalTime date={updateDate(last)} zone={zone} />}
      </div>
      {last && <Message update={last} time={region.stale ? null : item.returnTime} />}
      {!region.stale && !item.returnTime && <Forecast item={item} />}
      <Platforms values={item.platforms} />
    </div>
  );
}

export function DataNotice({ region, zone }: { region: PanelRegion; zone: string }) {
  if (region.stale)
    return (
      <p className="data-notice">
        Falha ao atualizar. Mostrando dados anteriores
        {region.fetchedAt && (
          <>
            {" "}
            de <LocalTime date={region.fetchedAt} zone={zone} />
          </>
        )}
        .
      </p>
    );
  if (region.state === "dados_parciais")
    return <p className="data-notice">Parte dos dados da região não pôde ser lida.</p>;
  return null;
}

function Empty({ region }: { region: PanelRegion }) {
  if (region.stale || region.state === "dados_parciais")
    return <p>Não foi possível confirmar os comunicados em aberto.</p>;
  return region.state === "operando" ? (
    <p>Nenhum incidente ou manutenção em aberto nesta região.</p>
  ) : (
    <p>Não foi possível consultar a Riot para esta região. Tente atualizar o painel em instantes.</p>
  );
}

function itemLabel(item: StatusItem) {
  if (item.kind === "incident" && !item.severity) return "Incidente / Gravidade desconhecida";
  if (item.severity) return `Incidente / ${severities[item.severity]}`;
  switch (item.maintenanceStatus) {
    case "in_progress":
      return "Em manutenção";
    case "scheduled":
      return "Manutenção agendada";
    case "complete":
      return "Manutenção concluída";
    default:
      return "Manutenção / Status desconhecido";
  }
}

function Bulletin({
  item,
  history,
  stale,
  zone,
  heading,
}: {
  item: StatusItem;
  history: boolean;
  stale?: boolean;
  zone: string;
  heading: "h3" | "h4";
}) {
  const current = !history && !stale;
  return (
    <article
      className="bulletin"
      data-tone={item.severity ?? (item.kind === "incident" ? "incidente" : "em_manutencao")}
    >
      <div className="bulletin-meta">
        <span>{itemLabel(item)}</span>
        {item.createdAt && (
          <span>
            Aberto em <LocalTime date={item.createdAt} zone={zone} />
          </span>
        )}
      </div>
      <ItemTitle item={item} heading={heading} />
      <Platforms values={item.platforms} />
      <ol className="timeline" aria-label="Atualizações">
        {item.updates.map((update, i) => (
          <li key={update.id + "-" + i}>
            <div className="update-date">
              <LocalTime date={updateDate(update)} zone={zone} />
              {update.author && <span>{update.author}</span>}
            </div>
            <Message
              update={update}
              time={current && i === item.updates.length - 1 ? item.returnTime : null}
            />
          </li>
        ))}
      </ol>
      {!current && !item.updates.length && <p>Nenhuma atualização disponível para consulta.</p>}
      {current && !item.returnTime && <Forecast item={item} />}
      {history && item.maintenanceStatus !== "complete" && item.archiveAt && (
        <p>
          Arquivado em <LocalTime date={item.archiveAt} zone={zone} />
        </p>
      )}
    </article>
  );
}

export function Bulletins({
  region,
  zone,
  detail,
}: {
  region: PanelRegion;
  zone: string;
  detail?: boolean;
}) {
  const Heading = detail ? "h2" : "h3";
  const heading = detail ? "h3" : "h4";
  return (
    <div className="bulletins">
      <Heading>
        {region.stale ? "Comunicados anteriores" : "Comunicados ativos"}{" "}
        <span>/ {region.active.length}</span>
      </Heading>
      {!region.active.length && <Empty region={region} />}
      {region.active.map((item) => (
        <Bulletin
          key={item.kind + item.id}
          item={item}
          history={false}
          zone={zone}
          heading={heading}
          stale={region.stale}
        />
      ))}
      <Heading>
        Histórico recente <span>/ {region.history.length}</span>
      </Heading>
      {!region.history.length && (
        <p>
          {region.stale || !region.fetchedAt
            ? "Histórico indisponível."
            : "Nenhum comunicado arquivado pela Riot."}
        </p>
      )}
      {region.history.map((item) => (
        <Bulletin key={item.kind + item.id} item={item} history zone={zone} heading={heading} />
      ))}
      <p className="zone">Fuso horário · {zone.replaceAll("_", " ")}</p>
    </div>
  );
}
