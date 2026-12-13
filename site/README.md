# The Pyrite website

An [Astro Starlight](https://starlight.astro.build) site with the guide and the API reference, published on GitHub
Pages by [.github/workflows/pages.yml](../.github/workflows/pages.yml) on every push to `main` that changes the site or
`Pyrite/src`.

| Part | Comes from |
|---|---|
| Home page | `src/content/docs/index.mdx`, screenshots in `public/images` |
| Guide | `src/content/docs/guide/*.md` (order: `sidebar.order` in the front matter) |
| API reference | the JSON of `cshiftc doc Pyrite`, turned into pages by `scripts/prepare.mjs`, grouped by the folders of `Pyrite/src`; links to types of the standard library go to the CShift website |
| Search | Pagefind (built into Starlight) |
| Syntax highlighting | `cshift.tmLanguage.json`, the TextMate grammar of CShift's VS Code extension (copied from the CShift repository) |

## Building it locally

```sh
cd site
npm ci
CSHIFTC=<path of cshiftc> npm run build     # or: npm run dev
npx astro preview
```

Without `CSHIFTC`, `scripts/prepare.mjs` takes `api/pyrite.json` (and `api/stdlib.json` for the links into the
standard library) if they are there; otherwise the site has no reference. The generated pages
(`src/content/docs/reference`) are not committed.

| Variable | |
|---|---|
| `CSHIFTC` | the compiler that writes the reference |
| `SITE_URL`, `SITE_BASE` | where the site is served (default `https://pyrdacor.github.io` and `/Pyrite`) |
| `SITE_REPO`, `SITE_BRANCH` | the GitHub links to the sources (default `https://github.com/Pyrdacor/Pyrite`, `main`) |
| `CSHIFT_SITE` | the CShift website for links into the standard library |

## Guide pages

Link to other pages relative to the page's own URL (every page is a folder): from `guide/input/` the reference of
`InputMap` is `../../reference/input/inputmap/`, another guide page `../tile-maps/`. Code blocks use the language
`cshift`.
