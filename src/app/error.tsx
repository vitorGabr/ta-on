"use client";

import { Header } from "@/components/branding";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <Header />
      <main id="conteudo" className="shell notice">
        <span className="eyebrow">
          <span className="stripes" />
          Falha na consulta
        </span>
        <h1>Sinal interrompido</h1>
        <p>Não foi possível carregar o painel.</p>
        <button type="button" className="action" onClick={retry}>
          Tentar de novo
        </button>
      </main>
    </>
  );
}
