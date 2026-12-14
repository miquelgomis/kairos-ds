<p align="center"><a href="https://kairos.miquelgomis.es"><img src="https://kairos.miquelgomis.es/brand/social/readme-header-on-dark-1280x320.png" alt="Kairos, a design system for products of every kind, by Miquel Gomis" width="100%"></a></p>

# @kairos-ds/tokens

The design tokens of [Kairos](https://kairos.miquelgomis.es): OKLCH palettes fitted to sRGB, semantic light and dark themes checked by a build-time contrast gate, springs compiled to CSS `linear()`, and motion tiers.

```sh
npm i @kairos-ds/tokens
```

```css
@import "tailwindcss";
@import "@kairos-ds/tokens/theme.css";
```

Runtime switches on any element: `data-theme="light|dark"`, `data-intensity="calm|subtle|expressive"`, `data-motion="full|reduced|off"`.

Also exported: W3C DTCG JSON (`@kairos-ds/tokens/dtcg/*`), the contrast report (`@kairos-ds/tokens/contrast-report.json`) and the token source as TypeScript.

Docs: https://kairos.miquelgomis.es/docs/foundations/tokens

## Author

Kairos is designed and built by [Miquel Gomis](https://www.miquelgomis.es). Released under the MIT licence.
