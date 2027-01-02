# Clips 3D propios

El paquete MIT [talktofit-3d-exercises](https://github.com/cihataykas/talktofit-3d-exercises) no trae
calistenia avanzada: ni levers, ni planches, ni pinos, ni la mayoría de los estiramientos de nuestros
programas. `z_calistenia.py` los define con su mismo motor, así que comparten cuerpo, reproductor,
músculos pintados y errores comunes.

Cada línea es un ejercicio: poses clave, tiempos, qué agarran las manos y sus errores. Nada sale de un
vídeo ni de captura de movimiento. Cómo se escribe una pose: `motions/README.md` y `flow.py` del clon.

```bash
git clone https://github.com/cihataykas/talktofit-3d-exercises <clon>   # hecho con el commit 45de7f1 (v2.7.1)
python3 -m venv <venv> && <venv>/bin/pip install numpy numba

# GOOD=1 construye solo la forma buena (segundos); sin él, también los errores
<venv>/bin/python seeds/exercise-3d/motions/make.py <clon> [id…]

# después: asignarlos en review.txt, traducir los errores nuevos en labels.es.json y
node scripts/build-exercise-3d.mjs <clon>
node scripts/render-exercise-3d-posters.mjs <id…>
```

Para rehacer un clip ya publicado, borra antes su `.bin` de `apps/web/public/exercise-3d/clips/`:
el script conserva los que ya existen.

Avisos del constructor: `REACH` una mano no llega (mm), `FLOOR` algo atraviesa el suelo, `JERK` un tirón,
`INTO` el cuerpo se mete en sí mismo. `WRIST` cerca de 90° es normal con la palma en el suelo.
Mira siempre el clip antes de publicarlo: un número limpio no garantiza una postura correcta.
