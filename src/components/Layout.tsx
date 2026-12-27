import { type ReactNode, useEffect, useState } from "react";
import { en } from "../i18n/en";
import "../styles/tokens.css";
import "../styles/app.css";

interface LayoutProps {
  current:
    | "home"
    | "word-counter"
    | "json-formatter"
    | "text-cleanup"
    | "text-compare"
    | "csv-converter"
    | "image-resizer"
    | "image-converter"
    | "metadata-remover";
  children: ReactNode;
}

function getInitialDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function Layout({ current, children }: LayoutProps) {
  const [dark, setDark] = useState<boolean>(getInitialDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
  }, [dark]);

  return (
    <div className={dark ? "app-shell dark" : "app-shell light"}>
      <a className="skip-link" href="#main-content">
        {en.skipToContent}
      </a>
      <header className="site-header">
        <a className="brand-link" href="/">
          <img src="/mark.svg" width="34" height="34" alt="" />
          <span>{en.brand}</span>
        </a>
        <div className="header-actions">
          <nav className="nav-links" aria-label={en.nav.ariaLabel}>
            <a
              className="nav-link"
              href="/"
              aria-current={current === "home" ? "page" : undefined}
            >
              {en.nav.tools}
            </a>
            <a
              className="nav-link"
              href="/word-counter/"
              aria-current={current === "word-counter" ? "page" : undefined}
            >
              {en.nav.counter}
            </a>
            <a
              className="nav-link"
              href="/json-formatter/"
              aria-current={current === "json-formatter" ? "page" : undefined}
            >
              {en.nav.json}
            </a>
            <a
              className="nav-link"
              href="/text-cleanup/"
              aria-current={current === "text-cleanup" ? "page" : undefined}
            >
              {en.nav.cleanup}
            </a>
            <a
              className="nav-link"
              href="/text-compare/"
              aria-current={current === "text-compare" ? "page" : undefined}
            >
              {en.nav.compare}
            </a>
            <a
              className="nav-link"
              href="/csv-converter/"
              aria-current={current === "csv-converter" ? "page" : undefined}
            >
              {en.nav.csv}
            </a>
            <a
              className="nav-link"
              href="/image-resizer/"
              aria-current={current === "image-resizer" ? "page" : undefined}
            >
              {en.nav.resize}
            </a>
            <a
              className="nav-link"
              href="/image-converter/"
              aria-current={current === "image-converter" ? "page" : undefined}
            >
              {en.nav.convert}
            </a>
            <a
              className="nav-link"
              href="/metadata-remover/"
              aria-current={current === "metadata-remover" ? "page" : undefined}
            >
              {en.nav.metadata}
            </a>
          </nav>
          <button type="button" onClick={() => setDark((prev) => !prev)}>
            {dark ? en.theme.toLight : en.theme.toDark}
          </button>
        </div>
      </header>
      <main id="main-content" className="site-main">
        {children}
      </main>
      <footer className="site-footer">
        <span>{en.footer.privacyNote}</span>
        <div className="footer-links">
          <span>{en.footer.license}</span>
          <a
            href="https://github.com/anru07/Privy-Tools"
            rel="noopener noreferrer"
          >
            {en.footer.sourceLabel}
          </a>
        </div>
      </footer>
    </div>
  );
}
