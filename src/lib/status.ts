import { cacheLife } from "next/cache";
import { regionIds, regions, type RegionId, type Severity, type State } from "./regions";

type RecordValue = Record<string, unknown>;
type LocalizedText = { text: string; locale: "pt_BR" | "en_US" };
export type StatusUpdate = {
  id: string;
  createdAt: string | null;
  updatedAt: string | null;
  author: string | null;
  message: LocalizedText;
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
};
export type RegionStatus = {
  id: RegionId;
  name: string;
  state: State;
  severity: Severity | null;
  active: StatusItem[];
  history: StatusItem[];
  fetchedAt: string;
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
  const time = Date.parse(string(value) ?? "");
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
  const value = fold(text);
  return (
    /indisponibilidade de traducao|traducao.{0,42}?(indisponivel|nao (esta )?disponivel|pendente)/.test(
      value,
    ) ||
    /(aguardando|pendente de|em espera de|nao ha) traducao|nao (foi )?traduzid[oa]/.test(value) ||
    /translation (unavailable|not available|pending)|awaiting translation|not yet translated/.test(value)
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
  for (const [i, raw] of records(value).entries()) {
    if (raw.publish === false) continue;
    const message = localize(raw.translations);
    if (!message) continue;
    updates.push({
      id: identifier(raw.id, `update-${i}`),
      createdAt: date(raw.created_at),
      updatedAt: date(raw.updated_at),
      author: string(raw.author),
      message,
    });
  }
  const time = (u: StatusUpdate) => u.createdAt ?? u.updatedAt ?? "";
  return updates.sort((a, b) => time(a).localeCompare(time(b)));
}

// Only point to the original dated bulletin. Never infer a return from
// archive_at, a scheduled start, a duration or the publication timestamp.
function returnNotice(updates: StatusUpdate[]) {
  const last = updates.at(-1);
  if (!last || !(last.createdAt || last.updatedAt)) return null;
  const returnTerm =
    /\b(?:volt(?:a|ar|ara|arao)|retorn\w*|restabelec\w*|normaliz\w*|termin(?:o|a|ar|ara)|conclu\w*|fim|encerr\w*|disponiveis novamente|restor\w*|back (?:up|online)|return\w*|end(?:s|ing)?|complet\w*|eta)\b/;
  const clock = /\b(?:[01]?\d|2[0-3])(?:[:h][0-5]\d|h|\s?[ap]m)\b/;
  const explicit = last.message.text
    .split(/[.!?\n]/)
    .map(fold)
    .some((sentence) => {
      if (/sem previsao|nao (ha|temos)|no eta|proxima atualizacao|next update/.test(sentence))
        return false;
      if (/manutencao|maintenance/.test(sentence) && /das .+ as |from .+ (?:to|until) /.test(sentence)) {
        return sentence.split(clock).length >= 3;
      }
      const term = returnTerm.exec(sentence);
      if (!term) return false;
      const phrase = sentence.slice(term.index, term.index + 80);
      return !/\b(?:em|in|within|daqui a) (?:cerca de )?\d+h/.test(phrase) && clock.test(phrase);
    });
  return explicit ? last.id : null;
}

function readItem(raw: RecordValue, kind: StatusItem["kind"], index: number): StatusItem {
  const severity = raw.incident_severity;
  const status = raw.maintenance_status;
  const updates = readUpdates(raw.updates);
  return {
    id: identifier(raw.id, `${kind}-${index}`),
    kind,
    severity:
      kind === "maintenance"
        ? null
        : severity === "critical" || severity === "warning"
          ? severity
          : "info",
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
    returnNoticeId: returnNotice(updates),
  };
}

function priority(item: StatusItem) {
  if (item.maintenanceStatus === "in_progress") return 5;
  if (item.severity === "critical") return 4;
  if (item.severity === "warning") return 3;
  if (item.maintenanceStatus === "scheduled") return 2;
  return item.kind === "incident" ? 1 : 0;
}

function unavailable(id: RegionId, now: Date): RegionStatus {
  return {
    id,
    name: regions[id],
    state: "sem_dados",
    fetchedAt: now.toISOString(),
    severity: null,
    active: [],
    history: [],
  };
}

export function parseRegion(id: RegionId, data: unknown, now = new Date()): RegionStatus {
  const region = unavailable(id, now);
  if (
    !isRecord(data) ||
    (data.id != null && string(data.id)?.toLowerCase() !== id) ||
    (!Array.isArray(data.maintenances) && !Array.isArray(data.incidents))
  )
    return region;

  const items = [
    ...records(data.maintenances).map((item, i) => readItem(item, "maintenance", i)),
    ...records(data.incidents).map((item, i) => readItem(item, "incident", i)),
  ];
  // A malformed list is not evidence that the region is operating.
  const malformed = [data.maintenances, data.incidents].some(
    (list) => list != null && (!Array.isArray(list) || !list.every(isRecord)),
  );
  for (const item of items) {
    if (
      item.maintenanceStatus === "complete" ||
      (item.archiveAt && Date.parse(item.archiveAt) <= now.getTime())
    ) {
      region.history.push(item);
    } else {
      region.active.push(item);
    }
  }
  const latest = (item: StatusItem) => item.updatedAt ?? item.createdAt ?? "";
  region.active.sort((a, b) => priority(b) - priority(a) || latest(b).localeCompare(latest(a)));
  region.history.sort((a, b) => (b.archiveAt ?? latest(b)).localeCompare(a.archiveAt ?? latest(a)));

  const main = region.active[0];
  if (!main) region.state = malformed ? "sem_dados" : "operando";
  else if (main.maintenanceStatus === "in_progress") region.state = "em_manutencao";
  else if (main.maintenanceStatus === "scheduled") region.state = "manutencao_agendada";
  else if (main.kind === "incident") {
    region.state = "incidente";
    region.severity = main.severity;
  }
  return region;
}

export async function fetchRegion(id: RegionId): Promise<RegionStatus> {
  try {
    const response = await fetch(
      `https://valorant.secure.dyn.riotcdn.net/channels/public/x/status/${id}.json`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (response.ok) return parseRegion(id, await response.json());
  } catch {
    // Isolate timeouts, transport failures and malformed JSON to one region.
  }
  return unavailable(id, new Date());
}

export async function getRegion(id: RegionId) {
  "use cache";
  // Keep the timestamp in the same cache entry as the response it measures.
  cacheLife({ stale: 0, revalidate: 59, expire: 60 });
  return fetchRegion(id);
}

export async function getStatus() {
  return Promise.all(regionIds.map(getRegion));
}

export async function getDashboard() {
  return { initial: await getStatus(), servedAt: Date.now() };
}
