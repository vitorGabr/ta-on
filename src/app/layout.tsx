import type { Metadata, Viewport } from "next";
import { Anton, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Footer } from "@/components/branding";
import "./globals.css";

const display = Anton({ weight: "400", variable: "--display", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--mono", subsets: ["latin"] });
const body = Space_Grotesk({ variable: "--body", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : undefined) ?? `http://localhost:${process.env.PORT ?? 3000}`),
  applicationName: "Tá On?",
  title: { default: "Tá On? — Status dos servidores de VALORANT", template: "%s | Tá On?" },
  description:
    "Veja se os servidores de VALORANT estão funcionando. Acompanhe incidentes, manutenções e comunicados da Riot no Brasil e nas outras cinco regiões.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "pt_BR", siteName: "Tá On?", url: "/" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#191a19" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${mono.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        {children}
        <Footer />
      </body>
    </html>
  );
}
