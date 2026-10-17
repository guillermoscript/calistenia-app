import { createRequire } from 'module'
import { readFileSync, readdirSync } from 'fs'
import path from 'path'

// Sirve el WASM de @mediapipe/tasks-vision desde nuestro propio origen en
// /mediapipe/wasm/ (~38 MB entre las tres variantes; el navegador baja una).
// No se copia a public/ para no meter binarios de esa talla en git: se toma de
// node_modules, así que siempre coincide con la versión instalada del paquete.
// El modelo (pose_landmarker_full.task) sí está en public/mediapipe/.
export function mediapipeAssetsPlugin() {
  // el paquete no exporta package.json: se parte de su entrada (<pkg>/vision_bundle.mjs) y se sube a la raíz
  const require = createRequire(import.meta.url)
  const entry = require.resolve('@mediapipe/tasks-vision')
  const wasmDir = path.join(entry.slice(0, entry.lastIndexOf('node_modules/@mediapipe/tasks-vision') + 'node_modules/@mediapipe/tasks-vision'.length), 'wasm')
  const files = () => readdirSync(wasmDir).filter(f => /\.(js|wasm)$/.test(f))
  const prefix = '/mediapipe/wasm/'

  return {
    name: 'mediapipe-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0]
        if (!url.startsWith(prefix)) return next()
        const name = path.basename(url)
        if (!files().includes(name)) return next()
        res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        res.end(readFileSync(path.join(wasmDir, name)))
      })
    },
    generateBundle() {
      for (const name of files()) {
        this.emitFile({ type: 'asset', fileName: `mediapipe/wasm/${name}`, source: readFileSync(path.join(wasmDir, name)) })
      }
    },
  }
}
