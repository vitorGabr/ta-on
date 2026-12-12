import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { regionIds } from "@/lib/regions";
import { getRegion, type RegionStatus } from "@/lib/status";
import { GET } from "./route";

vi.mock("next/server", () => ({ connection: vi.fn() }));

const valid = { maintenances: [], incidents: [] };

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("valorantStatus", undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("compartilha consultas, conserva a data e só guarda respostas completas por 60 s", async () => {
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new Error("timeout"))
    .mockResolvedValueOnce(new Response("", { status: 503 }))
    .mockResolvedValueOnce(new Response("???"))
    .mockResolvedValueOnce(Response.json({ incidents: [] }))
    .mockResolvedValueOnce(Response.json({ maintenances: [{ maintenance_status: "scheduled" }] }))
    .mockImplementation(async () => Response.json(valid));
  vi.stubGlobal("fetch", fetch);
  for (const state of ["sem_dados", "sem_dados", "sem_dados", "sem_dados", "dados_parciais"]) {
    expect(await getRegion("br")).toMatchObject({ state, fetchedAt: null });
  }

  const [first, shared] = await Promise.all([getRegion("br"), getRegion("br")]);
  expect(first).toEqual(shared);
  expect(first).toMatchObject({ state: "operando", fetchedAt: new Date().toISOString() });
  vi.advanceTimersByTime(59_999);
  expect(await getRegion("br")).toEqual(first);
  expect(fetch).toHaveBeenCalledTimes(6);
  vi.advanceTimersByTime(1);
  expect((await getRegion("br")).fetchedAt).not.toBe(first.fetchedAt);
  expect(fetch).toHaveBeenCalledTimes(7);
  expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ cache: "no-store" }));
});

it("não acumula cache de CDN e repete a consulta só para as regiões que falharam", async () => {
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new Error("falha no Brasil"))
    .mockImplementation(async () => Response.json(valid));
  vi.stubGlobal("fetch", fetch);

  const first = await GET();
  expect(first.headers.get("cache-control")).toBe("no-store");
  const regions: RegionStatus[] = await first.json();
  expect(regions.map((region) => region.id)).toEqual(regionIds);
  expect(regions[0]).toMatchObject({ state: "sem_dados", fetchedAt: null });

  const recovered = await GET();
  expect(recovered.headers.get("cache-control")).toBe("no-store");
  expect((await recovered.json())[0].state).toBe("operando");
  expect(fetch).toHaveBeenCalledTimes(7);
});
