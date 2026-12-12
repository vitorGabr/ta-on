// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Loading from "@/app/loading";
import { regionIds } from "@/lib/regions";
import { parseRegion, type RegionStatus } from "@/lib/status";
import { Dashboard } from "./dashboard";

const now = new Date("2026-12-12T18:00:00Z");
const valid = { incidents: [], maintenances: [] };
const initial = regionIds.map((id) => parseRegion(id, valid, now));
const renewed = (region: RegionStatus) => ({
  ...region,
  fetchedAt: new Date(+now + 120_000).toISOString(),
});
const notice = (text: string) => ({
  created_at: "2026-12-12T16:00:00Z",
  publish: true,
  author: "Riot Games",
  translations: [{ locale: "pt_BR", content: text }],
});

function incident(...updates: unknown[]) {
  return parseRegion(
    "br",
    {
      maintenances: [],
      incidents: [
        {
          incident_severity: "warning",
          titles: [{ locale: "pt_BR", content: "Falha no login" }],
          updates,
        },
      ],
    },
    now,
  );
}

function renderPanel(br: RegionStatus = initial[0], detail = false) {
  return render(
    <Dashboard
      initial={[br, ...initial.slice(1)]}
      servedAt={+now}
      selected={detail ? "br" : undefined}
    />,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function poll() {
  await act(() => vi.advanceTimersByTimeAsync(60_000));
}

it("preserva o landmark principal durante o carregamento", () => {
  render(<Loading />);
  const status = within(screen.getByRole("main")).getByRole("status");
  expect(within(status).getByRole("heading", { level: 1 }).textContent).toContain("Consultando");
});

it("liga o botão ao painel, usa títulos navegáveis e oculta as artes decorativas", () => {
  const { container } = renderPanel(incident(notice("Serviço volta às 18h.")));
  const toggle = screen.getByRole("button", { name: "Atualizações" });
  const target = document.getElementById(toggle.getAttribute("aria-controls")!);
  expect(target?.hidden).toBe(true);
  expect(target?.id).not.toBe("br-updates");
  fireEvent.click(toggle);
  expect(target?.hidden).toBe(false);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(within(target!).getByRole("heading", { level: 4, name: "Falha no login" })).toBeTruthy();
  expect(container.querySelectorAll('.status-art[aria-hidden="true"]')).toHaveLength(6);
  expect(container.querySelector(".status-art[role=img]")).toBeNull();
  expect(container.querySelector(".summary-text strong")?.textContent).toBe("18h");
  expect(target?.querySelector(".message strong")?.textContent).toBe("18h");
  expect(target?.querySelector(".message")?.textContent).toBe("Serviço volta às 18h.");
});

it("usa texto neutro no resumo e na cronologia, inclusive com horário antigo", () => {
  const { container } = renderPanel(
    incident(notice("Serviço volta às 18h."), {
      ...notice("Nova atualização às 19h."),
      created_at: "2026-12-12T17:00:00Z",
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Atualizações" }));
  expect(screen.getAllByText("Sem previsão confirmada · nenhum horário de volta identificado no último comunicado")).toHaveLength(
    2,
  );
  expect(container.querySelector(".message strong")).toBeNull();
  expect(container.textContent).not.toMatch(/não informou previsão|previsão publicada/i);
});

it("mostra a lacuna de tradução sem usar o horário anterior no resumo", () => {
  const { container } = renderPanel(
    incident(notice("Serviço volta às 18h."), { created_at: "2026-12-12T17:00:00Z", translations: [] }),
  );
  expect(container.querySelector(".summary-text")?.textContent).toContain("Texto indisponível");
  expect(container.querySelector(".summary-text")?.textContent).not.toContain("18h");
});

it("apresenta dados parciais e comunica a gravidade desconhecida no detalhe", () => {
  const { container } = renderPanel(
    parseRegion(
      "br",
      {
        incidents: [{ titles: [{ locale: "pt_BR", content: "Login" }] }],
        maintenances: "erro",
      },
      now,
    ),
    true,
  );
  expect(screen.getByRole("heading", { level: 3, name: "Login" })).toBeTruthy();
  expect(container.querySelector(".live")?.textContent).toBe("Dados parciais");
  expect(container.querySelector(".spotlight")?.textContent).toContain("Gravidade desconhecida");
  expect(container.querySelector("header time")).toBeNull();
});

it("não usa outra região para indicar conexão nem data quando o Brasil falha", () => {
  const { container } = renderPanel(parseRegion("br", null, now));
  expect(container.querySelector(".live")?.textContent).toBe("Sem dados");
  expect(container.querySelector("header time")).toBeNull();
});

it("preserva o foco durante a consulta automática, bloqueia novo clique e só anuncia mudanças", async () => {
  let finish!: (response: Response) => void;
  const fetch = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValueOnce(Response.json([renewed(incident()), ...initial.slice(1)]));
  vi.stubGlobal("fetch", fetch);
  const { container } = renderPanel();
  const button = screen.getByRole("button", { name: "Atualizar status" });
  const status = screen.getByRole("status");
  expect(container.querySelector("header [aria-live]")).toBeNull();
  expect(status.textContent).toBe("");
  button.focus();
  await poll();
  expect(document.activeElement).toBe(button);
  expect(button.hasAttribute("disabled")).toBe(false);
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(status.textContent).toBe("");
  fireEvent.click(button);
  expect(fetch).toHaveBeenCalledTimes(1);
  await act(async () => finish(Response.json(initial)));
  expect(status.textContent).toBe("");
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute("aria-disabled")).toBe("false");
  await poll();
  expect(status.textContent).toBe("Brasil, Incidente, Aviso");
});

it("conserva o dado anterior e a data ao falhar, sem destacar horário antigo, até a recuperação", async () => {
  const failure = [parseRegion("br", null, now), ...initial.slice(1)];
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(failure))
      .mockResolvedValueOnce(Response.json(failure))
      .mockResolvedValueOnce(Response.json(initial.map(renewed))),
  );
  const { container } = renderPanel(incident(notice("Serviço volta às 18h.")));
  const status = screen.getByRole("status");
  await poll();
  expect(container.querySelector(".live")?.textContent).toBe("Sem atualização");
  expect(container.querySelector("header time")?.getAttribute("datetime")).toBe(now.toISOString());
  expect(container.querySelector("header time")?.textContent).toBe("Consulta há 1 min");
  expect(container.querySelector(".spotlight")?.textContent).toContain("Falha no login");
  expect(container.querySelector(".spotlight")?.textContent).toContain("dados anteriores");
  expect(container.querySelector(".message strong")).toBeNull();
  expect(status.textContent).toContain("Brasil, falha");
  await poll();
  expect(status.textContent).toBe("");
  await poll();
  expect(container.querySelector(".live")?.textContent).toBe("Ao vivo");
  expect(status.textContent).toBe("Brasil, Operando");
});

it("informa o cache no clique manual e não trata uma resposta inválida como sucesso", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(initial))
      .mockResolvedValueOnce(Response.json(initial.map(({ id }) => ({ id })))),
  );
  const { container } = renderPanel();
  const button = screen.getByRole("button", { name: "Atualizar status" });
  await act(async () => {
    fireEvent.click(button);
  });
  expect(screen.getByRole("status").textContent).toBe("Consulta em cache");
  await act(async () => {
    fireEvent.click(button);
  });
  expect(container.querySelector(".live")?.textContent).toBe("Sem conexão");
  expect(screen.getByRole("status").textContent).toContain("Falha ao atualizar");
});

