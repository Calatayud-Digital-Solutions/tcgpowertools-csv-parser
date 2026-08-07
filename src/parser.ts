import { normalizeCardName } from "./normalizer";
import {
  parseBooleanFlag,
  parseCondition,
  parsePrice,
  parseQuantity,
  validateRequiredCardFields,
} from "./validators";
import type {
  ExportKind,
  ParseOptions,
  ParseResult,
  TcgPowerToolsCard,
} from "./types";

type HeaderKey =
  | "name"
  | "setName"
  | "setCode"
  | "quantity"
  | "condition"
  | "foil"
  | "price"
  | "language"
  | "comment"
  | "productId"
  | "scryfallId"
  | "tcgplayerId"
  | "collectorNumber"
  | "altered"
  | "signed"
  | "firstEd"
  | "currency";

const HEADER_ALIASES: Record<HeaderKey, string[]> = {
  name: ["name", "nombre", "card name", "card", "cardname"],
  setName: [
    "expansion",
    "edition",
    "expansión",
    "expansion name",
    "set name",
    "setname",
  ],
  setCode: ["exp.", "set", "set code", "setcode", "abbreviation", "abbr"],
  quantity: ["quantity", "anzahl", "cantidad", "qty", "count", "amount"],
  condition: ["condition", "zustand", "condición", "condicion", "cond"],
  foil: ["foil", "is foil", "isfoil", "finish"],
  price: ["price", "preis", "precio", "value", "amount eur"],
  language: ["language", "sprache", "idioma", "lang"],
  comment: ["comment", "kommentar", "comentario", "notes", "note"],
  productId: ["product id", "productid", "id", "article id", "articleid"],
  scryfallId: ["scryfall id", "scryfallid", "scryfall"],
  tcgplayerId: ["tcgplayer id", "tcgplayerid", "tcgplayer", "tcg player id"],
  collectorNumber: [
    "collector number",
    "collectornumber",
    "number",
    "card number",
    "cn",
    "#",
  ],
  altered: ["altered", "is altered", "isaltered"],
  signed: ["signed", "is signed", "issigned"],
  firstEd: ["first ed", "firsted", "1st", "first edition"],
  currency: ["currency", "währung", "moneda", "curr"],
};

function normalizeHeader(value: string): string {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ");
}

function detectDelimiter(csv: string): "," | ";" {
  const firstLine = csv.split(/\r?\n/).find((line) => line.trim().length > 0) ?? "";
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semis = (firstLine.match(/;/g) ?? []).length;
  return semis > commas ? ";" : ",";
}

function parseCsvRows(csv: string, delimiter: "," | ";"): string[][] {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < csv.length; i += 1) {
    const char = csv[i];
    const next = csv[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === delimiter && !inQuotes) {
      row.push(current);
      current = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        i += 1;
      }
      row.push(current);
      if (row.some((cell) => cell.trim() !== "")) {
        rows.push(row);
      }
      row = [];
      current = "";
      continue;
    }

    current += char;
  }

  row.push(current);
  if (row.some((cell) => cell.trim() !== "")) {
    rows.push(row);
  }

  return rows;
}

function mapHeaders(headerRow: string[]): Map<HeaderKey, number> {
  const map = new Map<HeaderKey, number>();

  headerRow.forEach((header, index) => {
    const normalized = normalizeHeader(header);
    for (const [key, aliases] of Object.entries(HEADER_ALIASES) as Array<
      [HeaderKey, string[]]
    >) {
      if (aliases.includes(normalized) && !map.has(key)) {
        map.set(key, index);
      }
    }
  });

  return map;
}

function cellAt(
  row: string[],
  headers: Map<HeaderKey, number>,
  key: HeaderKey,
): string | undefined {
  const index = headers.get(key);
  if (index === undefined) {
    return undefined;
  }
  return row[index];
}

function detectExportKind(headers: Map<HeaderKey, number>): ExportKind {
  if (headers.has("price") && headers.has("quantity") && headers.has("name")) {
    return "stock";
  }
  if (headers.has("quantity") && (headers.has("name") || headers.has("productId"))) {
    return "listing";
  }
  return "unknown";
}

