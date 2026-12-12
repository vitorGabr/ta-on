import { connection } from "next/server";
import { getStatus } from "@/lib/status";

export async function GET() {
  await connection();
  return Response.json(await getStatus(), {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" },
  });
}
