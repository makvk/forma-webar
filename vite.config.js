import { defineConfig } from 'vite';

export default defineConfig({
  // Root hosting by default; GitHub Pages supplies its repository subdirectory.
  base: process.env.VITE_BASE_PATH || '/',
});
