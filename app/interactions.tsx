"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LanguageOption } from "./i18n";
import { CloseIcon } from "./icons";
import { LanguageOptions } from "./language-options";

/** The bar floats over the page. It steps aside while the visitor reads on and
    comes back on the way up; with reduced motion it stays where it is. */
export function FloatingHeader({ children }: { children: ReactNode }) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = scrollY;
    const follow = () => {
      if (Math.abs(scrollY - last) < 6) return;
      setAway(scrollY > last && scrollY > 240);
      last = scrollY;
    };
    addEventListener("scroll", follow, { passive: true });
    return () => removeEventListener("scroll", follow);
  }, []);
  return (
    <header className="nav-wrap" data-away={away || undefined}>
      {children}
    </header>
  );
}

export function MobileNavigation({
  active,
  copy,
  links,
  languages,
}: {
  active: string;
  copy: { label: string; open: string; close: string };
  /** [href in this language, label, page path] */
  links: [string, string, string][];
  /** "中文 / EN", shown here on narrow phones. */
  languages: LanguageOption[];
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="mobile-navigation">
      <button
        ref={trigger}
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? copy.close : copy.open}
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <CloseIcon />
        ) : (
          <>
            <span />
            <span />
          </>
        )}
      </button>
      {open && (
        <nav
          id="mobile-menu"
          aria-label={copy.label}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              trigger.current?.focus();
            }
          }}
        >
          {links.map(([href, label, path]) => (
            <a
              key={href}
              href={href}
              aria-current={active === path ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
          <div className="menu-language">
            <LanguageOptions options={languages} />
          </div>
        </nav>
      )}
    </div>
  );
}
