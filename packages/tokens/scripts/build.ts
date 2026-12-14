import { mkdirSync, writeFileSync } from "node:fs";
import {
  checkContrast, createPalettes, createPrimitiveTokens, createResolver, createSemanticTokens, createThemeCss,
} from "../src/index.ts";

const out = new URL("../dist/", import.meta.url);
const dtcg = new URL("dtcg/", out);
mkdirSync(dtcg, { recursive: true });

const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";

// createThemeCss throws a ContrastError if any promised pair fails.
writeFileSync(new URL("theme.css", out), createThemeCss());
writeFileSync(new URL("primitives.tokens.json", dtcg), json(createPrimitiveTokens()));
writeFileSync(new URL("theme-dark.tokens.json", dtcg), json(createSemanticTokens("dark")));
writeFileSync(new URL("theme-light.tokens.json", dtcg), json(createSemanticTokens("light")));
writeFileSync(new URL("resolver.json", dtcg), json(createResolver()));
writeFileSync(new URL("contrast-report.json", out), json(checkContrast(createPalettes())));

console.log("tokens: wrote theme.css, dtcg/*.json and contrast-report.json");
