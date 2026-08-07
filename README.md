# @calatayud-digital-solutions/tcgpowertools-csv-parser

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![npm version](https://img.shields.io/npm/v/@calatayud-digital-solutions/tcgpowertools-csv-parser.svg)](https://www.npmjs.com/package/@calatayud-digital-solutions/tcgpowertools-csv-parser)

Parse and normalize **Magic: The Gathering** stock CSV exports from
[TCG Power Tools](https://new.tcgpowertools.com/).

Exporting inventory from TCG Power Tools produces CSVs with inconsistent
delimiters (`,` / `;`), localized headers (EN / DE / ES), quoted fields, and
mixed foil/condition encodings. This library turns those files into typed
objects ready for Scryfall lookups, inventory sync, or deck tools.

## Installation

```bash
npm install @calatayud-digital-solutions/tcgpowertools-csv-parser
```

## Usage

### TypeScript

```ts
import {
  parseTcgPowerToolsCSV,
  toScryfallQuery,
} from "@calatayud-digital-solutions/tcgpowertools-csv-parser";
import { readFileSync } from "node:fs";

const csv = readFileSync("./stock-export.csv", "utf8");
const result = parseTcgPowerToolsCSV(csv, {
  skipInvalid: true,
  normalizeNames: true,
});

console.log(result.cards.length, "cards");
console.log(result.errors);

const scryfallNames = toScryfallQuery(result.cards);
```

### JavaScript

```js
const {
  parseTcgPowerToolsCSV,
} = require("@calatayud-digital-solutions/tcgpowertools-csv-parser");

const result = parseTcgPowerToolsCSV(csvString, { skipInvalid: true });
console.log(result.cards);
```

## Supported fields

| Output field | Example CSV headers (aliases) |
|---|---|
| `name` | Name, Nombre, Card Name |
| `setName` | Expansion, Edition, Expansión, Set Name |
| `setCode` | Set, Exp., Set Code |
| `quantity` | Quantity, Anzahl, Cantidad, Qty |
| `condition` | Condition, Zustand, Condición (`MT`…`PO`) |
| `isFoil` | Foil (`Yes` / `Ja` / `Sí` / `X` / `true` / `1`) |
| `price` | Price, Preis, Precio |
| `language` | Language, Sprache, Idioma (default `ENG`) |
| `scryfallId` | Scryfall ID |
| `tcgplayerId` | TCGPlayer ID |
| `productId` | Product ID, Article ID |
| `collectorNumber` | Collector Number, Number, # |
| `comment` | Comment, Kommentar, Comentario |

## Example input → output

**Input (stock export):**

```csv
Name,Expansion,Set,Quantity,Condition,Foil,Price
Lightning Bolt,Magic 2011,M11,4,NM,No,1.50
"Assault, Battery",Ravnica: City of Guilds,RAV,1,EX,Yes,3.25
```

**Output (simplified):**

```json
[
  {
    "name": "Lightning Bolt",
    "setCode": "M11",
    "quantity": 4,
    "condition": "NM",
    "isFoil": false,
    "price": 1.5,
    "currency": "EUR"
  },
  {
    "name": "Assault, Battery",
    "setCode": "RAV",
    "quantity": 1,
    "condition": "EX",
    "isFoil": true,
    "price": 3.25,
    "currency": "EUR"
  }
]
```

## Options

```ts
type ParseOptions = {
  delimiter?: "," | ";"; // auto-detected when omitted
  encoding?: "utf-8" | "latin1";
  skipInvalid?: boolean; // skip bad rows instead of stopping
  normalizeNames?: boolean; // strip accents (é → e) for Scryfall-friendly names
};
```

## Development

```bash
npm install
npm test
npm run build
```

## Contributing

Issues and pull requests are welcome.

1. Fork the repository
2. Create a feature branch
3. Add or update tests under `tests/`
4. Open a PR with a clear description of the change

Please keep the public API typed (no `any`) and cover edge cases for real
TCG Power Tools exports (quoted commas, `;` delimiters, localized headers).

## License

MIT © Calatayud Digital Solutions

---

Built by [Calatayud Digital Solutions](https://calatayud-digital-solutions.es)
· Stock source: [TCG Power Tools](https://new.tcgpowertools.com/)
