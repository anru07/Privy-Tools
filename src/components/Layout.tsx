import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  CATEGORIES,
  getCategory,
  getToolById,
  getToolsByCategory,
} from "../data/tools";
import { en } from "../i18n/en";
import { appUrl } from "../lib/paths";
import "../styles/tokens.css";
import "../styles/app.css";
import { Icon } from "./Icons";
import { RelatedTools } from "./RelatedTools";
import { ToolMetaBar } from "./ToolCard";

export type LayoutCurrent =
  | "home"
  | "tools"
  | "libraries"
  | "word-counter"
  | "json-formatter"
  | "text-cleanup"
  | "text-compare"
  | "csv-converter"
  | "image-resizer"
  | "image-converter"
  | "metadata-remover"
  | "pdf-merger"
  | "pdf-splitter"
  | "image-to-pdf"
  | "image-compressor"
  | "image-cropper"
  | "pdf-page-remover"
  | "pdf-rotator"
  | "pdf-page-reorder"
  | "pdf-to-image"
  | "pdf-text-extractor"
  | "pdf-page-numbers"
  | "qr-code-generator"
  | "pdf-compressor"
  | "photo-signature-resizer"
  | "image-to-text"
  | "pdf-to-word"
  | "word-to-pdf"
  | "excel-to-pdf";

interface LayoutProps {
  current: LayoutCurrent;
  toolId?: string;
  children: ReactNode;
}

function getInitialDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function Layout({ current, toolId, children }: LayoutProps) {
  const [dark, setDark] = useState<boolean>(getInitialDark);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
  }, [dark]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    }
    function onClickOutside(e: MouseEvent) {
      if (
        megaOpen &&
        menuWrapRef.current &&
        !menuWrapRef.current.contains(e.target as Node)
      ) {
        setMegaOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [megaOpen]);

  const activeTool = toolId ? getToolById(toolId) : undefined;
  const toolCategory = activeTool ? getCategory(activeTool.category) : undefined;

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

        <div className="header-actions desktop-nav" ref={menuWrapRef}>
          <nav className="nav-links" aria-label={en.nav.ariaLabel}>
            <div className="mega-trigger-wrap">
              <button
                type="button"
                className="nav-link mega-trigger"
                aria-expanded={megaOpen}
                aria-controls="categories-mega-menu"
                onClick={() => setMegaOpen((prev) => !prev)}
              >
                <span>Categories</span>
                <Icon name="chevronDown" size={16} />
              </button>
              {megaOpen && (
                <div
                  id="categories-mega-menu"
                  className="mega-menu"
                  role="region"
                  aria-label="Tool categories"
                >
                  <div className="mega-grid">
                    {CATEGORIES.map((cat) => {
                      const count = getToolsByCategory(cat.id).length;
                      return (
                        <a
                          key={cat.id}
                          className="mega-item"
                          href={appUrl(cat.href)}
                        >
                          <span className="mega-icon">
                            <Icon name={cat.icon} size={18} />
                          </span>
                          <span>
                            <strong>
                              {cat.name}{" "}
                              <span className="mega-count">({count})</span>
                            </strong>
                            <small>{cat.description}</small>
                          </span>
                        </a>
                      );
                    })}
                  </div>
                  <div className="mega-footer">
                    <a href={appUrl("/tools/")}>
                      View all tools <Icon name="arrowRight" size={15} />
                    </a>
                    <a href={appUrl("/libraries/")}>
                      Open-source libraries <Icon name="arrowRight" size={15} />
                    </a>
                  </div>
                </div>
              )}
            </div>
            <a
              className="nav-link"
              href={appUrl("/tools/")}
              aria-current={current === "tools" ? "page" : undefined}
            >
              All tools
            </a>
            <a
              className="nav-link"
              href={appUrl("/libraries/")}
              aria-current={current === "libraries" ? "page" : undefined}
            >
              Libraries
            </a>
          </nav>
          <button
            type="button"
            onClick={() => setDark((prev) => !prev)}
          >
            {dark ? en.theme.toLight : en.theme.toDark}
          </button>
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <Icon name={mobileOpen ? "close" : "menu"} size={20} />
          <span>{mobileOpen ? "Close" : "Menu"}</span>
        </button>

        {mobileOpen && (
          <nav
            id="mobile-nav-drawer"
            className="mobile-drawer"
            aria-label="Mobile navigation"
          >
            <div className="mobile-drawer-links">
              <a href={appUrl("/")}>Home</a>
              <a href={appUrl("/tools/")}>All tools</a>
              <a href={appUrl("/libraries/")}>Libraries</a>
            </div>
            <div className="mobile-drawer-section">
              <span className="category-label">Categories</span>
              <div className="mobile-cat-grid">
                {CATEGORIES.map((cat) => (
                  <a
                    key={cat.id}
                    className="mobile-cat-link"
                    href={appUrl(cat.href)}
                  >
                    <Icon name={cat.icon} size={16} />
                    <span>{cat.name}</span>
                  </a>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDark((prev) => !prev)}
            >
              {dark ? en.theme.toLight : en.theme.toDark}
            </button>
          </nav>
        )}
      </header>

      <main id="main-content" className="site-main">
        {activeTool && toolCategory && (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <a href={appUrl("/")}>Home</a>
            <span aria-hidden="true">/</span>
            <a href={appUrl(toolCategory.href)}>{toolCategory.name}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{activeTool.name}</span>
          </nav>
        )}
        {children}
        {activeTool && (
          <>
            <ToolMetaBar toolId={activeTool.id} />
            <RelatedTools toolId={activeTool.id} />
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-note">
          <strong>{en.brand}</strong>
          <span>{en.footer.privacyNote}</span>
        </div>
        <div className="footer-links">
          <a href={appUrl("/tools/")}>All tools</a>
          <a href={appUrl("/libraries/")}>Libraries</a>
          <a
            href="https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/PRIVACY.md"
            rel="noopener noreferrer"
          >
            Privacy
          </a>
          <a
            href="https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/CONTRIBUTING.md"
            rel="noopener noreferrer"
          >
            Docs
          </a>
          <a
            href="https://github.com/anru07/Privy-Tools"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <span>{en.footer.license}</span>
        </div>
      </footer>
    </div>
  );
}
