import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // 相対パスでビルド：GitHub Pages のサブパス（/リポジトリ名/）でもそのまま動く
  base: './',
  plugins: [react()],
})
