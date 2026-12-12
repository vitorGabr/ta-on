import { Header } from "@/components/branding";

export default function Loading() {
  return (
    <>
      <Header />
      <main id="conteudo" className="shell notice">
        <div className="eyebrow">
          <span className="stripes" /> Tá On?
        </div>
        <div role="status">
          <h1>Consultando a Riot…</h1>
        </div>
      </main>
    </>
  );
}
