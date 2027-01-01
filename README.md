# goerwin.github.io

Personal website built with [Next.js](https://nextjs.org/), [React](https://react.dev/), and [Tailwind CSS](https://tailwindcss.com/).

## Development

```bash
pnpm install
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm run dev` | Start dev server |
| `pnpm run ci` | Lint, build the site and the CV PDF, check it for private details, type check and test, as CI does |
| `pnpm run build` | Build the site into `out/` |
| `pnpm run build-cv-pdf` | Generate the CV PDF from the built site, using your installed Google Chrome |
| `pnpm run cv:full` | Generate the [full CV PDF](#full-cv), only on your computer |
| `pnpm run check-private` | Fail if the built site shows private details |
| `pnpm run test` | Run the tests |
| `pnpm run lint` | Check with Biome |
| `pnpm run lint:fix` | Auto-fix lint issues |

## Full CV

The public CV leaves out the phone, email, and job and degree dates. `pnpm run cv:full` makes a PDF that has them, in `~/Documents/CV/`.

The phone and email come from `~/.config/goerwin-cv/private.json`. If it doesn't exist, the command creates it and prints a link to it, so you can fill it in and run the command again. The dates come from `src/content/experiences.md`, which is public in this repo.

Two checks stop private details from being published:

- Every build fails if the site or its PDF has an email, a phone, a degree date, the exact day of a job or a similar detail. Short job dates like "Aug 2024" are fine.
- Before each push, a Git hook looks for your real phone and email in the new commits and in `out/`. `pnpm install` turns it on, and it needs the file above.

## Deployment

Pushes to `main` trigger a [GitHub Actions workflow](.github/workflows/site.yml) that builds the site and deploys the `out/` folder to [GitHub Pages](https://pages.github.com/).
