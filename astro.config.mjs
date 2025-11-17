// @ts-check
import { defineConfig } from 'astro/config';

import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  adapter: vercel(),
  image: {
    // Optimize images for low-memory devices
    service: {
      entrypoint: 'astro/assets/services/sharp'
    },
    remotePatterns: []
  },
  build: {
    // Optimize build output
    inlineStylesheets: 'auto',
    assets: '_astro'
  },
  vite: {
    build: {
      // Minimize bundle size
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: true, // Remove console.logs in production
          drop_debugger: true,
          pure_funcs: ['console.log', 'console.info', 'console.debug']
        }
      },
      rollupOptions: {
        output: {
          manualChunks: undefined // Prevent code splitting for simpler memory management
        }
      }
    }
  }
});