it("impede que uma resposta de outra instância faça a data e o status regredirem", async () => {
  const older = { ...incident(), fetchedAt: new Date(+now - 20_000).toISOString() };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json([older, ...initial.slice(1)])));
  const { container } = renderPanel();
  await poll();
  expect(container.querySelector("header time")?.getAttribute("datetime")).toBe(now.toISOString());
  expect(container.querySelector(".spotlight .badge")?.textContent).toBe("Operando");
  expect(screen.getByRole("status").textContent).toBe("");
});

it("resume falhas simultâneas e mantém o painel utilizável com um item inválido", async () => {
  const failure = regionIds.map((id) => parseRegion(id, null, now));
  const malformed = [{ ...initial[0], active: [null] }, ...initial.slice(1)];
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(failure))
      .mockResolvedValueOnce(Response.json(failure))
      .mockResolvedValueOnce(Response.json(malformed)),
  );
  const { container } = renderPanel(incident());
  const status = screen.getByRole("status");
  await poll();
  expect(status.textContent).toBe("Falha ao atualizar o painel.");
  await poll();
  expect(status.textContent).toBe("");
  await poll();
  expect(container.querySelector(".spotlight")?.textContent).toContain("Falha no login");
  expect(screen.getByRole("main")).toBeTruthy();
});
