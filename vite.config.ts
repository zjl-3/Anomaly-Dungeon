import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/Anomaly-Dungeon/',
  plugins: [react()],
  build: {
    target: 'es2022',
    // Phaser 的运行时体积较大，本阶段用动态导入放在独立 chunk；避免无意义的体积告警。
    chunkSizeWarningLimit: 1300,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './tests/setup.ts',
    css: true,
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
