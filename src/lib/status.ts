import { latestUpdate, returnTime, updateDate } from "./updates";
import { regionIds, regions, type RegionId, type Severity, type State } from "./regions";

type RecordValue = Record<string, unknown>;
type LocalizedText = { text: string; locale: "pt_BR" | "en_US" };
export type StatusUpdate = {
  id: string;
  createdAt: string | null;
  updatedAt: string | null;
  author: string | null;
  message: LocalizedText | null;
};
export type StatusItem = {
  id: string;
  kind: "incident" | "maintenance";
  severity: Severity | null;
  maintenanceStatus: "scheduled" | "in_progress" | "complete" | null;
  createdAt: string | null;
  updatedAt: string | null;
  archiveAt: string | null;
  title: LocalizedText | null;
  platforms: string[];
  updates: StatusUpdate[];
  returnNoticeId: string | null;
  returnTime: string | null;
};
export type RegionStatus = {
  id: RegionId;
  name: string;
  state: State;
  severity: Severity | null;
  active: StatusItem[];
  history: StatusItem[];
  fetchedAt: string | null;
};

function isRecord(value: unknown): value is RecordValue {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function records(value: unknown): RecordValue[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}
function string(value: unknown) {
  return typeof value === "string" ? value.trim() || null : null;
}
function identifier(value: unknown, fallback: string) {
  return typeof value === "number" ? String(value) : (string(value) ?? fallback);
}
function date(value: unknown) {
  const text = string(value);
  const iso = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
  if (!text || !iso.test(text)) return null;
  const day = new Date(text.slice(0, 10));
  if (!Number.isFinite(day.getTime()) || !day.toISOString().startsWith(text.slice(0, 10))) return null;
  const time = Date.parse(text);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function fold(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

function placeholder(text: string) {
  const value = fold(text).replace(/[.!…]+$/, "");
  return (
    /^(?:indisponibilidade de traducao|(?:a )?traducao(?: desta mensagem)? (?:indisponivel|nao (?:esta )?disponivel|pendente))$/.test(
      value,
    ) ||
    /^(?:(?:mensagem )?(?:aguardando|pendente de|em espera de|nao ha) traducao|(?:mensagem )?nao (?:foi )?traduzid[oa])$/.test(
      value,
    ) ||
    /^(?:translation (?:unavailable|not available|pending)|(?:message )?(?:awaiting translation|not yet translated))$/.test(
      value,
    )
  );
}

function localize(value: unknown): LocalizedText | null {
  const texts = records(value);
  for (const locale of ["pt_BR", "en_US"] as const) {
    for (const entry of texts) {
      const text = string(entry.content);
      if (entry.locale === locale && text && !placeholder(text)) return { text, locale };
    }
  }
  return null;
}

function readUpdates(value: unknown): StatusUpdate[] {
  const updates: StatusUpdate[] = [];
  if (!Array.isArray(value)) return updates;
  for (const [i, entry] of value.entries()) {
    const raw = isRecord(entry) ? entry : {};
    if (raw.publish === false) continue;
    // Keep unreadable publications in the chronology. Never fall back to
    // a previous update just because the latest translation is unavailable.
    const message =
      raw.publish === undefined || raw.publish === true ? localize(raw.translations) : null;
    updates.push({
      id: identifier(raw.id, `update-${i}`),
      createdAt: date(raw.created_at),
      updatedAt: date(raw.updated_at),
      author: string(raw.author),
      message,
    });
  }
  return updates.sort((a, b) => (updateDate(a) ?? "").localeCompare(updateDate(b) ?? ""));
}

function readItem(raw: RecordValue, kind: StatusItem["kind"], index: number): StatusItem {
  const severity = kind === "incident" ? raw.incident_severity : null;
  const status = kind === "maintenance" ? raw.maintenance_status : null;
  const updates = readUpdates(raw.updates);
  return {
    id: identifier(raw.id, `${kind}-${index}`),
    kind,
    severity: severity === "critical" || severity === "warning" || severity === "info" ? severity : null,
    maintenanceStatus:
      status === "scheduled" || status === "in_progress" || status === "complete" ? status : null,
    createdAt: date(raw.created_at),
    updatedAt: date(raw.updated_at),
    archiveAt: date(raw.archive_at),
    title: localize(raw.titles),
    platforms: Array.isArray(raw.platforms)
      ? [...new Set(raw.platforms.map(string).filter((s): s is string => !!s))]
      : [],
    updates,
    returnNoticeId: null,
    returnTime: null,
  };
}

function priority(item: StatusItem) {
  if (item.maintenanceStatus === "in_progress") return 5;
  if (item.severity === "critical") return 4;
  if (item.severity === "warning") return 3;
  if (item.maintenanceStatus === "scheduled") return 2;
  return item.kind === "incident" ? 1 : 0;
}

function unavailable(id: RegionId): RegionStatus {
  return {
    id,
    name: regions[id],
    state: "sem_dados",
    fetchedAt: null,
    severity: null,
    active: [],
    history: [],
  };
}

function readList(value: unknown, kind: StatusItem["kind"]) {
  const statusKey = kind === "incident" ? "incident_severity" : "maintenance_status";
  const keys = ["id", "titles", "updates", "created_at", "archive_at", statusKey];
  const items = records(value)
    .filter((record) => keys.some((key) => key in record))
    .map((record, i) => readItem(record, kind, i));
  return { items, malformed: !Array.isArray(value) || items.length !== value.length };
}

export function parseRegion(id: RegionId, data: unknown, now = new Date()): RegionStatus {
  const region = unavailable(id);
  if (!isRecord(data) || (data.id != null && string(data.id)?.toLowerCase() !== id)) return region;

  const maintenances = readList(data.maintenances, "maintenance");
  const incidents = readList(data.incidents, "incident");
  const items = [...maintenances.items, ...incidents.items];
  for (const item of items) {
    if (
      item.maintenanceStatus === "complete" ||
      (item.archiveAt && Date.parse(item.archiveAt) <= now.getTime())
    ) {
      region.history.push(item);
    } else {
      const last = latestUpdate(item.updates);
      item.returnTime = returnTime(last);
      if (last && item.returnTime) item.returnNoticeId = last.id;
      region.active.push(item);
    }
  }
  const latest = (item: StatusItem) => item.updatedAt ?? item.createdAt ?? "";
  region.active.sort((a, b) => priority(b) - priority(a) || latest(b).localeCompare(latest(a)));
  region.history.sort((a, b) => (b.archiveAt ?? latest(b)).localeCompare(a.archiveAt ?? latest(a)));

  if (maintenances.malformed || incidents.malformed) {
    if (items.length) region.state = "dados_parciais";
    return region;
  }

  region.fetchedAt = now.toISOString();
  const main = region.active[0];
  if (!main) region.state = "operando";
  else if (main.maintenanceStatus === "in_progress") region.state = "em_manutencao";
  else if (main.maintenanceStatus === "scheduled") region.state = "manutencao_agendada";
  else if (main.kind === "incident") {
    region.state = "incidente";
    region.severity = main.severity;
  } else region.state = "manutencao";
  return region;
}

export async function fetchRegion(id: RegionId): Promise<RegionStatus> {
  try {
    const response = await fetch(
      `https://valorant.secure.dyn.riotcdn.net/channels/public/x/status/${id}.json`,
      { cache: "no-store", signal: AbortSignal.timeout(5000) },
    );
    if (response.ok) return parseRegion(id, await response.json());
  } catch {
    // Isolate timeouts, transport failures and malformed JSON to one region.
  }
  return unavailable(id);
}

// Next bundles the pages and the API separately. Share these six public
// entries within one server process, including requests still in flight.
type RegionCache = {
  cache: Map<RegionId, RegionStatus>;
  pending: Map<RegionId, Promise<RegionStatus>>;
};
const server = globalThis as typeof globalThis & { valorantStatus?: RegionCache };

export async function getRegion(id: RegionId) {
  const { cache, pending } = (server.valorantStatus ??= { cache: new Map(), pending: new Map() });
  const cached = cache.get(id);
  if (cached?.fetchedAt) {
    const age = Date.now() - Date.parse(cached.fetchedAt);
    if (age >= 0 && age < 60_000) return cached;
    cache.delete(id);
  }
  const request = pending.get(id);
  if (request) return request;

  const result = fetchRegion(id);
  pending.set(id, result);
  try {
    const region = await result;
    if (region.fetchedAt) cache.set(id, region);
    return region;
  } finally {
    pending.delete(id);
  }
}

export async function getStatus() {
  return Promise.all(regionIds.map(getRegion));
}

export async function getDashboard() {
  return { initial: await getStatus(), servedAt: Date.now() };
}
