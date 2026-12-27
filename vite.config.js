import { defineConfig } from 'vite';
export default defineConfig({ build: { target: ['es2020', 'chrome87', 'safari14'], rollupOptions: { input: ['index.html', 'about.html', 'returns.html'] } } });
