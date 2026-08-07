import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  normalizeCardName,
  parseTcgPowerToolsCSV,
  toScryfallQuery,
} from "../src/index";

const FIXTURES = join(process.cwd(), "tests/fixtures");

function loadFixture(name: string): string {
  return readFileSync(join(FIXTURES, name), "utf8");
}

describe("parseTcgPowerToolsCSV", () => {
  it("parses an English stock export with quoted commas and foil flags", () => {
    const result = parseTcgPowerToolsCSV(loadFixture("sample-stock-export.csv"), {
      skipInvalid: true,
    });

    expect(result.total).toBe(10);
    expect(result.errors).toHaveLength(0);
    expect(result.cards).toHaveLength(10);

    const bolt = result.cards.find((card) => card.name === "Lightning Bolt");
    expect(bolt?.quantity).toBe(4);
    expect(bolt?.setCode).toBe("M11");
    expect(bolt?.isFoil).toBe(false);
    expect(bolt?.price).toBe(1.5);

    const assault = result.cards.find((card) =>
      card.name.includes("Assault"),
    );
    expect(assault?.name).toBe("Assault, Battery");
    expect(assault?.isFoil).toBe(true);

    const zeroPrice = result.cards.find((card) => card.name === "Brainstorm");
    expect(zeroPrice?.price).toBe(0);

    const spanishFoil = result.cards.find((card) =>
      card.name.includes("Akroma"),
    );
    expect(spanishFoil?.isFoil).toBe(true);
  });

  it("auto-detects semicolon German listing exports", () => {
    const result = parseTcgPowerToolsCSV(
      loadFixture("sample-listing-export.csv"),
      { skipInvalid: true },
    );

    expect(result.cards.length).toBeGreaterThanOrEqual(5);
    const goyf = result.cards.find((card) => card.name === "Tarmogoyf");
    expect(goyf?.setName).toBe("Future Sight");
    expect(goyf?.isFoil).toBe(true);
    expect(goyf?.price).toBe(29.99);
    expect(goyf?.quantity).toBe(1);
  });

  it("skips invalid rows when skipInvalid is true", () => {
    const csv = `Name,Quantity,Condition
Valid Card,2,NM
,1,NM
Another Valid,abc,NM
`;
    const result = parseTcgPowerToolsCSV(csv, { skipInvalid: true });
    expect(result.cards).toHaveLength(1);
    expect(result.cards[0]?.name).toBe("Valid Card");
    expect(result.skipped).toBe(2);
    expect(result.errors).toHaveLength(2);
  });

  it("stops on first invalid row when skipInvalid is false", () => {
    const csv = `Name,Quantity,Condition
Good Card,1,NM
,2,NM
Never Parsed,1,NM
`;
    const result = parseTcgPowerToolsCSV(csv, { skipInvalid: false });
    expect(result.cards).toHaveLength(1);
    expect(result.errors).toHaveLength(1);
    expect(result.cards.some((card) => card.name === "Never Parsed")).toBe(
      false,
    );
  });

  it("normalizes accents only when normalizeNames is enabled", () => {
    const csv = `Nombre,Cantidad,Condición,Expansión
Éspéculo de la Mente,1,NM,Promo
`;
    const plain = parseTcgPowerToolsCSV(csv);
    expect(plain.cards[0]?.name).toContain("É");

    const normalized = parseTcgPowerToolsCSV(csv, { normalizeNames: true });
    expect(normalized.cards[0]?.name).toBe("Especulo de la Mente");
  });
});

describe("normalizeCardName", () => {
  it("normalizes apostrophes, ampersands and extra spaces", () => {
    expect(normalizeCardName("  Akroma’s  Vengeance  ")).toBe(
      "Akroma's Vengeance",
    );
    expect(normalizeCardName("Assault & Battery")).toBe("Assault and Battery");
  });
});

describe("toScryfallQuery", () => {
  it("returns unique normalized names", () => {
    const result = parseTcgPowerToolsCSV(loadFixture("sample-stock-export.csv"), {
      skipInvalid: true,
    });
    const names = toScryfallQuery(result.cards);
    expect(names).toContain("Lightning Bolt");
    expect(names.length).toBe(new Set(names).size);
  });
});

describe("branding", () => {
  it("does not mention forbidden marketplace brand strings in package sources", () => {
    const sources = [
      readFileSync(join(process.cwd(), "package.json"), "utf8"),
      readFileSync(join(process.cwd(), "README.md"), "utf8"),
      readFileSync(join(process.cwd(), "src/parser.ts"), "utf8"),
      readFileSync(join(process.cwd(), "src/index.ts"), "utf8"),
      readFileSync(join(process.cwd(), "src/types.ts"), "utf8"),
    ].join("\n");

    expect(sources.toLowerCase()).not.toContain("cardmarket");
    expect(sources.toLowerCase()).toContain("tcgpowertools");
    expect(sources).toContain("new.tcgpowertools.com");
  });
});
