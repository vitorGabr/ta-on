import { severities, states } from "@/lib/regions";
import type { RegionStatus, StatusItem, StatusUpdate } from "@/lib/status";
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

export function Badge({ region, compact = false }: { region: RegionStatus; compact?: boolean }) {
  const { state, severity } = region;
  const icon = {
    operando: "check",
    incidente: "alert",
    sem_dados: "close",
    em_manutencao: "tool",
    manutencao_agendada: "clock",
  } as const;
  return (
    <span className={`badge ${compact ? "compact" : ""}`} data-tone={severity ?? state}>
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

function Message({ update }: { update: StatusUpdate }) {
  const english = update.message.locale === "en_US";
  return (
    <>
      <p lang={english ? "en" : undefined} className="message">
        {update.message.text}
      </p>
      {english && <English />}
    </>
  );
}

function ItemTitle({ item }: { item: StatusItem }) {
  const english = item.title?.locale === "en_US";
  return (
    <div className="item-title">
      <strong lang={english ? "en" : undefined}>{item.title?.text ?? "Título não informado"}</strong>
      {english && <English />}
    </div>
  );
}

function Forecast() {
  return (
    <p className="forecast">
      <Icon name="clock" size={16} />A Riot não informou previsão de volta
    </p>
  );
}

export function Summary({ region, zone }: { region: RegionStatus; zone: string }) {
  const item = region.active[0];
  if (!item) return <Empty region={region} />;
  const last = item.updates.at(-1);
  return (
    <div className="summary-text">
      <div className="summary-heading">
        <ItemTitle item={item} />
        {last && <LocalTime date={last.createdAt ?? last.updatedAt} zone={zone} />}
      </div>
      {item.returnNoticeId && <b className="return-title">Previsão publicada pela Riot</b>}
      {last && <Message update={last} />}
      {item.returnNoticeId === null && <Forecast />}
      <Platforms values={item.platforms} />
    </div>
  );
}

function Empty({ region }: { region: RegionStatus }) {
  return region.state === "operando" ? (
    <p>Nenhum incidente ou manutenção em aberto nesta região.</p>
  ) : (
    <p>Não foi possível consultar a Riot para esta região. Tente atualizar o painel em instantes.</p>
  );
}

function itemLabel(item: StatusItem) {
  if (item.severity) return `Incidente / ${severities[item.severity]}`;
  switch (item.maintenanceStatus) {
    case "in_progress":
      return "Em manutenção";
    case "scheduled":
      return "Manutenção agendada";
    case "complete":
      return "Manutenção concluída";
    default:
      return "Manutenção";
  }
}

function Bulletin({ item, history, zone }: { item: StatusItem; history: boolean; zone: string }) {
  return (
    <article className="bulletin" data-tone={item.severity ?? "em_manutencao"}>
      <div className="bulletin-meta">
        <span>{itemLabel(item)}</span>
        {item.createdAt && (
          <span>
            Aberto em <LocalTime date={item.createdAt} zone={zone} />
          </span>
        )}
      </div>
      <ItemTitle item={item} />
      <Platforms values={item.platforms} />
      <ol className="timeline" aria-label="Atualizações em ordem cronológica">
        {item.updates.map((update) => (
          <li key={update.id}>
            <div className="update-date">
              <LocalTime date={update.createdAt ?? update.updatedAt} zone={zone} />
              {update.author && <span>{update.author}</span>}
            </div>
            {!history && update.id === item.returnNoticeId && <b>Previsão publicada pela Riot</b>}
            <Message update={update} />
          </li>
        ))}
      </ol>
      {!item.updates.length && <p>Nenhuma atualização publicada.</p>}
      {!history && item.returnNoticeId === null && <Forecast />}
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
  region: RegionStatus;
  zone: string;
  detail?: boolean;
}) {
  const Heading = detail ? "h2" : "h3";
  return (
    <div className="bulletins">
      <Heading>
        Comunicados ativos <span>/ {region.active.length}</span>
      </Heading>
      {!region.active.length && <Empty region={region} />}
      {region.active.map((item) => (
        <Bulletin key={item.kind + item.id} item={item} history={false} zone={zone} />
      ))}
      <Heading>
        Histórico recente <span>/ {region.history.length}</span>
      </Heading>
      {!region.history.length && (
        <p>
          {region.state === "sem_dados"
            ? "Histórico indisponível."
            : "Nenhum comunicado arquivado pela Riot."}
        </p>
      )}
      {region.history.map((item) => (
        <Bulletin key={item.kind + item.id} item={item} history zone={zone} />
      ))}
      <p className="zone">Fuso horário · {zone.replaceAll("_", " ")}</p>
    </div>
  );
}
