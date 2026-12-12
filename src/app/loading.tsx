import { Header } from "@/components/branding";

export default function Loading() {
  return (
    <>
      <Header />
      <main id="conteudo" className="shell notice" role="status">
        <div className="eyebrow">
          <span className="stripes" /> Tá On?
        </div>
        <h1>Consultando a Riot…</h1>
      </main>
    </>
  );
}
