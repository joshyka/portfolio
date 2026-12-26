import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Set this to your real address before you go live, e.g. 'https://yourname.dev'
  // site: 'https://yourname.dev',
  build: { inlineStylesheets: 'always' },
  vite: { plugins: [tailwindcss()] },
});
