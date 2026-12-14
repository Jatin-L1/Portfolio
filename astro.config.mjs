import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://jatinportfolio-rosy.vercel.app',
  trailingSlash: 'always',
  output: 'static',
  adapter: vercel(),
  devToolbar: { enabled: false },
});
