import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';

export default defineConfig({
  plugins: [preact()],
  css: {
    postcss: {
      plugins: [], // Empty PostCSS plugins for widget
    },
  },
  build: {
    lib: {
      entry: resolve(__dirname, 'widget/index.tsx'),
      name: 'AskitoWidget',
      formats: ['iife'],
      fileName: () => 'askito.txt',
    },
    outDir: 'workers/widget/dist',
    emptyOutDir: true,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log'],
      },
      mangle: {
        toplevel: true,
      },
    },
    rollupOptions: {
      output: {
        // Ensure single file output
        inlineDynamicImports: true,
      },
    },
  },
  resolve: {
    alias: {
      react: 'preact/compat',
      'react-dom': 'preact/compat',
    },
  },
});
