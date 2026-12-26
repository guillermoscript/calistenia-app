import Reanimated, { useAnimatedStyle } from 'react-native-reanimated'
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'

// Espaciador que crece con el teclado (camino Reanimated de RNKC). Colocado al fondo
// de una columna flex, empuja el contenido hacia arriba: para pantallas con la entrada
// de texto al pie (chat, despensa). Para formularios usa `FormScrollView`.
// offset: alto ya cubierto por SafeArea (insets.bottom) para no compensar doble.
export function KeyboardSpacer({ offset = 0 }: { offset?: number }) {
  const { height } = useReanimatedKeyboardAnimation() // 0 → -keyboardHeight al abrir
  const style = useAnimatedStyle(() => ({
    height: Math.max(0, -height.value - offset),
  }))
  return <Reanimated.View style={style} />
}
