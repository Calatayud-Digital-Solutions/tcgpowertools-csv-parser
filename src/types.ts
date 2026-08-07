export type CardCondition = "MT" | "NM" | "EX" | "GD" | "LP" | "PL" | "PO";

export interface TcgPowerToolsCard {
  id: string;
  name: string;
  setCode: string;
  setName: string;
  quantity: number;
  condition: CardCondition;
  language: string;
  isFoil: boolean;
  isAltered: boolean;
  isSigned: boolean;
  isFirstEd: boolean;
  price: number;
  currency: string;
  comment?: string;
  productId?: string;
  scryfallId?: string;
  tcgplayerId?: string;
  collectorNumber?: string;
}

export interface ParseOptions {
  delimiter?: "," | ";";
  encoding?: "utf-8" | "latin1";
  skipInvalid?: boolean;
  normalizeNames?: boolean;
}

export interface ParseError {
  row: number;
  message: string;
  raw: string;
}

export interface ParseResult {
  cards: TcgPowerToolsCard[];
  errors: ParseError[];
  total: number;
  skipped: number;
}

export type ExportKind = "stock" | "listing" | "unknown";
