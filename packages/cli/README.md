<p align="center"><a href="https://kairos.miquelgomis.es"><img src="https://kairos.miquelgomis.es/brand/social/readme-header-on-dark-1280x320.png" alt="Kairos, a design system for products of every kind, by Miquel Gomis" width="100%"></a></p>

# kairos-ds

Add [Kairos](https://kairos.miquelgomis.es) components to a Next.js app as source you own.

```sh
npx kairos-ds init                       # kairos.json, theme import, cn() helper
npx kairos-ds add approval tool-call     # components and everything they need
npx kairos-ds list                       # what is available
npx kairos-ds diff approval              # your copy vs the registry
npx kairos-ds theme                      # brand colour, radius, fonts (asks you)
```

Options: `--overwrite`, `--dry-run`, `--no-install`, `--registry <url|dir>`, `--cwd <dir>`.

Files you have edited are never replaced unless you pass `--overwrite`.

## Theme

```sh
npx kairos-ds theme --primary "#2f6fed" --radius medium --font-sans "IBM Plex Sans"
```

It builds the palettes from your brand colour, checks contrast for light and dark, and writes a marked block into your global CSS (re-running replaces it). Fonts go into `app/kairos-fonts.ts` through `next/font` and get added to `<html>` in your root layout. Flags: `--preset`, `--primary`, `--neutral`, `--radius`, `--font-sans`, `--font-mono`, `--density`, `--intensity`, `--force`. With no flags it asks.

## Author

Kairos is designed and built by [Miquel Gomis](https://www.miquelgomis.es). Released under the MIT licence.
