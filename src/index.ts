export { parseTcgPowerToolsCSV } from "./parser";
export { normalizeCardName } from "./normalizer";
export {
  parseBooleanFlag,
  parseCondition,
  parsePrice,
  parseQuantity,
  validateRequiredCardFields,
} from "./validators";
export type {
  CardCondition,
  ExportKind,
  ParseError,
  ParseOptions,
  ParseResult,
  TcgPowerToolsCard,
} from "./types";

import { normalizeCardName } from "./normalizer";
import type { TcgPowerToolsCard } from "./types";

/**
 * Returns normalized card names suitable for Scryfall `exact:` / name queries.
 */
export function toScryfallQuery(cards: TcgPowerToolsCard[]): string[] {
  const unique = new Set<string>();

  for (const card of cards) {
    const name = normalizeCardName(card.name);
    if (name.length > 0) {
      unique.add(name);
    }
  }

  return Array.from(unique);
}
