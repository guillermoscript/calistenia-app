# Revisión de técnica con cámara — primera versión

Estado: propuesta. Existe una prueba de concepto de flexiones en `/lab/form-check` (`apps/web/src/pages/FormCheckLabPage.tsx`, lógica en `packages/core/lib/pushup-form.ts`).

## Objetivo

Que quien entrena pueda grabar una serie y saber, con números que pueda comprobar, si la hizo bien: cuántas repeticiones, si llegó a la profundidad, si mantuvo la línea del cuerpo. Es una ayuda orientativa, no un entrenador ni consejo médico.

## Alcance de la primera versión

Cuatro ejercicios, grabados de lado o de frente según el caso, con el cuerpo entero a la vista:

| Ejercicio | Qué se mide | Cámara |
|---|---|---|
| Sentadilla | repeticiones, profundidad (ángulo de rodilla), simetría | de lado, a la altura de la cadera, a 2–3 m |
| Flexión | repeticiones, profundidad (ángulo de codo), línea de cadera | de lado, a ras de suelo, a 2 m o más |
| Dominada | repeticiones, extensión completa, barbilla sobre la barra, balanceo (kipping) | de frente o en diagonal, a media altura, cuerpo entero |
| Plancha | tiempo mantenido, línea de cadera | de lado |

Fuera de alcance (no hay datos que respalden que funcione de forma fiable): vertical, planche, front lever, anillas, y cualquier juicio fino de la línea del cuerpo. Para esos ejercicios, como mucho, detectar «está invertido» y el tiempo de mantenimiento, en una fase posterior y con clips propios.

## Qué se ha investigado (y qué no está verificado)

- La estimación de pose en móvil es una tecnología común; contar repeticiones por ángulos de articulaciones funciona.
- Juzgar la técnica pasando el vídeo a un modelo multimodal (Gemini, GPT, Claude) no es fiable: un estudio de abril 2026 (arXiv 2604.08294, solo leído el resumen) lo sitúa apenas por encima del azar y con tendencia a decir «correcto». Por eso el modelo de lenguaje no juzga.
- Con MediaPipe, el ángulo de rodilla en sentadilla de lado tiene un error de unos 4–7° y tiende a leer menos de lo real (preprint, sin revisión por pares). Los umbrales deben llevar margen.
- No hay ningún estudio publicado de validación para flexiones o dominadas con una sola cámara, ni referencia para ejercicios invertidos. Los umbrales de este documento son valores iniciales que hay que calibrar con clips propios.
- Los conjuntos de datos públicos de calidad de ejercicio (Fitness-AQA, QEVD) son de uso no comercial: no sirven para entrenar un modelo en producción.
- Las apps de calistenia que prometen puntuar habilidades estáticas no publican método ni validación.

## Cómo funciona

1. **Pose en el dispositivo.** MediaPipe Pose Landmarker (33 puntos, Apache-2.0) extrae los puntos del cuerpo del vídeo. En web corre en el navegador; el vídeo no se sube.
2. **Reglas deterministas** (en `packages/core/lib`, compartidas por web y nativo): suavizado, ángulos, máquina de estados para contar repeticiones, comprobaciones por ejercicio, avisos de encuadre. Salida: un objeto de números y avisos, sin texto libre.
3. **Texto de ayuda.** Una plantilla traducida (es/en) convierte los avisos en frases. En una fase posterior, un modelo de lenguaje puede redactar y priorizar a partir **solo de las métricas** (nunca del vídeo), pasando por `mcp-server`. Si falla, se muestran las plantillas.

Sin Gemini ni servidor propio de pose en la primera versión: a 1k–10k análisis al mes los costes estimados por la investigación (≈0,003–0,015 USD por vídeo de 30 s con Gemini; ≈0,0004 USD con pose en CPU de Modal) son marginales, pero el valor de servir pose desde servidor solo aparece si MediaPipe falla con poses invertidas.

## Reglas iniciales por ejercicio (a calibrar)

Todas las comprobaciones se hacen sobre ángulos suavizados y solo con fotogramas en los que los puntos usados tienen visibilidad ≥ 0,5.

**Flexión** (ya implementada en la prueba de concepto)
- Repetición: el codo baja de 140° tras estar por encima de 155° y vuelve a 155°. Se ignora un descenso que no baja de 125°.
- Profundidad completa: ángulo mínimo ≤ 100° (margen sobre los 90° por la lectura baja de MediaPipe).
- Cadera: desplazamiento respecto a la línea hombro–tobillo > 7 % de su longitud → «hundida» (+) o «subida» (−).

