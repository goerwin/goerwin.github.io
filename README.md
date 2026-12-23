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
| `pnpm run ci` | Lint, build the site and the CV PDF, and type check, as CI does |
| `pnpm run build` | Build the site into `out/` |
| `pnpm run build-cv-pdf` | Generate the CV PDF from the built site, using your installed Google Chrome |
| `pnpm run lint` | Check with Biome |
| `pnpm run lint:fix` | Auto-fix lint issues |

## Deployment

Pushes to `main` trigger a [GitHub Actions workflow](.github/workflows/site.yml) that builds the site and deploys the `out/` folder to [GitHub Pages](https://pages.github.com/).
