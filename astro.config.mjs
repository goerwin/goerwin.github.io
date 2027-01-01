import { satteri } from '@astrojs/markdown-satteri';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  outDir: './out',
  // the old pages of the project list
  redirects: { '/projects': '/', '/projects/2': '/' },
  // project/name.html, so its address has no slash at the end
  build: { format: 'file' },
  // keeps straight quotes as they are written
  markdown: { processor: satteri({ features: { smartPunctuation: false } }) },
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Geist',
      cssVariable: '--font-geist',
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin'],
    },
  ],
  vite: { plugins: [tailwindcss()] },
});
