"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics";
import { IS_APP } from "@/lib/app/target";
import { otherLocale, type Locale } from "@/lib/i18n/config";
import { alternatePath } from "@/lib/i18n/routes";
import { setTheme, useIsDark } from "@/lib/useStore";

// ── Theme ─────────────────────────────────────────────────────────────────

export function ThemeToggle({ toDark, toLight }: { toDark: string; toLight: string }) {
  const dark = useIsDark();
  return (
    <button
      type="button"
      className="btn btn-ghost"
      aria-label={dark ? toLight : toDark}
      title={dark ? toLight : toDark}
      onClick={() => setTheme(!document.documentElement.classList.contains("dark"))}
    >
      {/* Both icons are rendered and CSS picks one, so the server HTML is
          already right for either theme. */}
      <Icon name="moon" className="dark:hidden" />
      <Icon name="sun" className="hidden dark:block" />
    </button>
  );
}

// ── Language ──────────────────────────────────────────────────────────────

export function LocaleLink({
  locale,
  label,
  ariaLabel,
}: {
  locale: Locale;
  label: string;
  ariaLabel: string;
}) {
  const pathname = usePathname();
  const target = otherLocale(locale);
  return (
    <a
      href={alternatePath(pathname, target)}
      hrefLang={target}
      lang={target}
      aria-label={ariaLabel}
      className="btn btn-ghost"
      onClick={() => track("language_switch", { to: target })}
    >
      <Icon name="globe" />
      <span className="hidden sm:inline">{label}</span>
    </a>
  );
}

// ── Mobile navigation ─────────────────────────────────────────────────────

export function MobileNav({
  items,
  openLabel,
  closeLabel,
}: {
  items: { href: string; label: string }[];
  openLabel: string;
  closeLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="md:hidden">
      <button
        type="button"
        className="btn btn-ghost"
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name={open ? "close" : "menu"} />
      </button>
      {open ? (
        <nav
          id={id}
          aria-label={openLabel}
          className="absolute inset-x-0 top-full z-40 border-b border-line bg-paper"
        >
          <ul className="shell py-2">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block py-3 text-lg font-medium"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}

// ── Tool search ───────────────────────────────────────────────────────────

export interface SearchLabels {
  button: string;
  title: string;
  placeholder: string;
  empty: string;
  close: string;
  stats: string;
  pdf: string;
}

interface Entry {
  name: string;
  href: string;
  category: string;
  keys: string;
}

/** Case- and diacritic-insensitive form, so "ki kare" finds "Ki-kare" and "sikistir" finds "sıkıştır". */
function fold(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * The footer already links every tool on every page, so the search index is
 * read from those links instead of shipping the list a second time.
 */
function collectEntries(): Entry[] {
  const seen = new Set<string>();
  const out: Entry[] = [];
  document.querySelectorAll<HTMLAnchorElement>("a[data-tool]").forEach((a) => {
    const href = a.getAttribute("href") ?? "";
    const name = (a.textContent ?? "").trim();
    if (!href || !name || seen.has(href)) return;
    seen.add(href);
    out.push({
      name,
      href,
      category: a.dataset.tool ?? "",
      keys: fold(`${name} ${a.dataset.keys ?? ""}`),
    });
  });
  return out;
}

export function ToolSearch({ labels }: { labels: SearchLabels }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const open = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setEntries(collectEntries());
    setQuery("");
    setActive(0);
    dialog.showModal();
    inputRef.current?.focus();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) {
          setEntries(collectEntries());
          setQuery("");
          setActive(0);
          dialog.showModal();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const q = fold(query);
    if (!q) return entries;
    const words = q.split(" ");
    return entries
      .map((entry) => {
        if (!words.every((w) => entry.keys.includes(w))) return null;
        const nameKey = fold(entry.name);
        const score = nameKey.startsWith(q) ? 0 : nameKey.includes(q) ? 1 : 2;
        return { entry, score };
      })
      .filter((r): r is { entry: Entry; score: number } => r !== null)
      .sort((a, b) => a.score - b.score)
      .map((r) => r.entry);
  }, [entries, query]);

  const go = (entry: Entry) => {
    track("tool_search", { search_term: query, destination: entry.href });
    dialogRef.current?.close();
    router.push(entry.href);
  };

  const current = Math.min(active, Math.max(results.length - 1, 0));

  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={open} aria-haspopup="dialog">
        <Icon name="search" />
        <span className="hidden lg:inline">{labels.button}</span>
        <kbd className="hidden rounded border border-line px-1.5 text-xs text-ink-3 lg:inline">
          {/* iPad keyboards have no Ctrl shortcut for this; the handler accepts ⌘ too. */}
          {IS_APP ? "⌘ K" : "Ctrl K"}
        </kbd>
        <span className="sr-only lg:hidden">{labels.button}</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-label={labels.title}
        className="m-0 mx-auto mt-[8vh] w-[min(40rem,calc(100vw-1.5rem))] max-w-none rounded-lg border border-line bg-surface p-0 shadow-xl"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Icon name="search" className="shrink-0 text-ink-3" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[current] ? `${listId}-${current}` : undefined}
            aria-label={labels.title}
            placeholder={labels.placeholder}
            autoComplete="off"
            className="h-14 w-full bg-transparent text-lg outline-none placeholder:text-ink-3"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive(Math.min(current + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive(Math.max(current - 1, 0));
              } else if (e.key === "Enter" && results[current]) {
                e.preventDefault();
                go(results[current]);
              }
            }}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label={labels.close}
            onClick={() => dialogRef.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>

        <ul id={listId} role="listbox" aria-label={labels.title} className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-ink-3">{labels.empty}</li>
          ) : (
            results.map((entry, i) => (
              <li
                key={entry.href}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === current}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2.5 ${
                  i === current ? "bg-cobalt-wash" : ""
                }`}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(entry)}
              >
                <span className="font-medium">{entry.name}</span>
                <span
                  className={`shrink-0 text-xs ${entry.category === "pdf" ? "text-pdf" : "text-cobalt"}`}
                >
                  {entry.category === "pdf" ? labels.pdf : labels.stats}
                </span>
              </li>
            ))
          )}
        </ul>
      </dialog>
    </>
  );
}
