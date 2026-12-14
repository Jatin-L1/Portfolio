import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://jatin-01.vercel.app',
  trailingSlash: 'always',
  output: 'static',
  adapter: vercel(),
  devToolbar: { enabled: false },
});
