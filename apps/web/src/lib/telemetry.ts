/**
 * Opt-out de telemetría para instancias autoalojadas: con
 * `VITE_DISABLE_TELEMETRY=1` en el build no se envía nada a Sentry ni a
 * OpenPanel. Sin la variable no cambia nada.
 */
export const telemetryDisabled = import.meta.env.VITE_DISABLE_TELEMETRY === '1'
