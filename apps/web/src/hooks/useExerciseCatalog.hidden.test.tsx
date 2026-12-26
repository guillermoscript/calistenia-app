import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { loadCatalogIndex } from '@calistenia/core/lib/catalogIndex'
import { useCatalogExerciseList, useExerciseCatalog } from '@calistenia/core/hooks/useExerciseCatalog'

vi.mock('@calistenia/core/lib/pocketbase', () => ({ pb: {}, isPocketBaseAvailable: async () => false }))

it('una copia oculta no se ofrece, pero sigue poniendo nombre al historial', async () => {
  await loadCatalogIndex() // 2,6 MB: que no cuente en la espera de abajo
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const { result } = renderHook(() => ({ list: useCatalogExerciseList(), names: useExerciseCatalog() }), { wrapper })
  await waitFor(() => expect(result.current.list.loading).toBe(false))

  const offered = new Set(result.current.list.exercises.map(e => e.slug))
  expect(offered.has('dumbbell_arnold_press')).toBe(true)
  expect(offered.has('dumbbell_arnold_press_v_2')).toBe(false)
  expect(offered.has('muscle_up')).toBe(false)
  expect(result.current.names.dumbbell_arnold_press_v_2.name).toBeTruthy()
  expect(result.current.names.muscle_up.name).toBeTruthy()
})
