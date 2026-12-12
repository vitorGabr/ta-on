import type { StatusUpdate } from "./status";

export function updateDate(update: StatusUpdate) {
  return update.createdAt ?? update.updatedAt;
}

// Without a reliable chronology, do not promote an older message to the summary.
export function latestUpdate(updates: StatusUpdate[]) {
  const last = updates.at(-1);
  if (!last || updates.length === 1) return last;
  if (updates.some((update) => !updateDate(update))) return;
  if (updateDate(last) === updateDate(updates[updates.length - 2])) return;
  return last;
}

// Accept only a complete statement from the public Riot feed. Capture the
// literal time and its zone, never compute a deadline or infer one from prose.
const hour = String.raw`(?:[01]?\d|2[0-3])`;
const zone = String.raw`(?: (?:UTC|GMT|BRT|\(horário de Brasília\)))?`;
const clock = `${hour}:[0-5]\\d${zone}`;
const time = `${hour}(?::[0-5]\\d|h(?:[0-5]\\d)?| horas?)${zone}`;
const statements = [
  `(?:Previsão de (?:retorno|volta)|Retorno previsto)(?: às| para as) (${time})`,
  `(?:O )?serviço volta(?:rá)? às (${time})`,
  `(?:(?:Os )?servidores )?volta(?:m|rão) às (${time})`,
  `(?:(?:O )?serviço )?estará disponível novamente às (${time})`,
  `(?:Manutenção|(?:Os )?servidores ficarão offline) das ${time} às (${time})`,
  `(?:The )?(?:service|servers) (?:should|will) be back online (?:at|by) (${clock})`,
  `Maintenance from ${clock} (?:to|until) (${clock})`,
].map((statement) => new RegExp(`^${statement}\\.?$`, "iu"));

export function returnTime(update?: StatusUpdate) {
  if (!update?.message || !updateDate(update)) return null;
  if (update.author && !/^Riot(?: Games)?$/i.test(update.author)) return null;
  for (const statement of statements) {
    const match = statement.exec(update.message.text);
    if (match) return match[1];
  }
  return null;
}
