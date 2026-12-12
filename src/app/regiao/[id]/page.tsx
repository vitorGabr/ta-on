import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Dashboard } from "@/components/dashboard";
import { getDashboard } from "@/lib/status";
import { isRegion, regions, regionIds } from "@/lib/regions";

export function generateStaticParams() {
  return regionIds.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/regiao/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!isRegion(id)) notFound();
  const title = `${regions[id]} — Status de VALORANT`;
  const description = `Consulte os servidores de VALORANT na região ${regions[id]}, os comunicados da Riot e o histórico recente.`;
  const url = `/regiao/${id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: "Tá On?",
      title,
      description,
      url,
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "Tá On? — Status dos servidores de VALORANT",
        },
      ],
    },
  };
}

export default async function RegionPage({ params }: PageProps<"/regiao/[id]">) {
  const { id } = await params;
  if (!isRegion(id)) notFound();
  await connection();
  const data = await getDashboard();
  return <Dashboard key={id} selected={id} {...data} />;
}
