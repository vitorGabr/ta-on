import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" aria-label="Tá On? — Página inicial" className="brand">
      <svg aria-hidden="true" viewBox="0 0 40 34" width="38" height="34" fill="currentColor">
        <path d="M0 33 3.5 21H11L7.5 33ZM11 33 17.4 11H25L18.6 33ZM22 33 31.3 1H39L29.7 33Z" />
      </svg>
      <span>Tá On?</span>
    </Link>
  );
}

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="masthead">
      <div className="shell flex items-center justify-between">
        <Brand />
        {children}
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <div className="hero">
      <div className="shell">
        <div
          className="landscape"
          role="img"
          aria-label="Torres de transmissão no alto da serra, diante de um sol vermelho e da cidade."
        />
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="stripes" />
            Valorant
          </p>
          <h1>
            Status dos <span>servidores</span>
          </h1>
        </div>
        <span aria-hidden="true" className="coordinates">
          23°33′ S &nbsp; 46°38′ O
        </span>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="shell footer">
      <div className="flex items-center gap-2">
        <span className="stripes" />
        Dados: status público da Riot Games
      </div>
      <p>
        Tá On? não é endossado pela Riot Games e não reflete as opiniões da Riot Games nem de ninguém
        oficialmente envolvido na produção ou gestão das propriedades da Riot Games. Riot Games, VALORANT
        e todas as propriedades associadas são marcas comerciais ou marcas registradas da Riot Games,
        Inc.
      </p>
    </footer>
  );
}
