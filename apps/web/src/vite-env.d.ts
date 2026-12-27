/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_POCKETBASE_URL?: string
  readonly VITE_AI_API_URL?: string
  readonly VITE_DISABLE_TELEMETRY?: string
  readonly VITE_SENTRY_DSN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare const __APP_VERSION__: string
declare const __SENTRY_RELEASE__: string

interface Window {
  webkitAudioContext?: typeof AudioContext
}
