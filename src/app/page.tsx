import { connection } from "next/server";
import { Dashboard } from "@/components/dashboard";
import { getDashboard } from "@/lib/status";

export default async function Home() {
  await connection();
  const data = await getDashboard();
  return <Dashboard {...data} />;
}
