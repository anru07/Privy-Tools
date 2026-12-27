import { type ReactNode, useEffect, useState } from "react";
import { en } from "../i18n/en";
import { appUrl } from "../lib/paths";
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
    | "metadata-remover"
    | "pdf-merger"
    | "pdf-splitter";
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

  const isText =
    current === "word-counter" ||
    current === "text-cleanup" ||
    current === "text-compare";
  const isJson = current === "json-formatter" || current === "csv-converter";
  const isImages =
    current === "image-resizer" ||
    current === "image-converter" ||
    current === "metadata-remover";
  const isPdf = current === "pdf-merger" || current === "pdf-splitter";

  return (
    <div className={dark ? "app-shell dark" : "app-shell light"}>
      <a className="skip-link" href="#main-content">
        {en.skipToContent}
      </a>
      <header className="site-header">
        <a className="brand-link" href={appUrl("/")}>
          <img src={appUrl("/mark.svg")} width="34" height="34" alt="" />
          <span>{en.brand}</span>
        </a>
        <div className="header-actions">
          <nav className="nav-links" aria-label={en.nav.ariaLabel}>
            <a
              className="nav-link"
              href={appUrl("/")}
              aria-current={current === "home" ? "page" : undefined}
            >
              {en.nav.tools}
            </a>
            <a
              className="nav-link"
              href={appUrl("/word-counter/")}
              aria-current={isText ? "page" : undefined}
            >
              {en.nav.text}
            </a>
            <a
              className="nav-link"
              href={appUrl("/json-formatter/")}
              aria-current={isJson ? "page" : undefined}
            >
              {en.nav.json}
            </a>
            <a
              className="nav-link"
              href={appUrl("/image-resizer/")}
              aria-current={isImages ? "page" : undefined}
            >
              {en.nav.images}
            </a>
            <a
              className="nav-link"
              href={appUrl("/pdf-merger/")}
              aria-current={isPdf ? "page" : undefined}
            >
              {en.nav.pdf}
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
