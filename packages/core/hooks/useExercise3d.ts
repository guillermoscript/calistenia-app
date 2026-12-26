import { useEffect, useMemo, useState } from 'react'
import { getCatalogIndexSync, type CatalogIndexEntry } from '../lib/catalogIndex'
import { findCatalogEntry, findExercise3d, getExercise3dDataSync, loadExercise3dData, type Exercise3d } from '../lib/exercise3d'

/** Animación 3D y ficha del catálogo de un ejercicio. Mientras cargan los índices, ambos son `null`. */
export function useExercise3d(id?: string, name?: string): { model: Exercise3d | null; entry: CatalogIndexEntry | null } {
  const [data, setData] = useState(getExercise3dDataSync)

  useEffect(() => {
    if (data) return
    let alive = true
    loadExercise3dData().then(d => { if (alive) setData(d) }).catch(() => {})
    return () => { alive = false }
  }, [data])

  return useMemo(() => {
    const index = getCatalogIndexSync()
    if (!data || !index) return { model: null, entry: null }
    return { model: findExercise3d({ id, name }, data, index), entry: findCatalogEntry({ id, name }, index) }
  }, [data, id, name])
}
