/**
 * exercise3d — qué animación 3D explica cada ejercicio.
 *
 * El índice (`data/exercise-3d.json`) sale de `seeds/exercise-3d/review.txt`, revisado a mano, con
 * `scripts/build-exercise-3d.mjs`. Se carga con `import()`: solo lo paga quien abre un ejercicio.
 */
import { getCatalogIndexSync, loadCatalogIndex, normalizeForLookup, type CatalogIndex, type CatalogIndexEntry } from './catalogIndex'
import { resolveExerciseId } from './resolveExerciseId'

export interface Exercise3dMistake {
  /** Forma del clip que enseña el error. */
  id: string
  /** Parte del cuerpo que se marca. */
  region: string
  label: { es: string; en: string }
}

export interface Exercise3dClip {
  /** Músculo (clave en inglés del origen) y cuánto trabaja, de 0 a 1. */
  muscles: [name: string, share: number][]
  mistakes: Exercise3dMistake[]
}

export interface Exercise3dData {
  exercises: Record<string, [clip: string, close?: number]>
  /** Ids cuyo texto no describe el ejercicio: solo valen si el nombre también casa. */
  nameOnly: string[]
  clips: Record<string, Exercise3dClip>
}

export interface Exercise3d extends Exercise3dClip {
  clip: string
  /** `false` si es el mismo movimiento con otro agarre, ángulo o material. */
  exact: boolean
}

export interface ExerciseRef {
  id?: string
  name?: string
}

/**
 * Entrada del catálogo que describe este ejercicio. Manda el nombre sobre el id: hay programas viejos
 * con claves de hueco («lun_1_9») y ids heredados de wger que nombran otro ejercicio.
 */
export function findCatalogEntry(ref: ExerciseRef, index: CatalogIndex): CatalogIndexEntry | null {
  const byName = ref.name ? index.byName.get(normalizeForLookup(ref.name)) : undefined
  const id = byName ?? (ref.id ? resolveExerciseId(ref.id, index) : undefined)
  return (id && index.byId.get(id)) || null
}

export function findExercise3d(ref: ExerciseRef, data: Exercise3dData, index: CatalogIndex): Exercise3d | null {
  const entry = findCatalogEntry(ref, index)
  const match = entry && data.exercises[entry.id]
  if (!match) return null
  if (ref.name && data.nameOnly.includes(entry.id)) {
    const names = typeof entry.name === 'string' ? [entry.name] : [entry.name.es, entry.name.en]
    if (!names.some(n => n && normalizeForLookup(n) === normalizeForLookup(ref.name!))) return null
  }
  const [clip, close] = match
  return { clip, exact: !close, ...data.clips[clip] }
}

/** Página de la web que pinta solo la escena; la app nativa la abre en un WebView. */
export const EXERCISE_3D_EMBED_PATH = '/exercise-3d-embed.html'

/** Lo que la app manda a esa página. Va entero cada vez: la página aplica lo que cambie. */
export interface Exercise3dStageState {
  clip: string
  /** Cuánto trabaja cada músculo, en el orden de `Exercise3dClip.muscles`. */
  shares: number[]
  interactive: boolean
  paused: boolean
  speed: number
  /** 0 = todos; 1 = el primero… */
  muscle: number
  mistake: { id: string; region: string } | null
  wrong: boolean
}

/** Lo que la página contesta: lista para recibir estado, clip en pantalla o fallo. */
export type Exercise3dStageEvent = { type: 'boot' } | { type: 'ready' | 'error'; clip: string }

export function parseStageEvent(raw: string): Exercise3dStageEvent | null {
  try {
    const event = JSON.parse(raw)
    if (event?.type === 'boot') return { type: 'boot' }
    if ((event?.type === 'ready' || event?.type === 'error') && typeof event.clip === 'string') return { type: event.type, clip: event.clip }
  } catch { /* mensaje ajeno */ }
  return null
}

let _data: Exercise3dData | null = null
let _pending: Promise<Exercise3dData> | null = null

export function getExercise3dDataSync(): Exercise3dData | null {
  return getCatalogIndexSync() ? _data : null
}

/** Carga el índice 3D y el catálogo con el que se resuelven los ejercicios. */
export function loadExercise3dData(): Promise<Exercise3dData> {
  _pending ??= Promise.all([import('../data/exercise-3d.json'), loadCatalogIndex()])
    .then(([mod]) => (_data = (mod.default ?? mod) as unknown as Exercise3dData))
    .catch(error => {
      _pending = null // un fallo de red se puede reintentar
      throw error
    })
  return _pending
}

/** Parte una explicación en pasos cortos, uno por frase. */
export function explanationSteps(text: string): string[] {
  return text
    .replace(/<[^>]+>|&nbsp;/g, ' ')
    // Textos heredados sin espacio tras el punto: «equilibrio.Instrucciones:Apoya».
    .replace(/([a-záéíóúñ)])([.:])(?=[A-ZÁÉÍÓÚÑ¡¿])/g, '$1$2 ')
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¡¿])|\n+/)
    .map(s => s.replace(/^(Step|Paso)\s*\d+\s*:\s*/i, '').trim())
    .filter(s => s.length > 1)
}
