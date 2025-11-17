// @ts-check
import { defineConfig } from 'astro/config';

import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  adapter: vercel(),
  
  // Optimization untuk smart TV dengan memory terbatas
  vite: {
    build: {
      // Minify output untuk mengurangi ukuran file
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
          reduce_vars: true,
        },
        mangle: true,
        output: {
          comments: false,
        },
      },
      // Chunk splitting untuk lazy loading yang lebih baik
      rollupOptions: {
        output: {
          chunkFileNames: 'chunks/[hash].js',
          entryFileNames: '[hash].js',
          assetFileNames: 'assets/[hash][extname]',
        },
      },
      // Batasi ukuran warning
      chunkSizeWarningLimit: 500,
      // Source maps hanya untuk development
      sourcemap: false,
    },
    // Kurangi CSS processing
    css: {
      postcss: null,
    },
  },

  // Output optimization
  compressHTML: true,
  
  // Image optimization
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
    },
  },
});