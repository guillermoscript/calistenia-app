import { describe, expect, it } from 'vitest'
import raw from '../data/exercise-3d.json'
import catalog from '../data/exercise-catalog.json'
import { buildCatalogIndex, type RawCatalog } from './catalogIndex'
import { explanationSteps, findExercise3d, parseStageEvent, type Exercise3dData } from './exercise3d'

const data = raw as unknown as Exercise3dData
const index = buildCatalogIndex(catalog as unknown as RawCatalog)
const clip = (id?: string, name?: string) => findExercise3d({ id, name }, data, index)?.clip

describe('findExercise3d', () => {
  it('resuelve por id y por seed_slug', () => {
    expect(clip('pushup_std')).toBe('push-up')
    expect(clip('standard-push-up')).toBe('push-up')
  })

  it('el nombre manda sobre las claves de hueco de los programas viejos', () => {
    expect(clip('lun_1_9', 'Push-up Estándar')).toBe('push-up')
  })

  it('un id de wger que nombra otra cosa no enseña el ejercicio equivocado', () => {
    // `chin_up` es un tríceps en polea: con nombre de dominada no puede salir la polea.
    expect(clip('chin_up', 'Dominada supina del programa')).toBeUndefined()
    expect(clip('chin_up', 'Extensiones de Tríceps a Un Brazo en Polea')).toBe('cable-single-arm-rope-pushdown')
  })

  it('distingue el ejercicio exacto del movimiento similar', () => {
    expect(findExercise3d({ id: 'pushup_std' }, data, index)?.exact).toBe(true)
    expect(findExercise3d({ id: 'staggered_push_up' }, data, index)?.exact).toBe(false)
  })

  it('no inventa animación para los skills que no la tienen', () => {
    for (const id of ['full_planche', 'front_lever_full', 'handstand_free', 'full_human_flag']) expect(clip(id)).toBeUndefined()
  })
})

describe('datos', () => {
  it('todo ejercicio apunta a un clip y existe en el catálogo', () => {
    for (const [id, [target]] of Object.entries(data.exercises)) {
      expect(index.ids.has(id), id).toBe(true)
      expect(data.clips[target], target).toBeDefined()
    }
  })

  it('todo ejercicio del catálogo tiene explicación en los dos idiomas', () => {
    const missing = index.all.filter(e => {
      const d = e.description as { es?: string; en?: string } | undefined
      return !d?.es || !d?.en
    })
    expect(missing.map(e => e.id)).toEqual([])
  })
})

describe('explanationSteps', () => {
  it('una frase por paso, también en textos sin espacio tras el punto', () => {
    expect(explanationSteps('Baja despacio.Sube fuerte. Repite 3 veces.')).toEqual(['Baja despacio.', 'Sube fuerte.', 'Repite 3 veces.'])
  })
  it('no corta decimales ni rangos', () => {
    expect(explanationSteps('Aguanta 2.5 s con 5-10 kg.')).toEqual(['Aguanta 2.5 s con 5-10 kg.'])
  })
})

describe('parseStageEvent', () => {
  it('entiende los avisos de la página 3D', () => {
    expect(parseStageEvent('{"type":"boot"}')).toEqual({ type: 'boot' })
    expect(parseStageEvent('{"type":"ready","clip":"sit-up"}')).toEqual({ type: 'ready', clip: 'sit-up' })
  })
  it('ignora mensajes ajenos o rotos', () => {
    expect(parseStageEvent('hola')).toBeNull()
    expect(parseStageEvent('null')).toBeNull()
    expect(parseStageEvent('{"type":"ready"}')).toBeNull()
  })
})
