/**
 * Normalizes MTG card names for safer comparisons and Scryfall lookups.
 * When `stripAccents` is true, diacritics are removed (é → e).
 */
export function normalizeCardName(
  name: string,
  options: { stripAccents?: boolean } = {},
): string {
  let value = String(name ?? "").trim();

  value = value.replace(/[\u2018\u2019\u02BC\u0060]/g, "'");
  value = value.replace(/&/g, "and");
  // Keep letters (incl. accents), numbers, and common card-name punctuation.
  value = value.replace(/[^\p{L}\p{N}\s'"\-./:,]/gu, " ");

  if (options.stripAccents) {
    value = value.normalize("NFD").replace(/\p{M}/gu, "");
  }

  return value.replace(/\s+/g, " ").trim();
}