function buildCardId(parts: {
  productId?: string;
  scryfallId?: string;
  tcgplayerId?: string;
  name: string;
  setCode: string;
  collectorNumber?: string;
  row: number;
}): string {
  if (parts.productId) {
    return `product:${parts.productId}`;
  }
  if (parts.scryfallId) {
    return `scryfall:${parts.scryfallId}`;
  }
  if (parts.tcgplayerId) {
    return `tcgplayer:${parts.tcgplayerId}`;
  }
  const slug = [parts.name, parts.setCode, parts.collectorNumber ?? ""]
    .join("|")
    .toLowerCase();
  return `row:${parts.row}:${slug}`;
}

/**
 * Parses a CSV exported from https://new.tcgpowertools.com/ (stock or listing).
 * Auto-detects `,` / `;` delimiters and common EN / DE / ES header labels.
 */
export function parseTcgPowerToolsCSV(
  csv: string,
  options: ParseOptions = {},
): ParseResult {
  const delimiter = options.delimiter ?? detectDelimiter(csv);
  const rows = parseCsvRows(csv, delimiter);

  if (rows.length === 0) {
    return { cards: [], errors: [], total: 0, skipped: 0 };
  }

  const headers = mapHeaders(rows[0] ?? []);
  const kind = detectExportKind(headers);
  void kind;

  const cards: TcgPowerToolsCard[] = [];
  const errors: ParseResult["errors"] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i] ?? [];
    const raw = row.join(delimiter);
    const rowNumber = i + 1;

    try {
      const rawName = cellAt(row, headers, "name")?.trim() ?? "";
      const quantity = parseQuantity(cellAt(row, headers, "quantity"));
      const requiredError = validateRequiredCardFields({
        name: rawName,
        quantity,
      });

      if (requiredError) {
        throw new Error(requiredError);
      }

      const condition = parseCondition(cellAt(row, headers, "condition"));
      if (condition === null) {
        throw new Error(`Invalid condition: ${cellAt(row, headers, "condition")}`);
      }

      const name = options.normalizeNames
        ? normalizeCardName(rawName, { stripAccents: true })
        : normalizeCardName(rawName);

      const setName = (cellAt(row, headers, "setName") ?? "").trim();
      const setCode = (cellAt(row, headers, "setCode") ?? setName).trim();
      const productId = cellAt(row, headers, "productId")?.trim() || undefined;
      const scryfallId = cellAt(row, headers, "scryfallId")?.trim() || undefined;
      const tcgplayerId = cellAt(row, headers, "tcgplayerId")?.trim() || undefined;
      const collectorNumber =
        cellAt(row, headers, "collectorNumber")?.trim() || undefined;
      const comment = cellAt(row, headers, "comment")?.trim() || undefined;
      const language = (cellAt(row, headers, "language") ?? "ENG").trim() || "ENG";
      const currency = (cellAt(row, headers, "currency") ?? "EUR").trim() || "EUR";

      const card: TcgPowerToolsCard = {
        id: buildCardId({
          productId,
          scryfallId,
          tcgplayerId,
          name,
          setCode,
          collectorNumber,
          row: rowNumber,
        }),
        name,
        setCode,
        setName,
        quantity: quantity ?? 0,
        condition,
        language,
        isFoil: parseBooleanFlag(cellAt(row, headers, "foil")),
        isAltered: parseBooleanFlag(cellAt(row, headers, "altered")),
        isSigned: parseBooleanFlag(cellAt(row, headers, "signed")),
        isFirstEd: parseBooleanFlag(cellAt(row, headers, "firstEd")),
        price: parsePrice(cellAt(row, headers, "price")),
        currency,
        comment,
        productId,
        scryfallId,
        tcgplayerId,
        collectorNumber,
      };

      cards.push(card);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown parse error";
      errors.push({ row: rowNumber, message, raw });

      if (!options.skipInvalid) {
        return {
          cards,
          errors,
          total: rows.length - 1,
          skipped: skipped + 1,
        };
      }

      skipped += 1;
    }
  }

  return {
    cards,
    errors,
    total: rows.length - 1,
    skipped,
  };
}
