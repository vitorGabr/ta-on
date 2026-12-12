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
        { archive_at: "2026-12-15T00:00:00Z" },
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
      parseRegion("br", { incidents: [null, { updates, platforms: [null] }] }, now).active[0];
    expect(item().updates.map((u) => u.message.text)).toEqual(["Duração de 3 horas", "Início às 15h"]);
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
  expect(item.updates[0].message.locale).toBe("en_US");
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
      maintenances: [{ maintenance_status: "scheduled", updates: [{ ...update(text, 3), id: 12 }] }],
    },
    now,
  );
  expect(status.active[0].returnNoticeId).toBe(explicit ? "12" : null);
});
