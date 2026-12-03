import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const IMPORT_MAP = {
  imports: {
    'react': 'https://esm.sh/react@19.3.1',
    'react/jsx-runtime': 'https://esm.sh/react@19.3.1/jsx-runtime',
    'react-dom': 'https://esm.sh/react-dom@19.3.1',
    'react-dom/client': 'https://esm.sh/react-dom@19.3.1/client',
    'react-router-dom': 'https://esm.sh/react-router-dom@7.18.7?bundle-deps&external=react,react-dom',
    'lucide-react': 'https://esm.sh/lucide-react@1.83.0?bundle-deps&external=react',
    'framer-motion': 'https://esm.sh/framer-motion@14.14.0?bundle-deps&external=react,react-dom',
    'phaser': 'https://esm.sh/phaser@3.90.0?bundle-deps',
    'socket.io-client': 'https://esm.sh/socket.io-client@4.8.4?bundle-deps',
    'recharts': 'https://esm.sh/recharts@3.11.2?bundle-deps&external=react,react-dom',
    'leaflet': 'https://esm.sh/leaflet@1.9.4?bundle-deps',
  },
}

const injectImportMap = () => ({
  name: 'inject-import-map',
  transformIndexHtml(html) {
    const tag = `<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />\n    <script type="importmap">${JSON.stringify(IMPORT_MAP)}</script>`
    return html.replace('</head>', `    ${tag}\n  </head>`)
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), injectImportMap()],
  build: {
    outDir: 'dist-hosting',
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      external: Object.keys(IMPORT_MAP.imports),
      output: {
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/app.[ext]',
      },
    },
  },
})
