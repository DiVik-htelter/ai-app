import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Конфигурация Vite для React-приложения с поддержкой прокси для Ollama API.
 * 
 * Добавляет прокси для перенаправления запросов к Ollama API,
 * что позволяет избежать проблем с CORS при разработке.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Проксирование запросов к Ollama API
      '/api/ollama': {
        target: 'http://localhost:11434',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/ollama/, '/api')
      }
    }
  }
})
