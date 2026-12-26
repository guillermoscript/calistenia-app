import type { ComponentProps, ReactNode, Ref } from 'react'
import type { ScrollView } from 'react-native'
import { cssInterop } from 'nativewind'
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
  type KeyboardAwareScrollViewRef,
} from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

cssInterop(KeyboardAwareScrollView, {
  className: 'style',
  contentContainerClassName: 'contentContainerStyle',
})

type FormScrollViewProps = Omit<ComponentProps<typeof KeyboardAwareScrollView>, 'ref'> & {
  ref?: Ref<ScrollView>
}

/**
 * ScrollView para cualquier pantalla con campos de texto: al abrir el teclado (o
 * al pasar de un campo a otro) desplaza el contenido hasta dejar a la vista el
 * campo enfocado, y deja sitio para llegar con el dedo hasta el final.
 *
 * No lo metas dentro de un `KeyboardAvoidingView`: compensarían el teclado dos
 * veces. Con edge-to-edge (Android 15+) la ventana ya no se encoge sola, así que
 * un `ScrollView` normal deja los campos de abajo tapados.
 *
 * Sirve igual dentro de un `<Modal>`. NO metas ahí otro `KeyboardProvider`: el de
 * `_layout.tsx` ya se engancha a la ventana del modal, y con dos el segundo pisa
 * el aviso de cierre del primero, que se queda en pausa y deja el teclado tapando
 * campos en TODA la app hasta reiniciarla.
 *
 * `bottomOffset`: aire entre el cursor y el teclado. Súbelo si debajo hay un botón
 * que debe verse también (con `FormFooter`, usa `FORM_FOOTER_OFFSET`).
 */
export function FormScrollView({ ref, bottomOffset = 24, ...props }: FormScrollViewProps) {
  return (
    <KeyboardAwareScrollView
      ref={ref as Ref<KeyboardAwareScrollViewRef>}
      bottomOffset={bottomOffset}
      keyboardShouldPersistTaps="handled"
      {...props}
    />
  )
}

/** `bottomOffset` para un `FormScrollView` que lleva un `FormFooter` debajo. */
export const FORM_FOOTER_OFFSET = 96

/**
 * Pie fijo bajo un `FormScrollView` (Atrás/Siguiente, Guardar…): sube pegado al
 * teclado. Va dentro de un `SafeAreaView` con borde inferior; el inset se
 * descuenta porque el teclado ya lo cubre. El hijo necesita fondo opaco.
 */
export function FormFooter({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return <KeyboardStickyView offset={{ opened: insets.bottom }}>{children}</KeyboardStickyView>
}
