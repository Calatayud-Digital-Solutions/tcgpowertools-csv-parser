import type { CardCondition } from "./types";

const CONDITIONS = new Set<CardCondition>([
  "MT",
  "NM",
  "EX",
  "GD",
  "LP",
  "PL",
  "PO",
]);

const CONDITION_ALIASES: Record<string, CardCondition> = {
  mt: "MT",
  mint: "MT",
  nm: "NM",
  "near mint": "NM",
  nearmint: "NM",
  ex: "EX",
  excellent: "EX",
  gd: "GD",
  good: "GD",
  lp: "LP",
  "lightly played": "LP",
  "light played": "LP",
  lightlyplayed: "LP",
  pl: "PL",
  played: "PL",
  po: "PO",
  poor: "PO",
};

export function isNonEmptyString(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function parseQuantity(raw: string | undefined): number | null {
  if (raw === undefined || raw.trim() === "") {
    return null;
  }
  const value = Number(String(raw).replace(",", ".").trim());
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }
  return Math.floor(value);
}

export function parsePrice(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") {
    return 0;
  }
  const cleaned = String(raw)
    .replace(/[^\d,.-]/g, "")
    .replace(",", ".")
    .trim();
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

export function parseCondition(raw: string | undefined): CardCondition | null {
  if (raw === undefined || raw.trim() === "") {
    return "NM";
  }
  const key = raw.trim().toLowerCase();
  if (CONDITION_ALIASES[key]) {
    return CONDITION_ALIASES[key];
  }
  const upper = raw.trim().toUpperCase() as CardCondition;
  return CONDITIONS.has(upper) ? upper : null;
}

export function parseBooleanFlag(raw: string | undefined): boolean {
  if (raw === undefined) {
    return false;
  }
  const value = raw.trim().toLowerCase();
  return ["yes", "ja", "sí", "si", "x", "true", "1", "foil"].includes(value);
}

export function validateRequiredCardFields(input: {
  name: string;
  quantity: number | null;
}): string | null {
  if (!isNonEmptyString(input.name)) {
    return "Missing card name";
  }
  if (input.quantity === null) {
    return "Invalid or missing quantity";
  }
  return null;
}
