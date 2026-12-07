import { describe, expect, it } from "vitest";

import {
  DEFAULT_LOCALE,
  LOCALES,
  createTranslator,
  getMessages,
  isLocale,
  translate,
  type MessageKey,
} from "@/lib/i18n";
import { parseLocale } from "@/lib/locale";

const baseKeys = Object.keys(getMessages("it")).sort();

describe("dictionaries", () => {
  it("exposes Italian and English with Italian as default", () => {
    expect(LOCALES).toEqual(["it", "en"]);
    expect(DEFAULT_LOCALE).toBe("it");
  });

  it("keeps the same keys in every locale", () => {
    for (const locale of LOCALES) {
      expect(Object.keys(getMessages(locale)).sort()).toEqual(baseKeys);
    }
  });

  it("has no empty messages", () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(getMessages(locale))) {
        expect(value, `${locale}:${key}`).not.toBe("");
      }
    }
  });

  it("actually translates between locales", () => {
    expect(translate("it", "nav.calendar")).toBe("Calendario");
    expect(translate("en", "nav.calendar")).toBe("Calendar");
    expect(translate("it", "status.finished")).toBe("Al traguardo");
    expect(translate("en", "status.finished")).toBe("Finished");
  });
});

describe("translate", () => {
  it("interpolates parameters", () => {
    expect(translate("it", "season.title", { season: 2023 })).toBe(
      "Stagione 2023",
    );
    expect(translate("en", "season.title", { season: 2023 })).toBe(
      "Season 2023",
    );
  });

  it("keeps placeholders without a value", () => {
    expect(translate("en", "season.title")).toBe("Season {season}");
  });

  it("returns the key when it is unknown", () => {
    expect(translate("en", "missing.key" as MessageKey)).toBe("missing.key");
  });
});

describe("createTranslator", () => {
  it("binds the locale", () => {
    const t = createTranslator("en");
    expect(t("common.race")).toBe("Race");
    expect(t("race.eyebrow", { round: 1, season: 2023 })).toBe(
      "Round 1 · Season 2023",
    );
  });
});

describe("isLocale and parseLocale", () => {
  it("validates locale values", () => {
    expect(isLocale("it")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("falls back to the default locale", () => {
    expect(parseLocale("en")).toBe("en");
    expect(parseLocale(null)).toBe(DEFAULT_LOCALE);
    expect(parseLocale("fr")).toBe(DEFAULT_LOCALE);
  });
});
