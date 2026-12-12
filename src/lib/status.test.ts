import { afterEach, describe, expect, it, vi } from "vitest";
import br from "../../fixtures/br.json";
import latam from "../../fixtures/latam.json";
import na from "../../fixtures/na.json";
import eu from "../../fixtures/eu.json";
import ap from "../../fixtures/ap.json";
import kr from "../../fixtures/kr.json";
import { fetchRegion, parseRegion } from "./status";

const now = new Date("2026-12-12T18:00:00Z");
const update = (content: string, day: number) => ({
  created_at: `2026-12-0${day}T17:00:00Z`,
  translations: [{ locale: "pt_BR", content }],
});

describe("boletins da Riot", () => {
  it.each([
    ["br", br],
    ["latam", latam],
    ["na", na],
  ] as const)("%s escolhe o idioma por trecho, sem placeholders", (id, data) => {
    const region = parseRegion(id, data, now);
    expect(region).toMatchObject({ state: "incidente", severity: "warning" });
    const item = region.active[0];
    expect(item.title).toEqual({ text: "Login Issues", locale: "en_US" });
    expect(item.updates[0].message).toMatchObject({
      locale: "pt_BR",
      text: expect.stringContaining("Definir horário"),
    });
    expect(item.returnNoticeId).toBeNull();
    expect(item.platforms).toEqual(["xbox", "ps5", "windows"]);
  });
  it("desempata por gravidade e mantém todas as ocorrências", () => {
    const region = parseRegion("eu", eu, now);
    expect(region.active).toHaveLength(3);
    expect(region.severity).toBe("critical");
    expect(region.active[0].title?.text).toBe("Problemas de conectividade");
  });
  it("distingue as listas vazias de falhas", () => {
    expect(parseRegion("ap", ap).state).toBe("operando");
    expect(parseRegion("kr", kr).state).toBe("operando");
    for (const data of [null, {}, br, { incidents: "erro" }]) {
      expect(parseRegion("kr", data).state).toBe("sem_dados");
    }
  });
  it("aplica as cinco prioridades e separa itens já encerrados", () => {
    const data = {
      maintenances: ["complete", "scheduled", "in_progress"].map((maintenance_status) => ({
        maintenance_status,
      })),
      incidents: [
        { archive_at: "2026-12-10T00:00:00Z" },
        { archive_at: "2026-12-15T00:00:00Z", incident_severity: "info" },
        { incident_severity: "warning" },
        { incident_severity: "critical" },
      ],
    };
    const result = () => parseRegion("br", data, now);
    expect(result().state).toBe("em_manutencao");
    expect(result().history).toHaveLength(2);
    data.maintenances.pop();
    expect(result().severity).toBe("critical");
    data.incidents.pop();
    expect(result().severity).toBe("warning");
    data.incidents.pop();
    expect(result().state).toBe("manutencao_agendada");
    data.maintenances.pop();
    expect(result().severity).toBe("info");
    data.incidents.pop();
    expect(result().state).toBe("operando");
  });
  it("só destaca uma previsão explícita, datada e publicada", () => {
    const updates = [
      { ...update("Volta às 20h", 5), publish: false },
      update("Início às 15h", 3),
      update("Duração de 3 horas", 1),
    ];
    const item = () =>
      parseRegion("br", { maintenances: [], incidents: [{ updates, platforms: [null] }] }, now)
        .active[0];
    expect(item().updates.map((u) => u.message?.text)).toEqual(["Duração de 3 horas", "Início às 15h"]);
    expect(item().returnNoticeId).toBeNull();
    updates.push(update("Previsão de retorno às 19:30", 4));
    expect(item().returnNoticeId).toBe(item().updates.at(-1)?.id);
    updates.push(update("Sem previsão de volta", 6));
    expect(item().returnNoticeId).toBeNull();
  });
});

afterEach(() => vi.unstubAllGlobals());

it("isola timeouts, HTTP e JSON inválido", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"))
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response("???"))
      .mockResolvedValueOnce(Response.json(ap)),
  );
  const result = await Promise.all([
    fetchRegion("br"),
    fetchRegion("na"),
    fetchRegion("eu"),
    fetchRegion("ap"),
  ]);
  expect(result.map((r) => r.state)).toEqual(["sem_dados", "sem_dados", "sem_dados", "operando"]);
});

