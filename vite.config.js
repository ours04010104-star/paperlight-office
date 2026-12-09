import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        // Three publishes its core and WebGL renderer as separate ESM modules.
        // Keep that boundary in production and load the scene after the UI.
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/three/build/three.module.js')) return 'three-webgl'
          if (id.includes('/three/examples/jsm/')) return 'three-addons'
        },
      },
    },
  },
})
