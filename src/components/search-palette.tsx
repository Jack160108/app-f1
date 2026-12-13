"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

import type { MessageKey } from "@/lib/i18n";
import type { SearchResult, SearchResultType } from "@/lib/search";

import { useI18n } from "./i18n-provider";

const DEBOUNCE_MS = 200;

const TYPE_LABEL: Record<SearchResultType, MessageKey> = {
  driver: "search.typeDriver",
  constructor: "search.typeConstructor",
  race: "search.typeRace",
  season: "search.typeSeason",
};

type SearchStatus = "idle" | "loading" | "success" | "error";

interface SearchApiResponse {
  query: string;
  season: number | null;
  results: SearchResult[];
}

export function SearchPalette() {
  const router = useRouter();
  const { t } = useI18n();
  const listId = useId();
  const titleId = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [activeIndex, setActiveIndex] = useState(-1);

  function handleQueryChange(value: string) {
    setQuery(value);
    setActiveIndex(-1);
    if (value.trim() === "") {
      setResults([]);
      setStatus("idle");
    } else {
      setStatus("loading");
    }
  }

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) {
      const target = previousFocusRef.current ?? triggerRef.current;
      target?.focus();
    }
    previousFocusRef.current = null;
  }, []);

  const openPalette = useCallback(() => {
    const active = document.activeElement;
    previousFocusRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null;
    setQuery("");
    setResults([]);
    setStatus("idle");
    setActiveIndex(-1);
    setOpen(true);
  }, []);

  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) {
          close(false);
        } else {
          openPalette();
        }
        return;
      }
      if (event.key === "Escape" && open) {
        event.preventDefault();
        close();
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [open, close, openPalette]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const trimmed = query.trim();
    if (trimmed === "") {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(
            `/api/search?q=${encodeURIComponent(trimmed)}`,
            { signal: controller.signal },
          );
          if (!response.ok) {
            throw new Error(`Search failed with status ${response.status}`);
          }
          const data = (await response.json()) as SearchApiResponse;
          if (controller.signal.aborted) {
            return;
          }
          setResults(data.results);
          setStatus("success");
          setActiveIndex(data.results.length > 0 ? 0 : -1);
        } catch {
          if (controller.signal.aborted) {
            return;
          }
          setResults([]);
          setStatus("error");
          setActiveIndex(-1);
        }
      })();
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [open, query]);

  useEffect(() => {
    if (!open || activeIndex < 0) {
      return;
    }
    document
      .getElementById(`${listId}-option-${activeIndex}`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, listId, open]);

  const choose = useCallback(
    (result: SearchResult) => {
      previousFocusRef.current = null;
      setOpen(false);
      router.push(result.href);
    },
    [router],
  );

  function moveActive(delta: number) {
    if (results.length === 0) {
      return;
    }
    setActiveIndex((current) => {
      const start = current < 0 ? (delta > 0 ? -1 : 0) : current;
      return (start + delta + results.length) % results.length;
    });
  }

  function trapFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") {
      return;
    }
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable || focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(results.length > 0 ? 0 : -1);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(results.length > 0 ? results.length - 1 : -1);
      return;
    }
    if (event.key === "Enter") {
      const result = results[activeIndex];
      if (result !== undefined) {
        event.preventDefault();
        choose(result);
      }
      return;
    }
    trapFocus(event);
  }

  const hasResults = status === "success" && results.length > 0;
  const announcement =
    results.length === 1
      ? t("search.resultsOne", { count: 1 })
      : results.length > 1
        ? t("search.resultsMany", { count: results.length })
        : "";

  let emptyMessage: string | null = null;
  if (status === "loading") {
    emptyMessage = t("search.loading");
  } else if (status === "error") {
    emptyMessage = t("search.error");
  } else if (status === "success") {
    emptyMessage = t("search.noResults", { query: query.trim() });
  } else {
    emptyMessage = t("search.idle");
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openPalette}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Meta+K Control+K"
        aria-label={`${t("search.trigger")} ⌘K — ${t("search.triggerAria")}`}
        className="border-line bg-surface text-muted hover:border-line-strong hover:text-ink focus-visible:outline-accent inline-flex items-center gap-2 rounded-lg border px-2 py-1.5 text-sm font-medium shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-2.5"
      >
        <SearchIcon className="size-4 shrink-0" />
        <span className="hidden lg:inline">{t("search.trigger")}</span>
        <kbd
          aria-hidden="true"
          className="border-line bg-surface-muted text-subtle hidden rounded border px-1.5 py-0.5 font-sans text-[10px] font-semibold lg:inline-block"
        >
          ⌘K
        </kbd>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[8vh] pb-4 sm:pt-[12vh]">
          <div
            aria-hidden="true"
            onClick={() => close()}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={handleDialogKeyDown}
            className="bg-surface border-line relative w-full max-w-xl overflow-hidden rounded-2xl border shadow-2xl"
          >
            <h2 id={titleId} className="sr-only">
              {t("search.dialogLabel")}
            </h2>
            <div className="border-line flex items-center gap-3 border-b px-4 py-3">
              <SearchIcon className="text-subtle size-5 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                aria-label={t("search.dialogLabel")}
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls={hasResults ? listId : undefined}
                aria-activedescendant={
                  hasResults ? `${listId}-option-${activeIndex}` : undefined
                }
                placeholder={t("search.placeholder")}
                autoComplete="off"
                spellCheck={false}
                className="text-ink placeholder:text-subtle min-w-0 flex-1 bg-transparent text-base outline-none"
              />
              <kbd className="border-line bg-surface-muted text-subtle hidden rounded border px-1.5 py-0.5 font-sans text-[10px] font-semibold sm:inline-block">
                {t("search.hint")}
              </kbd>
              <button
                type="button"
                onClick={() => close()}
                aria-label={t("search.close")}
                className="text-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-accent inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <CloseIcon className="size-4" />
              </button>
            </div>

            {hasResults ? (
              <>
                <p role="status" aria-live="polite" className="sr-only">
                  {announcement}
                </p>
                <ul
                  id={listId}
                  role="listbox"
                  aria-label={t("search.dialogLabel")}
                  className="max-h-80 overflow-y-auto py-2"
                >
                  {results.map((result, index) => (
                    <li
                      key={`${result.type}:${result.id}:${result.href}`}
                      id={`${listId}-option-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      tabIndex={-1}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => choose(result)}
                      className={`mx-2 flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                        index === activeIndex
                          ? "bg-surface-muted text-ink"
                          : "text-muted hover:bg-surface-muted hover:text-ink"
                      }`}
                    >
                      <span className="border-line bg-surface text-subtle shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase">
                        {t(TYPE_LABEL[result.type])}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-ink block truncate text-sm font-semibold">
                          {result.label}
                        </span>
                        {result.detail !== undefined ? (
                          <span className="text-subtle block truncate text-xs">
                            {result.detail}
                          </span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p
                role="status"
                aria-live="polite"
                className="text-muted px-6 py-10 text-center text-sm"
              >
                {emptyMessage}
              </p>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
