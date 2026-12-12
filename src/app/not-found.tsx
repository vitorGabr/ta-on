import Link from "next/link";
import { Header } from "@/components/branding";
import { Icon } from "@/components/icons";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="conteudo" className="shell notice">
        <span className="eyebrow">
          <span className="stripes" />
          Erro 404
        </span>
        <h1>Fora de alcance</h1>
        <p>Não encontramos esta página.</p>
        <Link className="action" href="/">
          <Icon name="back" />
          Voltar ao painel
        </Link>
      </main>
    </>
  );
}