it("mantém o texto original do boletim quando a tradução é um aviso", () => {
  const item = parseRegion(
    "br",
    {
      incidents: [
        {
          titles: [{ locale: "pt_BR", content: "Problema de conexão" }],
          updates: [
            {
              translations: [
                { locale: "pt_BR", content: "A tradução desta mensagem não está disponível." },
                { locale: "en_US", content: "Service should be back online at 11:00 UTC." },
              ],
            },
          ],
        },
      ],
    },
    now,
  ).active[0];
  expect(item.title?.locale).toBe("pt_BR");
  expect(item.updates[0].message?.locale).toBe("en_US");
  expect(item.returnNoticeId).toBeNull();
});

it.each([
  ["Retorno em 2h", false],
  ["Sem previsão de retorno. Próxima atualização às 18h.", false],
  ["Serviço volta às 18h (horário de Brasília).", true],
  ["Manutenção das 09:00 às 11:00.", true],
  ["Maintenance starts at 10:00 UTC.", false],
  ["Service should be back online by 10:00 UTC.", true],
] as const)("previsão no comunicado “%s”", (text, explicit) => {
  const status = parseRegion(
    "br",
    {
      incidents: [],
      maintenances: [{ maintenance_status: "scheduled", updates: [{ ...update(text, 3), id: 12 }] }],
    },
    now,
  );
  expect(status.active[0].returnNoticeId).toBe(explicit ? "12" : null);
});

const maintenance = (updates: unknown[]) =>
  parseRegion(
    "br",
    {
      maintenances: [{ maintenance_status: "in_progress", updates }],
      incidents: [],
    },
    now,
  ).active[0];

describe("horários no texto original", () => {
  it.each([
    "Começaram a relatar falhas por volta das 14h.",
    "We don't have an ETA yet, but will provide another update by 18:00.",
    "Não sabemos quando voltará; nova atualização às 18h.",
    "Please complete your matches before 14:00 UTC.",
    "Estão disponíveis novamente; a próxima manutenção começa às 14h.",
    "Manutenção no fim de semana, a partir das 10h.",
    "Foram restabelecidos às 15h.",
    "Retorno previsto em aproximadamente 2h",
    "ETA: 2h",
    "Service should be back online by 2h.",
    "Previsão de retorno: 2h",
    "Retorno previsto: 1h30",
    "O retorno deve levar 1h30.",
    "Serviço volta às 18h?",
    "Serviço volta às 18h. Essa previsão foi cancelada.",
    "Previsão de retorno às 24:00.",
    "Previsão de retorno às 11:65.",
    "A manutenção das 09:00 às 11:00 foi adiada.",
  ])("não promove a horário de volta “%s”", (text) => {
    const item = maintenance([update(text, 1)]);
    expect(item.returnTime).toBeNull();
    expect(item.returnNoticeId).toBeNull();
    expect(item.updates[0].message?.text).toBe(text);
  });

  it.each([
    ["Os servidores ficarão offline das 09h às 11h.", "11h"],
    ["Os servidores voltam às 18 horas.", "18 horas"],
    ["Voltam às 18 horas.", "18 horas"],
    ["Estará disponível novamente às 18h.", "18h"],
    ["O serviço estará disponível novamente às 18h.", "18h"],
    ["Serviço volta às 18h (horário de Brasília).", "18h (horário de Brasília)"],
    ["Previsão de retorno às 19:30", "19:30"],
    ["Maintenance from 10:00 UTC until 12:00 UTC.", "12:00 UTC"],
    ["Service should be back online by 10:00 UTC.", "10:00 UTC"],
  ])("copia literalmente o horário explícito em “%s”", (text, time) => {
    const item = maintenance([{ ...update(text, 1), author: "Riot Games", publish: true }]);
    expect(item.returnTime).toBe(time);
    expect(item.updates[0].message?.text).toBe(text);
  });

  it("preserva a atualização mais nova sem tradução, mesmo fora de ordem", () => {
    const item = maintenance([
      {
        ...update("Indisponibilidade de tradução", 2),
        translations: [
          { locale: "pt_BR", content: "Indisponibilidade de tradução" },
          { locale: "en_US", content: "Translation pending." },
          { locale: "es_ES", content: "Sin previsión" },
        ],
      },
      update("Serviço volta às 18h", 1),
    ]);
    expect(item.updates).toHaveLength(2);
    expect(item.updates.at(-1)?.message).toBeNull();
    expect(item.returnNoticeId).toBeNull();
    expect(item.returnTime).toBeNull();
  });

  it("não suprime um incidente real sobre tradução", () => {
    const text = "Estamos investigando textos não traduzidos no cliente.";
    expect(maintenance([update(text, 1)]).updates[0].message?.text).toBe(text);
  });

  it("não destaca um aviso antigo, sem data confiável ou atribuído a terceiros", () => {
    const notice = update("Serviço volta às 18h.", 2);
    for (const updates of [
      [notice, update("Estamos investigando.", 3)],
      [notice, { translations: [] }],
      [null, notice],
      [update("Investigando", 2), notice],
      [{ ...notice, created_at: "1" }],
      [{ ...notice, created_at: "2026-02-30T17:00:00Z" }],
      [{ ...notice, publish: false }],
      [{ ...notice, author: "Jogador" }],
    ]) {
      expect(maintenance(updates).returnTime).toBeNull();
    }
  });

  it("não destaca horários no histórico", () => {
    const region = parseRegion(
      "br",
      {
        maintenances: [
          { maintenance_status: "complete", updates: [update("Serviço volta às 18h.", 2)] },
        ],
        incidents: [],
      },
      now,
    );
    expect(region.history[0]).toMatchObject({ returnNoticeId: null, returnTime: null });
  });
});

