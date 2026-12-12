import { regionIds, regions, severities, states, type RegionId } from "./regions";
import type { RegionStatus, StatusItem } from "./status";

export type PanelRegion = RegionStatus & { stale?: boolean };

export type Panel = {
  data: PanelRegion[];
  offline: boolean;
  announcement: string;
  feedback: string;
};

function validDate(value: string | null) {
  return value === null || (typeof value === "string" && Number.isFinite(Date.parse(value)));
}

function validItem(item: StatusItem) {
  return (
    item &&
    (item.kind === "incident" || item.kind === "maintenance") &&
    typeof item.id === "string" &&
    (item.severity === null || Object.hasOwn(severities, item.severity)) &&
    (item.returnTime === null || typeof item.returnTime === "string") &&
    (item.title === null || typeof item.title?.text === "string") &&
    validDate(item.createdAt) &&
    validDate(item.archiveAt) &&
    Array.isArray(item.platforms) &&
    item.platforms.every((name) => typeof name === "string") &&
    Array.isArray(item.updates) &&
    item.updates.every(
      (update) =>
        update &&
        typeof update.id === "string" &&
        validDate(update.createdAt) &&
        validDate(update.updatedAt) &&
        (update.author === null || typeof update.author === "string") &&
        (update.message === null || typeof update.message?.text === "string"),
    )
  );
}

export function readPanel(value: unknown): RegionStatus[] {
  if (!Array.isArray(value) || value.length !== regionIds.length)
    throw new Error("Lista de regiões inválida");
  return regionIds.map((id, i) => {
    const region: RegionStatus = value[i];
    if (
      region?.id !== id ||
      region.name !== regions[id] ||
      !Object.hasOwn(states, region.state) ||
      (region.severity !== null && !Object.hasOwn(severities, region.severity)) ||
      !Array.isArray(region.active) ||
      !region.active.every(validItem) ||
      !Array.isArray(region.history) ||
      !region.history.every(validItem) ||
      !validDate(region.fetchedAt) ||
      (region.fetchedAt === null) !== (region.state === "sem_dados" || region.state === "dados_parciais")
    )
      throw new Error("Resposta inválida do painel");
    return region;
  });
}

function mergeRegion(before: PanelRegion, next?: RegionStatus): PanelRegion {
  if (!next || next.state === "sem_dados") {
    return before.state === "sem_dados" ? before : { ...before, stale: true };
  }
  // Different server instances can have different snapshots within the TTL.
  if (next.fetchedAt && before.fetchedAt && next.fetchedAt <= before.fetchedAt) return before;
  return next;
}

function describe(region: PanelRegion) {
  if (region.stale) return `${region.name}, falha ao atualizar. Exibindo dados anteriores`;
  const severity = region.severity && severities[region.severity];
  return [region.name, states[region.state], severity].filter(Boolean).join(", ");
}

export function refreshPanel(
  previous: Panel,
  result: RegionStatus[] | null,
  manual: boolean,
  selected: RegionId,
): Panel {
  const changes: string[] = [];
  const data = previous.data.map((before, i) => {
    const region = mergeRegion(before, result?.[i]);
    const description = describe(region);
    if (description !== describe(before)) changes.push(description);
    return region;
  });

  const index = regionIds.indexOf(selected);
  const focus = data[index];
  let feedback = "";
  if (manual) {
    if (!result || focus.stale || focus.state === "sem_dados") feedback = "Falha ao atualizar";
    else if (focus.state === "dados_parciais") feedback = "Dados parciais";
    else if (focus.fetchedAt === previous.data[index].fetchedAt) feedback = "Consulta em cache";
    else feedback = "Consulta renovada";
  }
  let announcement = changes.join(". ") || feedback;
  const allUnavailable = data.every((region) => region.stale || region.state === "sem_dados");
  if ((!result && !previous.offline) || (changes.length && allUnavailable)) {
    announcement = "Falha ao atualizar o painel.";
  }
  return { data, offline: !result, announcement, feedback };
}
