# kairos-ds

Add [Kairos](https://kairos.miquelgomis.es) components to a Next.js app as source you own.

```sh
npx kairos-ds init                       # kairos.json, theme import, cn() helper
npx kairos-ds add approval tool-call     # components and everything they need
npx kairos-ds list                       # what is available
npx kairos-ds diff approval              # your copy vs the registry
```

Options: `--overwrite`, `--dry-run`, `--no-install`, `--registry <url|dir>`, `--cwd <dir>`.

Files you have edited are never replaced unless you pass `--overwrite`.