**Sentadilla**
- Repetición: rodilla de ≥ 160° a ≤ 140° y vuelta.
- Profundidad: ángulo mínimo de rodilla ≤ 100° (margen sobre 90°). Alternativa a evaluar: cadera por debajo de la rodilla.
- Simetría: diferencia izquierda–derecha del ángulo mínimo > 15° solo si se graba de frente.

**Dominada**
- Repetición: codo de ≥ 160° (extensión) a ≤ 90° y vuelta.
- Barbilla sobre la barra: la nariz por encima de la línea de la barra, que el usuario marca una vez en el primer fotograma. Es la parte más débil: la barra tapa las manos y la diferencia son pocos píxeles.
- Balanceo: oscilación horizontal de la cadera > umbral por definir; solo aviso informativo, sin clasificar «estricta» o «kipping» hasta validarlo.

**Plancha**
- Tiempo: segundos consecutivos con la cadera dentro de ±7 % de la línea hombro–tobillo.
- Solo se marcan desviaciones grandes: un error de pocos grados es comparable a lo que se quiere detectar.

**Avisos de encuadre (todos los ejercicios):** pocos fotogramas útiles (< 60 %), vista que no es lateral cuando hace falta, ninguna repetición detectada. Se piden también ropa ajustada y el cuerpo completo a la vista.

## Experiencia

- Punto de entrada: botón «Revisar mi técnica» en el ejercicio de la sesión (`apps/web/src/components/session/ExerciseScreen.tsx`, `apps/mobile/src/components/SessionView.tsx`) y en el detalle del ejercicio, solo en los cuatro ejercicios admitidos.
- Antes de grabar o subir: pantalla con la colocación de la cámara para ese ejercicio.
- Resultado: repeticiones, profundidad por repetición, avisos, gráfica del ángulo, y la frase «Orientativo, no sustituye a un entrenador».
- Las repeticiones contadas pueden precargar el registro de la serie, que el usuario confirma o corrige; no se guardan sin confirmar.
- Web primero (subida de un vídeo grabado). Móvil: grabar con `expo-image-picker` y analizar el archivo después, sin cámara en tiempo real, para no depender de `react-native-vision-camera` ni de un dev client.

## Datos y privacidad

- Por defecto no se almacena ni se sube el vídeo. Se guarda como mucho el resultado (recuento, ángulos mínimos, avisos) asociado a la serie, si el usuario lo acepta.
- Si en el futuro se envían imágenes o vídeo a un proveedor de IA, hace falta consentimiento explícito y actualizar `apps/web/src/pages/LegalPage.tsx`, que hoy solo menciona fotos de comidas.
- La función no debe hacer afirmaciones de salud ni de riesgo de lesión.

## Dónde va el código

- `packages/core/lib/`: `pose-math.ts` (ángulos, suavizado, mediana), una función de análisis por ejercicio (`pushup-form.ts` ya existe), con pruebas con esqueletos sintéticos como las actuales. Hay que extraer lo común de `pushup-form.ts` al añadir el segundo ejercicio.
- `apps/web`: extractor de pose (importación dinámica de `@mediapipe/tasks-vision`, ya añadido), página de revisión y entrada en la sesión.
- `apps/mobile`: selección/grabación de vídeo y análisis del archivo (módulo de pose nativo a decidir, ver preguntas abiertas).
- Textos: claves en `packages/core/locales/{es,en}/translation.json`.

## Plan por fases

1. **Validar con datos propios (antes de construir más).** Reunir unos 30 clips por ejercicio, con distintos usuarios, ropa, luz y ángulos, etiquetados a mano (repeticiones reales, profundidad sí/no). Medir contra las reglas. Criterio de paso propuesto: recuento exacto en ≥ 90 % de los clips y acuerdo de profundidad ≥ 85 % con la etiqueta humana. Estos criterios son una propuesta, no vienen de la literatura.
2. **Web, cuatro ejercicios,** sin modelo de lenguaje, con plantillas de texto.
3. **Móvil** con vídeo grabado, tras decidir el módulo de pose.
4. **Texto con modelo de lenguaje** sobre las métricas, con límites de uso como los de `mcp-server`.
5. **Posible acceso premium** (hoy no hay puertas de funcionalidad en el cliente; sería trabajo nuevo).
6. **Ejercicios invertidos,** solo si los clips propios y un modelo mejor (p. ej. RTMPose, Apache-2.0) lo justifican.

