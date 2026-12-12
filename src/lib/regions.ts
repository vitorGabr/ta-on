export const regions = {
  br: "Brasil",
  latam: "América Latina",
  na: "América do Norte",
  eu: "Europa",
  ap: "Ásia-Pacífico",
  kr: "Coreia do Sul",
} as const;

export type RegionId = keyof typeof regions;
export const regionIds = Object.keys(regions) as RegionId[];
export function isRegion(id: string): id is RegionId {
  return Object.hasOwn(regions, id);
}

export const states = {
  operando: "Operando",
  em_manutencao: "Em manutenção",
  manutencao_agendada: "Manutenção agendada",
  manutencao: "Manutenção",
  incidente: "Incidente",
  dados_parciais: "Dados parciais",
  sem_dados: "Sem dados",
};
export const severities = {
  info: "Info",
  warning: "Aviso",
  critical: "Crítico",
};
export type State = keyof typeof states;
export type Severity = keyof typeof severities;
