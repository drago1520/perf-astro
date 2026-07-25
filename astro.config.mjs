// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import Sonda from 'sonda/astro'

// https://astro.build/config
export default defineConfig({
  integrations: [react(), Sonda({})],
  vite: {
    build: {sourcemap: true},
  }
});