Estimación orientativa de la investigación: 2–3 semanas para web con cuatro ejercicios, 4–6 semanas con móvil. No es un compromiso.

## Riesgos

- **Falsos positivos y negativos** que desmotiven o den falsa seguridad. Mitigación: solo avisar de desviaciones grandes, mostrar siempre el número y la incertidumbre.
- **Encuadre.** La mayor fuente de error es el ángulo de la cámara y que el cuerpo salga incompleto. Mitigación: guía de colocación y rechazo del análisis cuando la visibilidad es baja.
- **Rendimiento en gama baja** y diferencias de navegador (Safari en iOS sin verificar).
- **Licencias.** Evitar YOLO-pose (AGPL) y Sapiens (no comercial); usar MediaPipe o RTMPose (Apache-2.0).
- **Dependencias de CDN.** Resuelto: el WASM (lo emite `apps/web/mediapipe-assets.mjs` desde `node_modules` a `/mediapipe/wasm/`) y el modelo (`apps/web/public/mediapipe/pose_landmarker_full.task`, 9,4 MB, descargado de Google Storage una vez) se sirven desde nuestro origen y el service worker los cachea al primer uso. Al actualizar `@mediapipe/tasks-vision` hay que revisar el modelo. Comprobado: el build los emite, quedan fuera del precache y el servidor de desarrollo los sirve con el tipo correcto; **no se ha ejecutado un análisis completo con esas URLs**.

## Preguntas abiertas

- ¿Cómo se integra la pose en móvil: módulo nativo propio, un plugin comunitario de VisionCamera (atados a v4, sin confirmar con v5), o una web embebida?
- ¿La dominada se marca la barra a mano o se detecta?
- ¿Se incluye una cuenta de uso gratuito (p. ej. N análisis al mes) o va dentro de premium?
- ¿Se quiere el modelo de lenguaje en la primera versión, o solo plantillas?

## Verificación

- Pruebas unitarias con esqueletos sintéticos por ejercicio (recuento, profundidad, cadera, avisos, vídeo vacío, visibilidad baja).
- Evaluación con clips reales etiquetados (fase 1): matriz de confusión y casos fallidos documentados antes de publicar.
- Prueba manual en navegador de escritorio y móvil, incluido Safari iOS.
- Tipos de core, web y nativo; lint; compilación web.

La prueba de concepto de flexiones tiene 13 pruebas unitarias y comprueba tipos, pero no se ha ejecutado todavía sobre un vídeo real.

## Estado de la sentadilla (octubre 2026)

Implementada en `packages/core/lib/squat-form.ts` sobre lo común extraído a `pose-math.ts`; `form-check.ts` expone `analyzeForm(kind, …)` para que el panel web sirva a flexión y sentadilla. Ejercicios admitidos: `squat`, `bodyweight_squat`, `squat_pause`.

- Mide repeticiones y profundidad (rodilla ≤ 100° = completa; subida 160°, bajada 140°). No mide simetría ni inclinación del tronco.
- Rechaza el análisis si el cuerpo no está de pie o se graba de frente (anchura de hombros / torso > 0,6).
- **Sin validar con vídeos reales.** Solo hay pruebas con esqueletos sintéticos. Los umbrales (incluido el 0,6 de vista frontal y el 0,75 de verticalidad) son valores iniciales.


## Estado de la plancha (octubre 2026)

Implementada en `packages/core/lib/plank-form.ts` (id `plank`; no cubre plancha lateral, hollow ni variantes dinámicas). Mide el tiempo seguido con la cadera a ±10 % de la línea hombro–tobillo (tramos de al menos 2 s, cortados por huecos del vídeo), el tramo más largo, el total en línea y qué parte del tiempo en posición de plancha la cadera estuvo baja o alta. Reutiliza el panel web; en la sesión no precarga el editor de repeticiones.

- **Sin validar con vídeos reales.** Solo esqueletos sintéticos. El umbral de cadera del 10 % es el mismo de la flexión, que ya está sin calibrar (ver arriba): en flexiones los puntos quedaron ligeramente por encima de la línea hombro–tobillo incluso con el cuerpo recto.
- No distingue plancha con antebrazos o con manos: ambas valen.
