/** Anillo de progreso SVG (calorías del día, ayuno en curso). */
import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { useThemeColors } from '@/lib/theme'

const STROKE_WIDTH = 12

const AnimatedCircle = Animated.createAnimatedComponent(Circle as any)

interface ProgressRingProps {
  /** 0–1; lo que pase de 1 se pinta lleno. */
  progress: number
  size: number
  color?: string
  children?: ReactNode
}

export default function ProgressRing({ progress, size, color, children }: ProgressRingProps) {
  const colors = useThemeColors()
  const radius = (size - STROKE_WIDTH) / 2
  const circumference = 2 * Math.PI * radius
  const fill = Math.max(0, Math.min(progress, 1))
  const offset = circumference * (1 - fill)
  const animOffset = useRef(new Animated.Value(circumference)).current

  useEffect(() => {
    Animated.timing(animOffset, {
      toValue: offset,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [animOffset, offset])

  return (
    <View className="items-center justify-center" style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={colors.border} strokeWidth={STROKE_WIDTH} />
        {/* Con 0 no se pinta: el extremo redondeado dejaría un punto suelto. */}
        {fill > 0 && (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color ?? colors.lime}
            strokeWidth={STROKE_WIDTH}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={animOffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        )}
      </Svg>
      <View className="absolute inset-0 items-center justify-center">{children}</View>
    </View>
  )
}