describe("dados incompletos", () => {
  it.each([
    { incidents: [] },
    { maintenances: [] },
    { maintenances: null, incidents: [] },
    { maintenances: [], incidents: [null] },
    { maintenances: [{}], incidents: [] },
    { maintenances: [], incidents: [{ erro: "falha" }] },
  ])("não mostra Operando para %j", (data) => {
    expect(parseRegion("br", data, now)).toMatchObject({ state: "sem_dados", fetchedAt: null });
  });

  it.each([undefined, null, "erro", [null]])(
    "sinaliza lista de incidentes inválida (%j)",
    (incidents) => {
      const region = parseRegion(
        "br",
        {
          maintenances: [{ maintenance_status: "scheduled" }],
          incidents,
        },
        now,
      );
      expect(region).toMatchObject({ state: "dados_parciais", fetchedAt: null });
      expect(region.active[0].maintenanceStatus).toBe("scheduled");
    },
  );

  it("mantém os itens legíveis de uma lista parcialmente corrompida", () => {
    const region = parseRegion(
      "br",
      {
        maintenances: [],
        incidents: [null, { incident_severity: "critical" }],
      },
      now,
    );
    expect(region.state).toBe("dados_parciais");
    expect(region.active).toMatchObject([{ severity: "critical" }]);
  });

  it.each([undefined, null, "paused"])("não inventa fase para manutenção com status %j", (status) => {
    const region = parseRegion(
      "br",
      {
        maintenances: [{ id: 1, maintenance_status: status, incident_severity: "critical" }],
        incidents: [],
      },
      now,
    );
    expect(region.state).toBe("manutencao");
    expect(region.active[0]).toMatchObject({ severity: null, maintenanceStatus: null });
  });

  it.each([undefined, null, "other"])(
    "não infere gravidade de %j nem usa maintenance_status em incidente",
    (severity) => {
      const region = parseRegion(
        "br",
        {
          maintenances: [],
          incidents: [{ id: 5, incident_severity: severity, maintenance_status: "complete" }],
        },
        now,
      );
      expect(region).toMatchObject({ state: "incidente", severity: null });
      expect(region.active[0].maintenanceStatus).toBeNull();
      expect(region.history).toHaveLength(0);
    },
  );
});
