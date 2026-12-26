/// <reference path="../pb_data/types.d.ts" />

/**
 * Copias del catálogo ocultas y textos corregidos en `exercises_catalog`.
 *
 * El catálogo empaquetado (`packages/core/data/exercise-catalog.json`) ya trae estos cambios, pero
 * PB guarda su propia copia de las filas y corregir el JSON no la reescribe.
 *
 * 1. ESTADO `hidden`. `listRule` solo enseña `official` y `promoted`, así que una fila `hidden` deja
 *    de salir en listas y buscadores, también en las versiones ya instaladas. `viewRule` se amplía
 *    para que un reto o un programa que ya apunte a ella la siga abriendo por id. No se borra nada.
 *
 * 2. HIDE: las copias de `seeds/exercise-duplicates.json`. Una copia solo se oculta si la ficha que
 *    se queda existe en PB y está visible: PB es un espejo parcial y, por ejemplo, su único
 *    «Muscle-up» es la fila `muscle-up`, que en la app es la copia. Sin la guarda desaparecería.
 *
 * 3. TEXTS: nombres, explicaciones, músculos, notas, categorías y vídeos que describían otro ejercicio. Cada idioma se
 *    cambia solo si está vacío o si conserva el valor anterior: lo editado a mano en PB no se pisa.
 *
 * SQL crudo y no `save()` por fila para no disparar los hooks de la colección. Las filas que no
 * existen se saltan sin error, y repetir la migración no cambia nada.
 */

// copy/keep: los slugs con los que PB puede tener la fila (id del catálogo o slug del seed).
const HIDE = [
  {"copy":["lever_seated_crunch_v_2"],"keep":["lever_seated_crunch"]},
  {"copy":["sit_up_v_2"],"keep":["sit_up","sit-up"]},
  {"copy":["barbell_sitted_alternate_leg_raise_female"],"keep":["barbell_sitted_alternate_leg_raise"]},
  {"copy":["twisted_leg_raise_female"],"keep":["twisted_leg_raise"]},
  {"copy":["mountain_climbers_2","mountain-climbers"],"keep":["mountain_climbers","mountain-climbers-cardio"]},
  {"copy":["weighted_russian_twist_v_2"],"keep":["weighted_russian_twist"]},
  {"copy":["inchworm_v_2"],"keep":["inchworm"]},
  {"copy":["sled_45_leg_press_back_pov"],"keep":["sled_45_leg_press"]},
  {"copy":["skater_jumps","skater-jumps"],"keep":["skaters","skater-jumps-cardio"]},
  {"copy":["tuck_jumps_2","tuck-jumps"],"keep":["tuck_jumps","tuck-jumps-cardio"]},
  {"copy":["barbell_full_squat_side_pov"],"keep":["barbell_full_squat"]},
  {"copy":["barbell_full_squat_back_pov"],"keep":["barbell_full_squat"]},
  {"copy":["jump_squat_v_2"],"keep":["jump_squat","jump-squat"]},
  {"copy":["barbell_side_split_squat_v_2"],"keep":["barbell_side_split_squat"]},
  {"copy":["barbell_rear_lunge_v_2"],"keep":["barbell_rear_lunge"]},
  {"copy":["barbell_wrist_curl_v_2"],"keep":["barbell_wrist_curl"]},
  {"copy":["dumbbell_incline_curl_v_2"],"keep":["dumbbell_incline_curl"]},
  {"copy":["dumbbell_hammer_curl_v_2"],"keep":["dumbbell_hammer_curl"]},
  {"copy":["dumbbell_cross_body_hammer_curl_v_2"],"keep":["dumbbell_cross_body_hammer_curl"]},
  {"copy":["lever_preacher_curl_v_2"],"keep":["lever_preacher_curl"]},
  {"copy":["dumbbell_decline_shrug_v_2"],"keep":["dumbbell_decline_shrug"]},
  {"copy":["lever_gripless_shrug_v_2"],"keep":["lever_gripless_shrug"]},
  {"copy":["muscle_up","muscle-up"],"keep":["muscleup_real"]},
  {"copy":["inverted_row_v_2"],"keep":["inverted_row"]},
  {"copy":["dumbbell_front_raise_v_2"],"keep":["dumbbell_front_raise"]},
  {"copy":["dumbbell_seated_lateral_raise_v_2"],"keep":["dumbbell_seated_lateral_raise"]},
  {"copy":["push_up_wall_v_2"],"keep":["push_up_wall"]},
  {"copy":["dumbbell_lying_one_arm_press_v_2"],"keep":["dumbbell_lying_one_arm_press"]},
  {"copy":["dumbbell_arnold_press_v_2"],"keep":["dumbbell_arnold_press"]},
  {"copy":["dumbbell_cuban_press_v_2"],"keep":["dumbbell_cuban_press"]},
  {"copy":["dumbbell_one_arm_shoulder_press_v_2"],"keep":["dumbbell_one_arm_shoulder_press"]},
  {"copy":["lever_shoulder_press_v_2"],"keep":["lever_shoulder_press"]},
  {"copy":["lever_shoulder_press_v_3"],"keep":["lever_shoulder_press"]},
  {"copy":["lever_incline_chest_press_v_2"],"keep":["lever_incline_chest_press"]},
  {"copy":["barbell_upright_row_v_2"],"keep":["barbell_upright_row"]},
  {"copy":["barbell_upright_row_v_3"],"keep":["barbell_upright_row"]},
  {"copy":["dumbbell_upright_row_back_pov"],"keep":["dumbbell_upright_row"]},
  {"copy":["front_lever_row_skill","front-lever-row-skill"],"keep":["front_lever_row","front-lever-row"]},
  {"copy":["star_jump_male"],"keep":["star_jumps","star-jumps"]},
  {"copy":["sled_45_leg_press_side_pov"],"keep":["sled_45_leg_press"]},
  {"copy":["t_bar_row"],"keep":["inverted_row"]},
  {"copy":["dumbbells_seated_triceps_extension"],"keep":["dumbbell_seated_triceps_extension"]},
  {"copy":["barbell_standing_leg_calf_raise"],"keep":["barbell_standing_calf_raise"]},
  {"copy":["barbell_revers_wrist_curl_v_2"],"keep":["barbell_reverse_wrist_curl"]},
  {"copy":["cable_forward_raise"],"keep":["cable_front_raise"]},
  {"copy":["cable_front_shoulder_raise"],"keep":["cable_front_raise"]},
  {"copy":["barbell_incline_reverse_grip_press"],"keep":["barbell_reverse_grip_incline_bench_press"]},
  {"copy":["run_equipment"],"keep":["run"]},
  {"copy":["push_up_on_bosu_ball"],"keep":["push_up_bosu_ball"]},
  {"copy":["reverse_bar_curl"],"keep":["dumbbell_preacher_curl"]},
  {"copy":["dumbbell_raise"],"keep":["dumbbell_lateral_raise"]},
  {"copy":["weighted_front_raise"],"keep":["dumbbell_front_raise"]},
  {"copy":["wheel_rollerout"],"keep":["ab_wheel_rollout","ab-wheel-rollout"]},
  {"copy":["standing_wheel_rollerout"],"keep":["standing_ab_wheel_rollout","standing-ab-wheel-rollout"]},
  {"copy":["hip_raise_lying"],"keep":["lying_leg_raise","lying-leg-raise"]},
  {"copy":["band_horizontal_pallof_press"],"keep":["pallof_press","pallof-press"]},
  {"copy":["shoulder_tap"],"keep":["plank_shoulder","shoulder-tap-plank"]},
  {"copy":["hyperextension_on_bench"],"keep":["hyperextension"]},
  {"copy":["reverse_hyper_on_flat_bench"],"keep":["reverse_hyper","reverse-hyper"]},
  {"copy":["calf_raises_bilateral","calf-raises-bilateral"],"keep":["calf_raise"]},
  {"copy":["bodyweight_standing_calf_raise"],"keep":["calf_raise"]},
  {"copy":["bent_high_pulls"],"keep":["barbell_good_morning"]},
  {"copy":["nordic_curl_negatives","nordic-curl-negatives"],"keep":["nordic_curl"]},
  {"copy":["pistol_squat_assisted","pistol-squat-assisted"],"keep":["pistol_prog"]},
  {"copy":["kettlebell_goblet_squat"],"keep":["goblet_squat","goblet-squat"]},
  {"copy":["quads"],"keep":["bodyweight_squat","bodyweight-squat"]},
  {"copy":["cossack_squat_mobility","cossack-squat-mobility"],"keep":["cossack_squat","cossack-squat"]},
  {"copy":["world_greatest_stretch"],"keep":["worlds_stretch","worlds-greatest-stretch"]},
  {"copy":["jefferson_curl_weighted","jefferson-curl-weighted"],"keep":["jefferson_adv"]},
  {"copy":["assisted_lying_gluteus_and_piriformis_stretch"],"keep":["assisted_lying_glutes_stretch"]},
  {"copy":["leg_curls_laying"],"keep":["chinup","chin-up"]},
  {"copy":["reverse_grip_pull_up"],"keep":["chinup","chin-up"]},
  {"copy":["l_pull_up"],"keep":["lsit_pullup","l-sit-pull-up"]},
  {"copy":["weighted_muscle_up_on_bar"],"keep":["weighted_muscle_up","weighted-muscle-up"]},
  {"copy":["wall_handstand_back_to_wall","wall-handstand-back-to-wall"],"keep":["handstand_wall"]},
  {"copy":["leg_raises_pull_up_bar"],"keep":["one_arm_actual","one-arm-push-up"]},
  {"copy":["single_arm_push_up"],"keep":["one_arm_actual","one-arm-push-up"]},
  {"copy":["wide_hand_push_up"],"keep":["wide_pushup","wide-push-up"]},
  {"copy":["facepull"],"keep":["cable_seated_row"]},
  {"copy":["lever_t_bar_reverse_grip_row"],"keep":["lever_reverse_t_bar_row"]},
  {"copy":["lever_reverse_grip_lateral_pulldown"],"keep":["reverse_grip_machine_lat_pulldown"]},
  {"copy":["bodyweight_standing_one_arm_row_with_towel"],"keep":["one_arm_towel_row"]},
  {"copy":["dumbbell_rear_delt_raise"],"keep":["dumbbell_rear_lateral_raise"]},
  {"copy":["biceps_curl_cable"],"keep":["cable_curl"]},
  {"copy":["dumbbell_standing_biceps_curl"],"keep":["dumbbell_biceps_curl"]},
  {"copy":["dumbbell_seated_bicep_curl"],"keep":["dumbbell_seated_curl"]},
  {"copy":["dumbbell_lying_supine_biceps_curl"],"keep":["dumbbell_lying_supine_curl"]},
  {"copy":["dumbbell_revers_grip_biceps_curl"],"keep":["dumbbell_standing_reverse_curl"]},
  {"copy":["dumbbell_biceps_curl_reverse"],"keep":["dumbbell_standing_reverse_curl"]},
  {"copy":["barbell_lying_triceps_extension"],"keep":["barbell_lying_triceps_extension_skull_crusher"]},
  {"copy":["barbell_lying_extension"],"keep":["barbell_lying_triceps_extension_skull_crusher"]},
  {"copy":["shoulder_shrug"],"keep":["cable_pushdown_with_rope_attachment"]},
  {"copy":["chin_up"],"keep":["cable_standing_one_arm_triceps_extension"]},
  {"copy":["dumbbell_standing_kickback"],"keep":["dumbbell_kickback"]},
]

const TEXTS = [
  {
    "slugs": [
      "janda_sit_up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca arriba con las rodillas flexionadas y los pies en el suelo. Clava los talones y tira de ellos hacia los glúteos sin mover los pies, para activar los isquios y los glúteos. Manteniendo esa tensión, sube el torso despacio con el abdomen. Baja con control sin perder la presión de los talones.",
          "en": "Lie on your back with your knees bent and your feet on the floor. Dig your heels in and pull them towards your glutes without moving your feet, to engage your hamstrings and glutes. Keeping that tension, slowly raise your torso with your abs. Lower under control without losing the heel pressure."
        }
      }
    }
  },
  {
    "slugs": [
      "negative_crunch"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Siéntate con las rodillas flexionadas y los pies en el suelo. Cruza los brazos sobre el pecho y mete el abdomen. Baja el torso hacia atrás muy despacio, vértebra a vértebra, durante 3 a 5 segundos. Al llegar abajo, ayúdate con las manos para volver a sentarte. Lo que cuenta es la bajada lenta.",
          "en": "Sit with your knees bent and your feet on the floor. Cross your arms over your chest and brace your abs. Lower your torso back very slowly, one vertebra at a time, for 3 to 5 seconds. At the bottom, use your hands to help you sit up again. The slow lowering is what counts."
        }
      }
    }
  },
  {
    "slugs": [
      "otis_up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca arriba con las rodillas flexionadas y sujeta un disco sobre el pecho. Sube el torso con el abdomen y, a la vez, empuja el disco hacia arriba. Termina sentado con los brazos estirados por encima de la cabeza. Baja el torso despacio mientras devuelves el disco al pecho.",
          "en": "Lie on your back with your knees bent and hold a weight plate on your chest. Raise your torso with your abs while pressing the plate up. Finish sitting tall with your arms straight overhead. Lower your torso slowly as you bring the plate back to your chest."
        }
      }
    }
  },
  {
    "slugs": [
      "cocoons"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca arriba con las piernas estiradas y los brazos extendidos por detrás de la cabeza. Lleva las rodillas al pecho mientras levantas la cadera y los hombros del suelo. Acerca los brazos hacia las rodillas y encógete como un capullo. Vuelve a estirarte despacio hasta la posición inicial.",
          "en": "Lie on your back with your legs straight and your arms stretched out behind your head. Bring your knees to your chest while lifting your hips and shoulders off the floor. Reach your arms towards your knees and curl up like a cocoon. Slowly stretch back out to the starting position."
        }
      }
    }
  },
  {
    "slugs": [
      "incline_plank_with_alternate_floor_touch"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Realizar el crunch sobre una bola aumenta el rango de movimiento, permitiendo un mayor estiramiento y contracción del abdomen, además de activar los músculos estabilizadores del core para mantener el equilibrio.Instrucciones:Apoya la parte baja y media de tu espalda sobre la bola, con los pies firmes en el suelo y las rodillas flexionadas a 90 grados. Coloca las manos a los lados de la cabeza (sin jalar el cuello) o cruzadas sobre el pecho.Contrae el abdomen para elevar tus hombros y la parte alta de la espalda. Haz una pausa en la cima y baja de forma controlada. La clave es mantener la bola lo más estable posible durante todo el movimiento.",
          "en": ""
        },
        "to": {
          "es": "Apoya la zona lumbar en la pelota, con los pies firmes en el suelo y las rodillas a 90 grados. Coloca las manos junto a las sienes, sin tirar del cuello. Contrae el abdomen y eleva los hombros mientras exhalas. Haz una pausa y baja despacio hasta notar el estiramiento, sin que la pelota se mueva.",
          "en": "Lie with your lower back on the stability ball and your feet firm on the floor. Place your hands beside your temples without pulling your neck. Curl your chest up by squeezing your abs as you breathe out. Lower slowly until you feel the stretch."
        }
      },
      "youtube": {
        "from": "Incline Plank With Alternate Floor Touch exercise tutorial",
        "to": "stability ball crunch exercise tutorial"
      },
      "muscles": {
        "from": {
          "es": "Core, Oblicuos",
          "en": "Core, Oblicuos"
        },
        "to": {
          "es": "Abdominales, Oblicuos",
          "en": "Abs, Obliques"
        }
      },
      "note": {
        "from": {
          "es": "Realizar el crunch sobre una bola aumenta el rango de movimiento, permitiendo un mayor estiramiento y contracción del abdomen, además de activar los músculos estabilizadores del core para mantener el equilibrio.Instrucciones:Apoya la parte baja y media de tu espalda sobre la bola, con los pies firme",
          "en": ""
        },
        "to": {
          "es": "",
          "en": ""
        }
      }
    }
  },
  {
    "slugs": [
      "quarter_sit_up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca arriba con las rodillas flexionadas y los pies en el suelo. Coloca las manos detrás de la cabeza sin tirar del cuello. Aprieta el abdomen y despega solo la cabeza y los omóplatos del suelo. La zona lumbar se queda apoyada. Aguanta un instante arriba y baja despacio.",
          "en": "Lie on your back with your knees bent and your feet on the floor. Place your hands behind your head without pulling on your neck. Tighten your abs and lift only your head and shoulder blades off the floor. Keep your lower back on the floor. Hold briefly at the top and lower slowly."
        }
      }
    }
  },
  {
    "slugs": [
      "biceps_curl_cable"
    ],
    "fields": {
      "youtube": {
        "from": "Sit-ups exercise tutorial",
        "to": "cable biceps curl exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Párate a uno o dos pasos de una polea en su posición más baja y sujeta la barra o el agarre con las palmas hacia arriba (agarre supino).Manteniendo los codos fijos a los costados de tu cuerpo, sube el peso con un movimiento relativamente rápido y potente, contrayendo el bíceps en la parte alta. La clave del ejercicio está en la bajada: regresa a la posición inicial de forma lenta y controlada, resistiendo la tensión constante del cable.",
          "en": "Stand around 30 - 40cm away from the cable, the feet are firmly on the floor. Take the bar and lift the weight with a fast movements. Lower the weight as with the dumbbell curls slowly and controlled."
        },
        "to": {
          "es": "Colócate a uno o dos pasos de una polea baja y sujeta la barra con las palmas hacia arriba. Pega los codos a los costados. Sube la barra hacia los hombros contrayendo el bíceps, sin balancear el cuerpo. Baja despacio hasta estirar casi por completo los brazos.",
          "en": "Stand one or two steps from a low pulley and hold the bar with your palms facing up. Keep your elbows against your sides. Curl the bar towards your shoulders by squeezing your biceps, without swinging your body. Lower slowly until your arms are almost straight."
        }
      },
      "muscles": {
        "from": {
          "es": "Core, Oblicuos",
          "en": "Core, Oblicuos"
        },
        "to": {
          "es": "Bíceps, Antebrazos",
          "en": "Biceps, Forearms"
        }
      },
      "note": {
        "from": {
          "es": "Párate a uno o dos pasos de una polea en su posición más baja y sujeta la barra o el agarre con las palmas hacia arriba (agarre supino).Manteniendo los codos fijos a los costados de tu cuerpo, sube el peso con un movimiento relativamente rápido y potente, contrayendo el bíceps en la parte alta. La c",
          "en": "Stand around 30 - 40cm away from the cable, the feet are firmly on the floor. Take the bar and lift the weight with a fast movements. Lower the weight as with the dumbbell curls slowly and controlled."
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "core",
        "to": "pull"
      }
    }
  },
  {
    "slugs": [
      "curl_up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca arriba con una rodilla flexionada y la otra pierna estirada. Pon las manos debajo de la zona lumbar para conservar su curva natural. Mete el abdomen y levanta la cabeza y los hombros solo unos centímetros, sin doblar el cuello. Aguanta unos segundos respirando y baja despacio. Cambia de pierna a mitad de las repeticiones.",
          "en": "Lie on your back with one knee bent and the other leg straight. Place your hands under your lower back to keep its natural curve. Brace your abs and lift your head and shoulders just a few centimetres, without bending your neck. Hold for a few seconds while breathing, then lower slowly. Switch legs halfway through the reps."
        }
      }
    }
  },
  {
    "slugs": [
      "leg_curls_laying"
    ],
    "fields": {
      "youtube": {
        "from": "Leg Curls (laying) exercise tutorial",
        "to": "chin-up exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Ejercicio en barra de dominadas para fortalecer la musculatura relacionada con el tirón: dorsales. En menor medida se trabajan los bíceps",
          "en": "The chin-up (also known as a chin or chinup) is a strength training exercise. People frequently do this exercise with the intention of strengthening muscles such as the latissimus dorsi and biceps, which extend the shoulder and flex the elbow, respectively. In this maneuver, the palms are faced towards the body. It is a form of pull-up in which the range of motion is established in relation to a person's chin."
        },
        "to": {
          "es": "Cuélgate de la barra con las palmas hacia ti y las manos al ancho de los hombros. Baja los hombros y aprieta el abdomen. Tira llevando los codos hacia las costillas hasta que la barbilla pase la barra. Baja con control hasta estirar los brazos.",
          "en": "Hang from the bar with your palms facing you and your hands shoulder-width apart. Pull your shoulders down and brace your abs. Pull by driving your elbows towards your ribs until your chin clears the bar. Lower with control until your arms are straight."
        }
      },
      "muscles": {
        "from": {
          "es": "Core",
          "en": "Core"
        },
        "to": {
          "es": "Dorsales, Bíceps, Antebrazos",
          "en": "Lats, Biceps, Forearms"
        }
      },
      "note": {
        "from": {
          "es": "Ejercicio en barra de dominadas para fortalecer la musculatura relacionada con el tirón: dorsales. En menor medida se trabajan los bíceps",
          "en": "The chin-up (also known as a chin or chinup) is a strength training exercise. People frequently do this exercise with the intention of strengthening muscles such as the latissimus dorsi and biceps, which extend the shoulder and flex the elbow, respectively. In this maneuver, the palms are faced towa"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "core",
        "to": "pull"
      }
    }
  },
  {
    "slugs": [
      "rear_delt_raises"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Este ejercicio de aislamiento es excelente para lograr una fuerte contracción y estiramiento en los músculos pectorales, enfocándose en la parte interna del pecho.\n\nInstruccionesPosición: En una estación de poleas, ajusta ambas poleas a una posición alta. Toma un agarre en cada mano, da un paso al frente para generar tensión y mantén el torso ligeramente inclinado hacia adelante.Movimiento: Con una ligera pero constante flexión en los codos, junta las manos al frente y abajo de tu cuerpo en un movimiento de arco amplio, como si estuvieras abrazando un árbol.Contracción: Aprieta el pecho con fuerza en el punto de máxima contracción. Regresa de forma lenta y controlada a la posición inicial, sintiendo cómo se estira el pectoral.",
          "en": ""
        },
        "to": {
          "es": "Coloca las dos poleas altas y toma un agarre en cada mano. Da un paso al frente con los codos algo flexionados. Junta las manos delante del pecho en un arco amplio y aprieta un segundo. Abre los brazos despacio, sin que los hombros se vayan hacia atrás.",
          "en": "Set both pulleys high and take a handle in each hand. Step forward with a slight bend in your elbows. Bring your hands together in front of your chest in a wide arc and squeeze for a second. Open your arms slowly without letting your shoulders roll back."
        }
      },
      "youtube": {
        "from": "Rear Delt Raises exercise tutorial",
        "to": "cable chest fly exercise tutorial"
      },
      "muscles": {
        "from": {
          "es": "Trapecio",
          "en": "Trapecio"
        },
        "to": {
          "es": "Pecho, Hombros",
          "en": "Chest, Shoulders"
        }
      },
      "note": {
        "from": {
          "es": "Este ejercicio de aislamiento es excelente para lograr una fuerte contracción y estiramiento en los músculos pectorales, enfocándose en la parte interna del pecho.\n\nInstruccionesPosición: En una estación de poleas, ajusta ambas poleas a una posición alta. Toma un agarre en cada mano, da un paso al f",
          "en": ""
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "push"
      }
    }
  },
  {
    "slugs": [
      "reverse_bar_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Este ejercicio utiliza el banco Scott (o banco predicador) para aislar completamente el bíceps, eliminando cualquier impulso o ayuda de los hombros y la espalda. Usar mancuernas permite un movimiento más natural para la muñeca y un trabajo unilateral.\n\nInstruccionesPosición: Siéntate en el banco Scott y ajusta la altura para que la parte posterior de tu brazo (desde el codo hasta la axila) quede completamente apoyada sobre la almohadilla.Movimiento: Sostén una mancuerna con agarre supino (palma hacia arriba). Baja el peso de forma controlada hasta que tu brazo esté casi completamente extendido, sintiendo el estiramiento en el bíceps.Contracción: Sube la mancuerna en un arco, contrayendo el bíceps con fuerza en la parte alta del movimiento. Concéntrate en que la parte superior de tu brazo no se despegue de la almohadilla en ningún momento.",
          "en": ""
        },
        "to": {
          "es": "Siéntate en el banco Scott con la parte posterior de los brazos apoyada en la almohadilla. Sujeta una mancuerna en cada mano con las palmas hacia arriba. Flexiona los codos hasta acercar el peso a los hombros. Baja despacio hasta estirar casi por completo los brazos.",
          "en": "Sit at the preacher bench with the back of your arms on the pad. Hold a dumbbell in each hand with your palms up. Curl until the weights are close to your shoulders. Lower slowly until your arms are almost straight."
        }
      },
      "youtube": {
        "from": "Reverse Bar Curl exercise tutorial",
        "to": "dumbbell preacher curl exercise tutorial"
      },
      "muscles": {
        "from": {
          "es": "Biceps",
          "en": "Biceps"
        },
        "to": {
          "es": "Bíceps, Antebrazos",
          "en": "Biceps, Forearms"
        }
      },
      "note": {
        "from": {
          "es": "Este ejercicio utiliza el banco Scott (o banco predicador) para aislar completamente el bíceps, eliminando cualquier impulso o ayuda de los hombros y la espalda. Usar mancuernas permite un movimiento más natural para la muñeca y un trabajo unilateral.\n\nInstruccionesPosición: Siéntate en el banco Sco",
          "en": ""
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "pull"
      }
    }
  },
  {
    "slugs": [
      "lateral_raises"
    ],
    "fields": {
      "youtube": {
        "from": "Lateral Raises exercise tutorial",
        "to": "hack squat machine calf raise exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Este ejercicio permite aislar las pantorrillas (gemelos) con la estabilidad de la máquina Hack, facilitando el uso de cargas pesadas y un rango de movimiento completo.Instrucciones:Apoya la espalda firmemente en el respaldo de la máquina. Coloca las puntas de los pies en el borde inferior de la plataforma, de manera que los talones queden en el aire y puedan bajar completamente.Manteniendo las rodillas rectas (pero sin bloquearlas), empuja con la parte delantera de los pies para elevar los talones lo más alto posible, apretando la pantorrilla en la cima. Luego, baja de forma controlada hasta sentir un estiramiento profundo.",
          "en": "Place yourself on the machine with your back firmly against the backrest, the feet are on the platform for calf raises. Check that the feet are half free and that you can completely stretch the calf muscles down.\nWith straight knees pull up your weight as much as you can. Go with a fluid movement down till the calves are completely stretched. Repeat."
        },
        "to": {
          "es": "Apoya la espalda en el respaldo de la máquina y la punta de los pies en el borde de la plataforma, con los talones en el aire. Mantén las rodillas estiradas sin bloquearlas. Eleva los talones todo lo que puedas y aprieta un segundo. Baja despacio hasta notar el estiramiento.",
          "en": "Rest your back against the machine pad and place the balls of your feet on the edge of the platform, with your heels in the air. Keep your knees straight without locking them. Raise your heels as high as you can and squeeze for a second. Lower slowly until you feel the stretch."
        }
      },
      "muscles": {
        "from": {
          "es": "Pantorrillas, Isquios",
          "en": "Pantorrillas, Isquios"
        },
        "to": {
          "es": "Pantorrillas",
          "en": "Calves"
        }
      },
      "note": {
        "from": {
          "es": "Este ejercicio permite aislar las pantorrillas (gemelos) con la estabilidad de la máquina Hack, facilitando el uso de cargas pesadas y un rango de movimiento completo.Instrucciones:Apoya la espalda firmemente en el respaldo de la máquina. Coloca las puntas de los pies en el borde inferior de la plat",
          "en": "Place yourself on the machine with your back firmly against the backrest, the feet are on the platform for calf raises. Check that the feet are half free and that you can completely stretch the calf muscles down.\nWith straight knees pull up your weight as much as you can. Go with a fluid movement do"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "legs"
      }
    }
  },
  {
    "slugs": [
      "hip_raise_lying"
    ],
    "fields": {
      "youtube": {
        "from": "Hip Raise, Lying exercise tutorial",
        "to": "lying leg raise exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Posición inicial:Túmbate de espaldas, con los pies juntos y los brazos a los lados.Pasos:Dobla las rodillas y luego enderézalas para que apunten hacia arriba.Manteniendo las piernas rectas, bájalas juntas sin tocar el suelo. Cuanto más bajes, más intenso será el ejercicio.Sube las dos piernas juntas hasta que vuelvan a apuntar hacia arriba.Repite desde el paso 2.",
          "en": "The leg raise is a strength training exercise which targets the iliopsoas (the anterior hip flexors). Because the abdominal muscles are used isometrically to stabilize the body during the motion, leg raises are also often used to strengthen the rectus abdominis muscle and the internal and external oblique muscles."
        },
        "to": {
          "es": "Túmbate boca arriba con las piernas juntas y los brazos a los lados. Pega la zona lumbar al suelo. Sube las piernas estiradas hasta que apunten al techo. Bájalas despacio sin tocar el suelo y para antes si la espalda se arquea.",
          "en": "Lie on your back with your legs together and your arms by your sides. Press your lower back into the floor. Raise your straight legs until they point at the ceiling. Lower them slowly without touching the floor, and stop earlier if your back arches."
        }
      },
      "muscles": {
        "from": {
          "es": "Cuadriceps, Core",
          "en": "Cuadriceps, Core"
        },
        "to": {
          "es": "Abdominales, Flexores de cadera",
          "en": "Abs, Hip flexors"
        }
      },
      "note": {
        "from": {
          "es": "Posición inicial:Túmbate de espaldas, con los pies juntos y los brazos a los lados.Pasos:Dobla las rodillas y luego enderézalas para que apunten hacia arriba.Manteniendo las piernas rectas, bájalas juntas sin tocar el suelo. Cuanto más bajes, más intenso será el ejercicio.Sube las dos piernas juntas",
          "en": "The leg raise is a strength training exercise which targets the iliopsoas (the anterior hip flexors). Because the abdominal muscles are used isometrically to stabilize the body during the motion, leg raises are also often used to strengthen the rectus abdominis muscle and the internal and external o"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "core"
      }
    }
  },
  {
    "slugs": [
      "shoulder_shrug"
    ],
    "fields": {
      "youtube": {
        "from": "Shoulder Shrug exercise tutorial",
        "to": "cable rope triceps pushdown exercise tutorial"
      },
      "description": {
        "from": {
          "es": "El empuje hacia abajo de la cuerda del cable es un ejercicio popular dirigido a los músculos tríceps. Es fácil de aprender y realizar, lo que lo convierte en el favorito de todos, desde principiantes hasta levantadores avanzados. Por lo general, se realiza para repeticiones de moderadas a altas, como 8-12 repeticiones o más por serie, como parte de un entrenamiento centrado en la parte superior del cuerpo o en los brazos.",
          "en": "The cable rope push-down is a popular exercise targeting the triceps muscles. It's easy to learn and perform, making it a favorite for everyone from beginners to advanced lifters. It is usually performed for moderate to high reps, such as 8-12 reps or more per set, as part of an upper-body or arm-focused workout."
        },
        "to": {
          "es": "Engancha la cuerda en una polea alta y sujétala con ambas manos. Inclina un poco el torso y pega los codos a los costados. Estira los brazos hacia abajo, separa la cuerda al final y aprieta el tríceps. Vuelve despacio hasta que los codos queden a unos 90 grados.",
          "en": "Attach the rope to a high pulley and hold it with both hands. Lean forward slightly and keep your elbows against your sides. Straighten your arms downwards, spread the rope at the bottom and squeeze your triceps. Return slowly until your elbows are at about 90 degrees."
        }
      },
      "muscles": {
        "from": {
          "es": "Pecho",
          "en": "Pecho"
        },
        "to": {
          "es": "Tríceps",
          "en": "Triceps"
        }
      },
      "note": {
        "from": {
          "es": "El empuje hacia abajo de la cuerda del cable es un ejercicio popular dirigido a los músculos tríceps. Es fácil de aprender y realizar, lo que lo convierte en el favorito de todos, desde principiantes hasta levantadores avanzados. Por lo general, se realiza para repeticiones de moderadas a altas, com",
          "en": "The cable rope push-down is a popular exercise targeting the triceps muscles. It's easy to learn and perform, making it a favorite for everyone from beginners to advanced lifters. It is usually performed for moderate to high reps, such as 8-12 reps or more per set, as part of an upper-body or arm-fo"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "push"
      }
    }
  },
  {
    "slugs": [
      "front_plate_raise"
    ],
    "fields": {
      "youtube": {
        "from": "Front Plate Raise exercise tutorial",
        "to": "seated plate twist exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Paso 1: Siéntate en una colchoneta con las piernas extendidas al frente.\nPaso 2: Sujeta un disco con ambas manos como si sostuvieras un volante, con los brazos ligeramente flexionados, frente a tus abdominales.\nPaso 3: Con las rodillas algo flexionadas, cruza los tobillos y elévalos lentamente unos centímetros del suelo.\nPaso 4: Mantén la espalda recta pero inclínate ligeramente hacia atrás para mantener el equilibrio.\nPaso 5: Exhalando, rota el torso hacia la derecha y toca el suelo con el extremo del disco.\nPaso 6: Inhala y vuelve a la posición inicial mirando al frente.\nPaso 7: Exhalando, rota el torso hacia la izquierda y toca el suelo con el extremo del disco.\nPaso 8: Inhala y vuelve a la posición inicial.\nPaso 9: Repite hasta completar la serie.",
          "en": "Step 1: Sit on an exercise mat with your legs extended in front of you. \nStep 2: Grasp a plate in both hands as if holding a steering wheel, arms slightly bent, and hold it in front of your abdominals. \nStep 3: With knees slightly bent, cross your ankles and slowly lift them a few inches off the floor. \nStep 4: Keep your back straight but lean backward slightly to help maintain balance. \nStep 5: Exhaling, rotate your torso (twist) to the right side and touch the end of the plate to the floor. \nStep 6: Inhale and return to the forward facing start position. \nStep 7: Exhaling, rotate your torso (twist) to the left side and touch the end of the plate to the floor. \nStep 8: Inhale and return to the forward facing start position. \nStep 9: Repeat for a full set."
        },
        "to": {
          "es": "Siéntate en una colchoneta y sujeta un disco con ambas manos frente al abdomen. Flexiona un poco las rodillas, cruza los tobillos y levanta los pies unos centímetros. Inclina el torso hacia atrás con la espalda recta. Exhala y gira el torso hasta acercar el disco al suelo por un lado. Vuelve al centro y repite hacia el otro lado.",
          "en": "Sit on a mat and hold a plate with both hands in front of your abs. Bend your knees slightly, cross your ankles and lift your feet a few centimetres. Lean back with a straight back. Breathe out and rotate your torso until the plate is near the floor on one side. Return to the centre and repeat on the other side."
        }
      },
      "muscles": {
        "from": {
          "es": "Cuadriceps, Core",
          "en": "Cuadriceps, Core"
        },
        "to": {
          "es": "Oblicuos, Abdominales, Flexores de cadera",
          "en": "Obliques, Abs, Hip flexors"
        }
      },
      "note": {
        "from": {
          "es": "Paso 1: Siéntate en una colchoneta con las piernas extendidas al frente.\nPaso 2: Sujeta un disco con ambas manos como si sostuvieras un volante, con los brazos ligeramente flexionados, frente a tus abdominales.\nPaso 3: Con las rodillas algo flexionadas, cruza los tobillos y elévalos lentamente unos ",
          "en": "Step 1: Sit on an exercise mat with your legs extended in front of you. \nStep 2: Grasp a plate in both hands as if holding a steering wheel, arms slightly bent, and hold it in front of your abdominals. \nStep 3: With knees slightly bent, cross your ankles and slowly lift them a few inches off the flo"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "core"
      }
    }
  },
  {
    "slugs": [
      "preacher_curls"
    ],
    "fields": {
      "youtube": {
        "from": "Preacher Curls exercise tutorial",
        "to": "incline barbell shoulder press exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Este ejercicio se realiza en una máquina convergente específica que permite un movimiento de empuje en un ángulo diagonal, situándose a medio camino entre un press de banca y un press militar. Es ideal para trabajar los hombros, especialmente la cabeza anterior del deltoides, minimizando la implicación del pectoral.Instrucciones:Siéntate en la máquina con la espalda firmemente apoyada en el respaldo, que debe tener una ligera inclinación hacia atrás.Sujeta los agarres y empújalos hacia adelante y hacia arriba en la trayectoria diagonal que marca la máquina, hasta que tus brazos estén casi completamente extendidos. Haz una pausa contrayendo los hombros y regresa de forma lenta y controlada a la posición inicial.",
          "en": "You sit at the bench press device, back slightly tilted to the back. The bar should be about 20 cm in front of you. Then you push the bar and take it back again, as you would with a bench press.\nIn this position you strain your chest muscles a lot less, which is nice if you want to train, but your chest hasn't recovered yet.\nHere's a link to a girl on a machine specialized for this exercise, to give a better description than my failing words above.\nhttp://www.schnell-online.de/db_imgs/products/img/t-80400.jpg"
        },
        "to": {
          "es": "Pon el respaldo del banco bastante inclinado, entre un press inclinado y uno vertical. Siéntate con la espalda apoyada y sujeta la barra algo más abierta que los hombros. Baja la barra hacia la parte alta del pecho. Empuja en diagonal, hacia arriba y adelante, hasta casi estirar los brazos.",
          "en": "Set the bench to a steep incline, between an incline press and an upright press. Sit with your back supported and hold the bar slightly wider than your shoulders. Lower the bar towards your upper chest. Press diagonally, up and forwards, until your arms are almost straight."
        }
      },
      "muscles": {
        "from": {
          "es": "Full body",
          "en": "Full body"
        },
        "to": {
          "es": "Hombros, Pecho superior, Tríceps",
          "en": "Shoulders, Upper chest, Triceps"
        }
      },
      "note": {
        "from": {
          "es": "Este ejercicio se realiza en una máquina convergente específica que permite un movimiento de empuje en un ángulo diagonal, situándose a medio camino entre un press de banca y un press militar. Es ideal para trabajar los hombros, especialmente la cabeza anterior del deltoides, minimizando la implicac",
          "en": "You sit at the bench press device, back slightly tilted to the back. The bar should be about 20 cm in front of you. Then you push the bar and take it back again, as you would with a bench press.\nIn this position you strain your chest muscles a lot less, which is nice if you want to train, but your c"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "push"
      },
      "equipment": {
        "from": "[\"banco\"]",
        "to": "[\"barra\",\"banco\"]"
      }
    }
  },
  {
    "slugs": [
      "butterfly_reverse"
    ],
    "fields": {
      "youtube": {
        "from": "Butterfly Reverse exercise tutorial",
        "to": "braced squat with plate exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Esta variante de la sentadilla utiliza un disco sostenido al frente como contrapeso, lo que facilita mantener el torso erguido y alcanzar una mayor profundidad, siendo excelente para aprender la técnica correcta.Instrucciones:De pie, con los pies un poco más anchos que tus hombros, sostén un disco (placa) con los brazos completamente extendidos frente a tu pecho.Manteniendo el core activado y la espalda recta, empuja la cadera hacia atrás y baja a una sentadilla tan profunda como te sea posible. Haz una breve pausa en el fondo y luego sube de forma controlada a la posición inicial.",
          "en": "Stand with feet slightly wider than shoulder-width apart, while standing as tall as you can.\nGrab a weight plate and hold it out in front of your body with arms straight out. Keep your core tight and stand with a natural arch in your back.\nNow, push hips back and bend knees down into a squat as far as you can. Hold for a few moments and bring yourself back up to the starting position."
        },
        "to": {
          "es": "De pie, con los pies algo más abiertos que los hombros, sujeta un disco al frente con los brazos estirados. Aprieta el abdomen y mantén la espalda recta. Lleva la cadera hacia atrás y baja todo lo que puedas con control. Haz una pausa y sube empujando con todo el pie.",
          "en": "Stand with your feet slightly wider than your shoulders and hold a plate in front of you with straight arms. Brace your abs and keep your back flat. Push your hips back and squat as low as you can with control. Pause, then stand up by pushing through your whole foot."
        }
      },
      "muscles": {
        "from": {
          "es": "Dorsal, Gluteos",
          "en": "Dorsal, Gluteos"
        },
        "to": {
          "es": "Cuádriceps, Glúteos, Core",
          "en": "Quadriceps, Glutes, Core"
        }
      },
      "note": {
        "from": {
          "es": "Esta variante de la sentadilla utiliza un disco sostenido al frente como contrapeso, lo que facilita mantener el torso erguido y alcanzar una mayor profundidad, siendo excelente para aprender la técnica correcta.Instrucciones:De pie, con los pies un poco más anchos que tus hombros, sostén un disco (",
          "en": "Stand with feet slightly wider than shoulder-width apart, while standing as tall as you can.\nGrab a weight plate and hold it out in front of your body with arms straight out. Keep your core tight and stand with a natural arch in your back.\nNow, push hips back and bend knees down into a squat as far "
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "legs"
      }
    }
  },
  {
    "slugs": [
      "axe_hold"
    ],
    "fields": {
      "youtube": {
        "from": "Axe Hold exercise tutorial",
        "to": "barbell high pull exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Con una barra ligera, realiza un tirón explosivo empezando justo por debajo de la rótula. Eleva de forma explosiva usando las caderas, hasta la altura de los hombros. Tempo: 2111.",
          "en": "Use a light barbell, perform explosive lift up starting from underneath knee cap level. Lift/raise explosively using hips, at shoulder level. Tempo: 2111"
        },
        "to": {
          "es": "Sujeta una barra ligera justo por debajo de las rodillas, con la espalda recta y la cadera atrás. Extiende la cadera con fuerza para que la barra suba pegada al cuerpo. Acompaña el impulso llevando los codos hacia arriba hasta la altura de los hombros. Baja la barra con control.",
          "en": "Hold a light barbell just below your knees, with a flat back and your hips pushed back. Drive your hips forward hard so the bar travels up close to your body. Follow the momentum by pulling your elbows up to shoulder height. Lower the bar with control."
        }
      },
      "muscles": {
        "from": {
          "es": "Deltoides, Gluteos",
          "en": "Deltoides, Gluteos"
        },
        "to": {
          "es": "Trapecio, Hombros, Glúteos, Isquios",
          "en": "Trapezius, Shoulders, Glutes, Hamstrings"
        }
      },
      "note": {
        "from": {
          "es": "Con una barra ligera, realiza un tirón explosivo empezando justo por debajo de la rótula. Eleva de forma explosiva usando las caderas, hasta la altura de los hombros. Tempo: 2111.",
          "en": "Use a light barbell, perform explosive lift up starting from underneath knee cap level. Lift/raise explosively using hips, at shoulder level. Tempo: 2111"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "full",
        "to": "pull"
      }
    }
  },
  {
    "slugs": [
      "box_jump"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Colócate frente a una silla sólida o un escalón que no se mueva. Flexiona cadera y rodillas y lleva los brazos atrás. Salta y aterriza suave con los dos pies enteros sobre la superficie. Estira la cadera arriba y baja con un paso, sin saltar hacia atrás.",
          "en": "Stand in front of a sturdy chair or a step that cannot move. Bend your hips and knees and swing your arms back. Jump and land softly with both whole feet on the surface. Stand tall at the top and step down instead of jumping back."
        }
      }
    }
  },
  {
    "slugs": [
      "calf_raise"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Ponte de pie con los pies al ancho de la cadera; apóyate en la pared si lo necesitas. Sube los talones todo lo que puedas empujando con el dedo gordo. Aguanta un segundo arriba. Baja despacio hasta apoyar los talones.",
          "en": "Stand with your feet hip-width apart, using a wall for balance if you need it. Raise your heels as high as you can, pushing through your big toes. Hold for a second at the top. Lower slowly until your heels touch the floor."
        }
      }
    }
  },
  {
    "slugs": [
      "pistol_prog"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Ponte de pie delante de una silla con una pierna estirada al frente. Lleva la cadera atrás y baja con control sobre la otra pierna hasta sentarte. Mantén el talón apoyado y la rodilla en línea con el pie. Empuja el suelo para levantarte y usa una silla más baja cuando te resulte fácil.",
          "en": "Stand in front of a chair with one leg straight out in front. Push your hips back and lower with control on the other leg until you sit. Keep your heel down and your knee in line with your foot. Push the floor away to stand up, and use a lower chair once it feels easy."
        }
      }
    }
  },
  {
    "slugs": [
      "sled_45_calf_press"
    ],
    "fields": {
      "name": {
        "from": {
          "es": "Prensa de gemelo a 45 grados (en trineo)",
          "en": "Sled 45в° calf press"
        },
        "to": {
          "es": "Prensa de gemelo a 45 grados (en trineo)",
          "en": "Sled 45° calf press"
        }
      },
      "youtube": {
        "from": "sled 45в° calf press exercise tutorial",
        "to": "sled 45° calf press exercise tutorial"
      }
    }
  },
  {
    "slugs": [
      "sled_45_leg_press"
    ],
    "fields": {
      "name": {
        "from": {
          "es": "Prensa de piernas a 45 grados (en trineo)",
          "en": "Sled 45в° leg press"
        },
        "to": {
          "es": "Prensa de piernas a 45 grados (en trineo)",
          "en": "Sled 45° leg press"
        }
      },
      "youtube": {
        "from": "sled 45в° leg press exercise tutorial",
        "to": "sled 45° leg press exercise tutorial"
      }
    }
  },
  {
    "slugs": [
      "sled_45_leg_press_back_pov"
    ],
    "fields": {
      "name": {
        "from": {
          "es": "Prensa de piernas a 45 grados (vista trasera)",
          "en": "Sled 45в° leg press (back pov)"
        },
        "to": {
          "es": "Prensa de piernas a 45 grados (vista trasera)",
          "en": "Sled 45° leg press (back pov)"
        }
      },
      "youtube": {
        "from": "sled 45в° leg press (back pov) exercise tutorial",
        "to": "sled 45° leg press (back pov) exercise tutorial"
      }
    }
  },
  {
    "slugs": [
      "sled_45_leg_wide_press"
    ],
    "fields": {
      "name": {
        "from": {
          "es": "Prensa de piernas ancha a 45 grados (en trineo)",
          "en": "Sled 45в° leg wide press"
        },
        "to": {
          "es": "Prensa de piernas ancha a 45 grados (en trineo)",
          "en": "Sled 45° leg wide press"
        }
      },
      "youtube": {
        "from": "sled 45в° leg wide press exercise tutorial",
        "to": "sled 45° leg wide press exercise tutorial"
      }
    }
  },
  {
    "slugs": [
      "wger_1529",
      "toes-to-bar"
    ],
    "fields": {
      "youtube": {
        "from": "High knees exercise tutorial",
        "to": "toes to bar exercise tutorial"
      },
      "note": {
        "from": {
          "es": "The name \"Toes to Bar\" says it all: This exercise, in which you hang from a pull-up bar, involves bringing your toes toward the bar, pointing toward your face. This really works your abdominal muscles. \"Toes to Bar\" is popular in functional fitness programs like Freeletics and CrossFit, and is an ef",
          "en": "The name \"Toes to Bar\" says it all: This exercise, in which you hang from a pull-up bar, involves bringing your toes toward the bar, pointing toward your face. This really works your abdominal muscles. \"Toes to Bar\" is popular in functional fitness programs like Freeletics and CrossFit, and is an ef"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "legs",
        "to": "core"
      }
    }
  },
  {
    "slugs": [
      "dead_bug_adv"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Túmbate boca arriba con los brazos hacia el techo y las piernas en alto. Pega la zona lumbar al suelo. Baja un brazo por detrás de la cabeza y la pierna contraria totalmente estirada, sin tocar el suelo. Vuelve despacio y cambia de lado; si la lumbar se despega, baja menos.",
          "en": "Lie on your back with your arms towards the ceiling and your legs raised. Press your lower back into the floor. Lower one arm behind your head and the opposite leg fully straight, without touching the floor. Return slowly and switch sides; if your lower back lifts, go less far."
        }
      }
    }
  },
  {
    "slugs": [
      "right_neck_stretch"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Mira el video para entender el ejercicio.",
          "en": "View the video to undestand the exercise"
        },
        "to": {
          "es": "Empieza a cuatro patas. Lleva una rodilla al frente, detrás de la muñeca del mismo lado, con la espinilla cruzada delante de ti. Estira la otra pierna hacia atrás. Baja la cadera hacia el suelo sin girarla. Inclina el torso hasta notar el estiramiento en el glúteo. Respira, mantén la posición y cambia de lado.",
          "en": "Start on your hands and knees. Bring one knee forward behind the wrist on the same side, with your shin across in front of you. Stretch the other leg straight back. Lower your hips towards the floor without twisting them. Lean your torso forward until you feel the stretch in your glute. Breathe and hold the position. Switch sides."
        }
      },
      "youtube": {
        "from": "Right neck stretch exercise tutorial",
        "to": "pigeon stretch exercise tutorial"
      },
      "muscles": {
        "from": {
          "es": "Movilidad, Flexibilidad",
          "en": "Movilidad, Flexibilidad"
        },
        "to": {
          "es": "Glúteos, Flexores de cadera",
          "en": "Glutes, Hip flexors"
        }
      },
      "note": {
        "from": {
          "es": "Mira el video para entender el ejercicio.",
          "en": "View the video to undestand the exercise"
        },
        "to": {
          "es": "",
          "en": ""
        }
      }
    }
  },
  {
    "slugs": [
      "jefferson_adv"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Ponte de pie sobre un cajón o escalón con un peso ligero en las manos. Mete la barbilla y enrolla la columna vértebra a vértebra, con las piernas estiradas. Deja que el peso te lleve hacia abajo sin rebotar. Sube igual de lento, empezando por la zona lumbar.",
          "en": "Stand on a box or step holding a light weight. Tuck your chin and roll your spine down one vertebra at a time with straight legs. Let the weight take you down without bouncing. Come up just as slowly, starting from your lower back."
        }
      }
    }
  },
  {
    "slugs": [
      "right_levator_scapulae_stretch"
    ],
    "fields": {
      "youtube": {
        "from": "Right levator scapulae stretch exercise tutorial",
        "to": "cat plank bear hold exercise tutorial"
      },
      "description": {
        "from": {
          "es": "A cuatro patas, eleva las rodillas ligeramente del suelo.\nCurva la espalda hacia fuera y empuja desde los hombros, como un gato que se hace grande.",
          "en": "On your fours and raise the knees of the floor ever so slightly.&nbsp;\nCurl your back out and push back from your shoulders as to resemble a cat making itself look large."
        },
        "to": {
          "es": "Ponte a cuatro patas, con las manos bajo los hombros. Levanta las rodillas unos centímetros del suelo. Empuja el suelo con las manos y redondea la espalda alta, como un gato que se estira. Mantén la posición sin dejar de respirar.",
          "en": "Get on your hands and knees with your hands under your shoulders. Lift your knees a few centimetres off the floor. Push the floor away with your hands and round your upper back, like a cat stretching. Hold the position and keep breathing."
        }
      },
      "muscles": {
        "from": {
          "es": "Dorsal, Core, Deltoides",
          "en": "Dorsal, Core, Deltoides"
        },
        "to": {
          "es": "Core, Hombros, Serrato anterior",
          "en": "Core, Shoulders, Serratus anterior"
        }
      },
      "note": {
        "from": {
          "es": "A cuatro patas, eleva las rodillas ligeramente del suelo.\nCurva la espalda hacia fuera y empuja desde los hombros, como un gato que se hace grande.",
          "en": "On your fours and raise the knees of the floor ever so slightly.&nbsp;\nCurl your back out and push back from your shoulders as to resemble a cat making itself look large."
        },
        "to": {
          "es": "",
          "en": ""
        }
      }
    }
  },
  {
    "slugs": [
      "thoracic_rotation_side"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Túmbate de lado con las rodillas dobladas a 90° y los brazos estirados al frente, una palma sobre la otra. Abre el brazo de arriba hacia el otro lado siguiendo la mano con la mirada. Mantén las rodillas juntas y pegadas al suelo. Respira, vuelve despacio y repite por el otro lado.",
          "en": "Lie on your side with your knees bent at 90° and your arms straight in front, one palm on the other. Open the top arm to the other side and follow your hand with your eyes. Keep your knees together and on the floor. Breathe, return slowly and repeat on the other side."
        }
      }
    }
  },
  {
    "slugs": [
      "hip_flexor2"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Apoya una rodilla en el suelo y adelanta el otro pie. Aprieta el glúteo de la pierna de atrás y mete la pelvis. Lleva la cadera hacia delante sin arquear la zona lumbar hasta notar el estiramiento delante de la cadera. Respira hondo y cambia de lado.",
          "en": "Kneel on one knee with the other foot forward. Squeeze the glute of your back leg and tuck your pelvis. Move your hips forward without arching your lower back until you feel the stretch at the front of the hip. Breathe deeply and switch sides."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_over_bench_one_arm_wrist_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Siéntate en un banco con los pies apoyados en el suelo y sujeta una mancuerna con una mano, con la palma hacia abajo. Apoya el antebrazo en el banco con la muñeca colgando del borde. Flexiona lentamente la muñeca hacia arriba, acercando la mancuerna hacia el antebrazo. Haz una pausa breve en la parte más alta, luego baja lentamente la mancuerna de vuelta a la posición inicial. Repite el número de repeticiones deseado, luego cambia al otro brazo.",
          "en": "Sit on a bench with your feet flat on the ground and hold a dumbbell in one hand, palm facing down. Rest your forearm on the bench with your wrist hanging off the edge. Slowly curl your wrist upwards, bringing the dumbbell towards your forearm. Pause for a moment at the top, then slowly lower the dumbbell back down to the starting position. Repeat for the desired number of repetitions, then switch to the other arm."
        },
        "to": {
          "es": "Arrodíllate junto a un banco y sujeta una mancuerna con una mano. Apoya el antebrazo en el banco con la palma hacia arriba y la muñeca fuera del borde. Deja bajar la mancuerna con control. Flexiona la muñeca para subirla sin despegar el antebrazo. Baja despacio y repite con el otro brazo.",
          "en": "Kneel next to a bench and hold a dumbbell in one hand. Rest your forearm on the bench with your palm facing up and your wrist over the edge. Let the dumbbell lower under control. Curl your wrist to raise it without lifting your forearm. Lower slowly and repeat with the other arm."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_over_bench_one_arm_reverse_wrist_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Siéntate en un banco con los pies apoyados en el suelo y sujeta una mancuerna con una mano, con la palma hacia abajo. Apoya el antebrazo en el banco con la muñeca colgando del borde. Flexiona lentamente la muñeca hacia arriba, acercando la mancuerna hacia el antebrazo. Haz una pausa breve en la parte más alta, luego baja lentamente la mancuerna de vuelta a la posición inicial. Repite el número de repeticiones deseado, luego cambia al otro brazo.",
          "en": "Sit on a bench with your feet flat on the ground and hold a dumbbell in one hand, palm facing down. Rest your forearm on the bench with your wrist hanging off the edge. Slowly curl your wrist upwards, bringing the dumbbell towards your forearm. Pause for a moment at the top, then slowly lower the dumbbell back down to the starting position. Repeat for the desired number of repetitions, then switch to the other arm."
        },
        "to": {
          "es": "Arrodíllate junto a un banco y sujeta una mancuerna con una mano. Apoya el antebrazo en el banco con la palma hacia abajo y la muñeca fuera del borde. Deja bajar la mancuerna con control. Sube el dorso de la mano hacia ti sin despegar el antebrazo. Baja despacio y repite con el otro brazo.",
          "en": "Kneel next to a bench and hold a dumbbell in one hand. Rest your forearm on the bench with your palm facing down and your wrist over the edge. Let the dumbbell lower under control. Raise the back of your hand towards you without lifting your forearm. Lower slowly and repeat with the other arm."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_hammer_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con una mancuerna en cada mano, con las palmas mirando hacia el torso. Mantén los codos cerca del torso y gira las palmas de las manos hasta que queden mirando hacia adelante. Esta será tu posición inicial. Ahora, manteniendo los brazos superiores quietos, exhala y flexiona los brazos contrayendo los bíceps. Continúa levantando las pesas hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Luego, inhala y comienza a bajar lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones recomendado.",
          "en": "Stand up straight with a dumbbell in each hand, palms facing your torso. Keep your elbows close to your torso and rotate the palms of your hands until they are facing forward. This will be your starting position. Now, keeping the upper arms stationary, exhale and curl the weights while contracting your biceps. Continue to raise the weights until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Then, inhale and slowly begin to lower the dumbbells back to the starting position. Repeat for the recommended amount of repetitions."
        },
        "to": {
          "es": "Ponte de pie con una mancuerna en cada mano y las palmas mirando al cuerpo. Mantén los codos pegados a los costados. Flexiona los codos para subir las mancuernas hacia los hombros sin girar las muñecas: las palmas se miran todo el recorrido. Aprieta arriba un instante. Baja despacio hasta estirar los brazos.",
          "en": "Stand with a dumbbell in each hand and your palms facing your body. Keep your elbows close to your sides. Bend your elbows to raise the dumbbells towards your shoulders without turning your wrists: your palms face each other the whole way. Squeeze briefly at the top. Lower slowly until your arms are straight."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_hammer_curl_v_2"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con una mancuerna en cada mano, con las palmas mirando hacia el torso. Mantén los codos cerca del torso y gira las palmas de las manos hasta que queden mirando hacia adelante. Esta será tu posición inicial. Ahora, manteniendo los brazos superiores quietos, exhala y flexiona los brazos contrayendo los bíceps. Continúa levantando las pesas hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Luego, inhala y comienza a bajar lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones recomendado.",
          "en": "Stand up straight with a dumbbell in each hand, palms facing your torso. Keep your elbows close to your torso and rotate the palms of your hands until they are facing forward. This will be your starting position. Now, keeping the upper arms stationary, exhale and curl the weights while contracting your biceps. Continue to raise the weights until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Then, inhale and slowly begin to lower the dumbbells back to the starting position. Repeat for the recommended amount of repetitions."
        },
        "to": {
          "es": "Ponte de pie con una mancuerna en cada mano y las palmas mirando al cuerpo. Mantén los codos pegados a los costados. Flexiona los codos para subir las mancuernas hacia los hombros sin girar las muñecas: las palmas se miran todo el recorrido. Aprieta arriba un instante. Baja despacio hasta estirar los brazos.",
          "en": "Stand with a dumbbell in each hand and your palms facing your body. Keep your elbows close to your sides. Bend your elbows to raise the dumbbells towards your shoulders without turning your wrists: your palms face each other the whole way. Squeeze briefly at the top. Lower slowly until your arms are straight."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_peacher_hammer_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con una mancuerna en cada mano, con las palmas mirando hacia el torso. Mantén los codos cerca del torso y gira las palmas de las manos hasta que queden mirando hacia adelante. Esta será tu posición inicial. Ahora, manteniendo los brazos superiores quietos, exhala y flexiona los brazos contrayendo los bíceps. Continúa levantando las pesas hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Luego, inhala y comienza a bajar lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones recomendado.",
          "en": "Stand up straight with a dumbbell in each hand, palms facing your torso. Keep your elbows close to your torso and rotate the palms of your hands until they are facing forward. This will be your starting position. Now, keeping the upper arms stationary, exhale and curl the weights while contracting your biceps. Continue to raise the weights until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Then, inhale and slowly begin to lower the dumbbells back to the starting position. Repeat for the recommended amount of repetitions."
        },
        "to": {
          "es": "Siéntate en el banco Scott y apoya la parte posterior de los brazos en la almohadilla. Sujeta las mancuernas con las palmas enfrentadas. Flexiona los codos para subir el peso sin girar las muñecas. Baja despacio hasta casi estirar los brazos, sin despegarlos de la almohadilla.",
          "en": "Sit at the preacher bench and rest the back of your upper arms on the pad. Hold the dumbbells with your palms facing each other. Bend your elbows to raise the weight without turning your wrists. Lower slowly until your arms are almost straight, keeping them on the pad."
        }
      }
    }
  },
  {
    "slugs": [
      "chin_up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Este ejercicio es ideal para aislar y concentrarse en cada cabeza del tríceps de forma individual.Descripción:Coloca la polea en una posición alta y utiliza un agarre individual (maneral). De pie, mantén tu codo pegado al costado del cuerpo; este debe actuar como una bisagra y permanecer fijo durante todo el movimiento.\nExtiende el brazo completamente hacia abajo hasta sentir una fuerte contracción en el tríceps. Haz una breve pausa y regresa de forma lenta y controlada a la posición inicial.",
          "en": ""
        },
        "to": {
          "es": "Coloca la polea alta y toma el agarre con una mano. Pega el codo al costado. Estira el brazo hacia abajo sin mover el codo y aprieta el tríceps un segundo. Vuelve despacio hasta doblar el codo a unos 90 grados y cambia de brazo al terminar.",
          "en": "Set the pulley high and take the handle with one hand. Keep your elbow against your side. Straighten your arm downwards without moving the elbow and squeeze your triceps for a second. Return slowly until your elbow is bent to about 90°, and switch arms when you finish."
        }
      },
      "youtube": {
        "from": "Chin Up exercise tutorial",
        "to": "one arm cable triceps extension exercise tutorial"
      },
      "muscles": {
        "from": {
          "es": "Dorsal, Biceps, Trapecio",
          "en": "Dorsal, Biceps, Trapecio"
        },
        "to": {
          "es": "Tríceps",
          "en": "Triceps"
        }
      },
      "note": {
        "from": {
          "es": "Este ejercicio es ideal para aislar y concentrarse en cada cabeza del tríceps de forma individual.Descripción:Coloca la polea en una posición alta y utiliza un agarre individual (maneral). De pie, mantén tu codo pegado al costado del cuerpo; este debe actuar como una bisagra y permanecer fijo durant",
          "en": ""
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "pull",
        "to": "push"
      }
    }
  },
  {
    "slugs": [
      "leg_raises_pull_up_bar"
    ],
    "fields": {
      "youtube": {
        "from": "Leg raises pull up bar exercise tutorial",
        "to": "one arm push-up exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Haz flexiones con una sola mano, alternando los lados.",
          "en": "Perform push-ups with one hand, alternating the sides"
        },
        "to": {
          "es": "Colócate en posición de flexión con los pies bien separados. Pon una mano bajo el pecho y la otra detrás de la espalda. Aprieta abdomen y glúteos para que la cadera no gire. Baja con el codo cerca del cuerpo y empuja hasta estirar el brazo. Termina las repeticiones y cambia de lado.",
          "en": "Get into a push-up position with your feet wide apart. Place one hand under your chest and the other behind your back. Squeeze your abs and glutes so your hips do not twist. Lower with your elbow close to your body and push until your arm is straight. Finish your reps and switch sides."
        }
      },
      "muscles": {
        "from": {
          "es": "Trapecio, Pecho, Deltoides, Core",
          "en": "Trapecio, Pecho, Deltoides, Core"
        },
        "to": {
          "es": "Pecho, Tríceps, Hombros, Core",
          "en": "Chest, Triceps, Shoulders, Core"
        }
      },
      "note": {
        "from": {
          "es": "Haz flexiones con una sola mano, alternando los lados.",
          "en": "Perform push-ups with one hand, alternating the sides"
        },
        "to": {
          "es": "",
          "en": ""
        }
      },
      "category": {
        "from": "pull",
        "to": "push"
      },
      "difficulty_level": {
        "from": "intermediate",
        "to": "advanced"
      }
    }
  },
  {
    "slugs": [
      "bent_high_pulls"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Apoya la barra sobre la parte alta de la espalda, con los pies al ancho de la cadera y las rodillas algo flexionadas. Lleva la cadera atrás e inclina el torso con la espalda recta. Baja hasta notar tensión en los isquios. Empuja la cadera al frente para volver.",
          "en": "Rest the bar on your upper back with your feet hip-width apart and your knees slightly bent. Push your hips back and tip your torso forward with a flat back. Lower until you feel tension in your hamstrings. Drive your hips forward to come back up."
        }
      },
      "youtube": {
        "from": "Bent High Pulls exercise tutorial",
        "to": "barbell good morning exercise tutorial"
      },
      "muscles": {
        "from": {
          "es": "Biceps",
          "en": "Biceps"
        },
        "to": {
          "es": "Isquios, Glúteos, Zona lumbar",
          "en": "Hamstrings, Glutes, Lower back"
        }
      },
      "category": {
        "from": "pull",
        "to": "legs"
      },
      "equipment": {
        "from": "[\"ninguno\"]",
        "to": "[\"barra\"]"
      }
    }
  },
  {
    "slugs": [
      "pullup_neg2"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Pasa una banda elástica por la barra y apoya en ella un pie o una rodilla. Cuélgate con las manos algo más abiertas que los hombros. Tira de los codos hacia abajo hasta pasar la barbilla de la barra. Si no tienes banda, sube con una silla y baja en 5 segundos.",
          "en": "Loop a resistance band over the bar and place a foot or knee in it. Hang with your hands slightly wider than your shoulders. Pull your elbows down until your chin passes the bar. If you have no band, step up from a chair and take 5 seconds to lower."
        }
      }
    }
  },
  {
    "slugs": [
      "weighted_pullup"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Ajústate una mochila con 5-10 kg bien pegada a la espalda. Cuélgate con los brazos estirados y activa los hombros hacia abajo. Tira hasta pasar la barbilla de la barra sin balancearte. Baja con control hasta estirar los brazos.",
          "en": "Strap on a backpack with 5-10 kg close to your back. Hang with straight arms and pull your shoulders down. Pull until your chin passes the bar without swinging. Lower with control until your arms are straight."
        }
      }
    }
  },
  {
    "slugs": [
      "australian_pullup"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Túmbate bajo una barra baja o una mesa firme y agárrate algo más ancho que los hombros. Pon el cuerpo recto de la cabeza a los talones. Tira hasta llevar el pecho a la barra juntando las escápulas. Baja despacio hasta estirar los brazos.",
          "en": "Lie under a low bar or a sturdy table and grip slightly wider than your shoulders. Make your body straight from head to heels. Pull your chest to the bar, squeezing your shoulder blades together. Lower slowly until your arms are straight."
        }
      }
    }
  },
  {
    "slugs": [
      "facepull"
    ],
    "fields": {
      "youtube": {
        "from": "Facepull exercise tutorial",
        "to": "seated cable row exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Siéntate, apoya los pies en los puntos de apoyo y agarra la barra con un agarre amplio. Tire de la pesa con un movimiento rápido hacia el ombligo, no hacia arriba. Durante el movimiento, mantén los brazos y los codos pegados al cuerpo. Junta los hombros. Deja que el peso baje lentamente hasta que tus brazos estén completamente estirados.",
          "en": "Sit down, put your feet on the supporting points and grab the bar with a wide grip. Pull the weight with a rapid movement towards your belly button, not upper. Keep your arms and elbows during the movement close to your body. Your shoulders are pulled together. Let the weight slowly down till your arms are completely stretched."
        },
        "to": {
          "es": "Siéntate con los pies en los apoyos y las rodillas algo flexionadas. Sujeta el agarre con los brazos estirados y la espalda recta. Tira hacia el ombligo con los codos cerca del cuerpo y junta las escápulas. Vuelve despacio hasta estirar los brazos, sin redondear la espalda.",
          "en": "Sit with your feet on the supports and your knees slightly bent. Hold the handle with straight arms and a flat back. Pull towards your belly button with your elbows close to your body and squeeze your shoulder blades together. Return slowly until your arms are straight, without rounding your back."
        }
      },
      "muscles": {
        "from": {
          "es": "Core, Biceps, Pantorrillas",
          "en": "Core, Biceps, Pantorrillas"
        },
        "to": {
          "es": "Espalda alta, Dorsales, Bíceps",
          "en": "Upper back, Lats, Biceps"
        }
      },
      "note": {
        "from": {
          "es": "Siéntate, apoya los pies en los puntos de apoyo y agarra la barra con un agarre amplio. Tire de la pesa con un movimiento rápido hacia el ombligo, no hacia arriba. Durante el movimiento, mantén los brazos y los codos pegados al cuerpo. Junta los hombros. Deja que el peso baje lentamente hasta que tu",
          "en": "Sit down, put your feet on the supporting points and grab the bar with a wide grip. Pull the weight with a rapid movement towards your belly button, not upper. Keep your arms and elbows during the movement close to your body. Your shoulders are pulled together. Let the weight slowly down till your a"
        },
        "to": {
          "es": "",
          "en": ""
        }
      }
    }
  },
  {
    "slugs": [
      "t_bar_row"
    ],
    "fields": {
      "youtube": {
        "from": "T-Bar row exercise tutorial",
        "to": "inverted row exercise tutorial"
      },
      "description": {
        "from": {
          "es": "Mantén el cuerpo recto, retrae las escápulas y lleva el pecho hacia la barra para un trabajo eficaz de espalda y tren superior.",
          "en": "Maintain a straight body, retract your shoulder blades, and pull your \nchest to the bar for an effective back and upper body workout."
        },
        "to": {
          "es": "Túmbate bajo una barra baja y sujétala algo más abierta que los hombros. Mantén el cuerpo recto de los talones a la cabeza. Tira hasta acercar el pecho a la barra y junta las escápulas. Baja con control hasta estirar los brazos.",
          "en": "Lie under a low bar and hold it slightly wider than your shoulders. Keep your body straight from heels to head. Pull until your chest is close to the bar and squeeze your shoulder blades together. Lower with control until your arms are straight."
        }
      },
      "muscles": {
        "from": {
          "es": "Biceps, Core, Trapecio, Dorsal",
          "en": "Biceps, Core, Trapecio, Dorsal"
        },
        "to": {
          "es": "Dorsales, Espalda alta, Bíceps, Core",
          "en": "Lats, Upper back, Biceps, Core"
        }
      },
      "note": {
        "from": {
          "es": "Mantén el cuerpo recto, retrae las escápulas y lleva el pecho hacia la barra para un trabajo eficaz de espalda y tren superior.",
          "en": "Maintain a straight body, retract your shoulder blades, and pull your \nchest to the bar for an effective back and upper body workout."
        },
        "to": {
          "es": "",
          "en": ""
        }
      }
    }
  },
  {
    "slugs": [
      "ring_dip_prog"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Apóyate en las anillas con los brazos estirados y las manos pegadas al cuerpo. Inclina un poco el torso y baja hasta que los hombros queden a la altura de los codos. Empuja hasta estirar los brazos y gira las palmas al frente. Si las anillas aún tiemblan mucho, haz fondos en paralelas con una mochila.",
          "en": "Support yourself on the rings with straight arms and your hands close to your body. Lean forward a little and lower until your shoulders are level with your elbows. Push until your arms are straight and turn your palms forward. If the rings still shake a lot, do parallel bar dips with a backpack."
        }
      }
    }
  },
  {
    "slugs": [
      "back_lever"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Cuélgate de la barra, recoge las rodillas al pecho y pasa el cuerpo entre los brazos. Baja la cadera hasta que la espalda quede paralela al suelo, con los brazos estirados. Aguanta con el cuerpo encogido. Cuando controles 15 segundos, ve estirando las piernas poco a poco.",
          "en": "Hang from the bar, tuck your knees to your chest and pass your body between your arms. Lower your hips until your back is parallel to the floor, with straight arms. Hold in the tucked position. Once you control 15 seconds, extend your legs little by little."
        }
      }
    }
  },
  {
    "slugs": [
      "handstand_wall"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Apoya las manos a 10-15 cm de la pared, al ancho de los hombros. Lanza una pierna y deja que la otra la siga hasta tocar la pared con los talones. Empuja el suelo, aprieta abdomen y glúteos y no arquees la espalda. Baja una pierna detrás de la otra con control.",
          "en": "Place your hands 10-15 cm from the wall, shoulder-width apart. Kick one leg up and let the other follow until your heels touch the wall. Push the floor away, squeeze your abs and glutes and do not arch your back. Come down one leg after the other with control."
        }
      }
    }
  },
  {
    "slugs": [
      "human_flag_prog"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Agarra una barra vertical con el brazo de abajo estirado empujando y el de arriba tirando. Despega los pies con las rodillas recogidas al pecho. Mantén la cadera a la altura de los hombros y el cuerpo de lado. Cuando aguantes 10 segundos, estira una pierna y después las dos.",
          "en": "Grip a vertical pole with your bottom arm straight and pushing and your top arm pulling. Lift your feet with your knees tucked to your chest. Keep your hips level with your shoulders and your body side-on. Once you can hold 10 seconds, extend one leg and then both."
        }
      }
    }
  },
  {
    "slugs": [
      "lsit_30s"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Apoya las manos junto a la cadera, en el suelo o en paralelas. Estira los brazos y empuja los hombros hacia abajo hasta despegar la cadera. Levanta las piernas rectas y juntas a la altura de la cadera. Respira corto y aguanta 30 segundos sin doblar las rodillas.",
          "en": "Place your hands beside your hips, on the floor or on parallel bars. Straighten your arms and push your shoulders down until your hips lift. Raise your legs straight and together to hip height. Take short breaths and hold for 30 seconds without bending your knees."
        }
      }
    }
  },
  {
    "slugs": [
      "lsit_45"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Apoya las manos junto a la cadera, en el suelo o en paralelas. Estira los brazos y empuja los hombros hacia abajo hasta despegar la cadera. Levanta las piernas rectas y juntas a la altura de la cadera. Aguanta 45 segundos seguidos; si las piernas caen, para y descansa.",
          "en": "Place your hands beside your hips, on the floor or on parallel bars. Straighten your arms and push your shoulders down until your hips lift. Raise your legs straight and together to hip height. Hold for 45 seconds in a row; if your legs drop, stop and rest."
        }
      }
    }
  },
  {
    "slugs": [
      "lsit_full"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Coloca unas paralelas o dos sillas firmes a los lados de la cadera. Empuja con los brazos estirados hasta despegar el cuerpo. Levanta las piernas rectas a la altura de la cadera, o con las rodillas dobladas si aún no llegas. Aguanta con los hombros lejos de las orejas.",
          "en": "Set parallettes or two sturdy chairs at the sides of your hips. Push with straight arms until your body lifts. Raise your legs straight to hip height, or with bent knees if you are not there yet. Hold with your shoulders away from your ears."
        }
      }
    }
  },
  {
    "slugs": [
      "lsit_prog"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Siéntate con las piernas estiradas y las manos junto a la cadera. Empuja el suelo con los brazos rectos hasta despegar la cadera, con los talones apoyados. Levanta una pierna y aguanta unos segundos. Alterna las piernas hasta poder levantar las dos a la vez.",
          "en": "Sit with your legs straight and your hands beside your hips. Push the floor with straight arms until your hips lift, keeping your heels down. Raise one leg and hold for a few seconds. Alternate legs until you can lift both at once."
        }
      }
    }
  },
  {
    "slugs": [
      "muscleup_real"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Cuélgate con las manos algo más abiertas que los hombros. Tira explosivo llevando la barra hacia la parte baja del pecho. Pasa rápido los codos por encima de la barra e inclina el pecho hacia delante. Empuja hasta estirar los brazos y baja con control; si aún no llegas, haz 5 negativas muy lentas.",
          "en": "Hang with your hands slightly wider than your shoulders. Pull explosively, bringing the bar towards your lower chest. Move your elbows quickly over the bar and lean your chest forward. Push until your arms are straight and lower with control; if you are not there yet, do 5 very slow negatives."
        }
      }
    }
  },
  {
    "slugs": [
      "skill_complex"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Elige 3 skills que estés trabajando, por ejemplo handstand, L-sit y front lever. Haz una serie corta de cada una con buena técnica. Descansa lo que necesites entre ellas. Para antes de perder la forma: aquí cuenta la calidad, no el cansancio.",
          "en": "Choose 3 skills you are working on, for example handstand, L-sit and front lever. Do a short set of each with good form. Rest as long as you need between them. Stop before your form breaks: quality matters here, not fatigue."
        }
      }
    }
  },
  {
    "slugs": [
      "strength_test"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "",
          "en": ""
        },
        "to": {
          "es": "Calienta bien y haz las pruebas con descanso completo entre ellas. Mide tus dominadas máximas, flexiones máximas, segundos de L-sit y pistol squats máximas. Cuenta solo las repeticiones limpias. Apunta el resultado y compáralo con el del mes anterior.",
          "en": "Warm up well and rest fully between tests. Measure your maximum pull-ups, maximum push-ups, L-sit seconds and maximum pistol squats. Count only clean repetitions. Write down the result and compare it with last month."
        }
      }
    }
  },
  {
    "slugs": [
      "3_4_sit_up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca arriba con las rodillas flexionadas y los pies apoyados. Coloca las manos junto a la cabeza, sin tirar del cuello. Sube el torso hasta unas tres cuartas partes del recorrido, sin llegar a sentarte del todo. Baja despacio y empieza la siguiente repetición sin relajar el abdomen.",
          "en": "Lie on your back with your knees bent and your feet flat. Place your hands beside your head without pulling your neck. Raise your torso about three quarters of the way, without sitting up fully. Lower slowly and start the next rep without relaxing your abs."
        }
      }
    }
  },
  {
    "slugs": [
      "half_sit_up_male"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca arriba con las rodillas flexionadas y los pies apoyados. Contrae el abdomen y despega primero los hombros y luego la espalda alta. Para a mitad del recorrido, con el torso a unos 45 grados. Haz una pausa y baja despacio, vértebra a vértebra.",
          "en": "Lie on your back with your knees bent and your feet flat. Brace your abs and lift your shoulders first, then your upper back. Stop halfway, with your torso at about 45 degrees. Pause, then lower slowly, one vertebra at a time."
        }
      }
    }
  },
  {
    "slugs": [
      "prisoner_half_sit_up_male"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Lie flat on your back with your knees bent and feet flat on the ground. Place your hands behind your head with your elbows pointing outwards. Engaging your abs, slowly lift your upper body off the ground, curling forward until your torso is at a 45-degree angle. Pause for a moment at the top, then slowly lower your upper body back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca arriba con las rodillas flexionadas. Entrelaza las manos detrás de la cabeza y mantén los codos abiertos todo el tiempo. Sube el torso hasta la mitad del recorrido con la fuerza del abdomen, sin empujar la cabeza con las manos. Haz una pausa y baja despacio con los codos aún abiertos.",
          "en": "Lie on your back with your knees bent. Lace your hands behind your head and keep your elbows wide the whole time. Raise your torso halfway using your abs, without pushing your head with your hands. Pause, then lower slowly with your elbows still wide."
        }
      }
    }
  },
  {
    "slugs": [
      "scissor_jumps_male"
    ],
    "fields": {
      "name": {
        "from": {
          "es": "Saltos de tijera (hombre)",
          "en": "Scissor jumps (male)"
        },
        "to": {
          "es": "Saltos cruzando las piernas",
          "en": "Scissor jumps (male)"
        }
      }
    }
  },
  {
    "slugs": [
      "star_jumps",
      "star-jumps"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Salto explosivo extendiendo brazos y piernas en forma de estrella. Trabaja coordinación y cardio de cuerpo completo.",
          "en": "Explosive jump extending arms and legs into a star shape. Works coordination and full-body cardio."
        },
        "to": {
          "es": "De pie, con los pies juntos y los brazos a los lados, flexiona un poco las rodillas. Salta con fuerza y abre brazos y piernas en el aire para formar una estrella. Vuelve a juntarlos antes de caer. Aterriza suave, con las rodillas flexionadas, y enlaza la siguiente repetición.",
          "en": "Stand with your feet together and your arms by your sides, then bend your knees slightly. Jump up hard and spread your arms and legs in the air to form a star. Bring them back in before you land. Land softly with bent knees and go straight into the next rep."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_incline_row"
    ],
    "fields": {
      "name": {
        "from": {
          "es": "Remo inclinado con mancuernas",
          "en": "Dumbbell incline row"
        },
        "to": {
          "es": "Remo con mancuernas en banco inclinado",
          "en": "Dumbbell incline row"
        }
      }
    }
  },
  {
    "slugs": [
      "kettlebell_seesaw_press"
    ],
    "fields": {
      "name": {
        "from": {
          "es": "Press alterno con kettlebell",
          "en": "Kettlebell seesaw press"
        },
        "to": {
          "es": "Press en balancín con kettlebell",
          "en": "Kettlebell seesaw press"
        }
      }
    }
  },
  {
    "slugs": [
      "cable_triceps_pushdown_v_bar_with_arm_blaster"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Coloca un accesorio en V en la máquina de cable en el ajuste más alto. Ponte de pie frente a la máquina de cable con los pies separados a la altura de los hombros. Agarra el accesorio en V con un agarre prono, con las palmas hacia abajo y las manos separadas a la altura de los hombros. Mantén los codos cerca de los costados y los brazos superiores quietos durante todo el ejercicio. Activa los tríceps y exhala mientras empujas el accesorio en V hacia abajo hasta que los brazos estén completamente extendidos. Haz una pausa breve en la parte baja del movimiento, apretando los tríceps. Inhala mientras regresas lentamente el accesorio en V a la posición inicial, manteniendo el control. Repite el número de repeticiones deseado.",
          "en": "Attach a v-bar attachment to the cable machine at the highest setting. Stand facing the cable machine with your feet shoulder-width apart. Grasp the v-bar with an overhand grip, palms facing down, and your hands shoulder-width apart. Keep your elbows close to your sides and your upper arms stationary throughout the exercise. Engage your triceps and exhale as you push the v-bar down until your arms are fully extended. Pause for a moment at the bottom of the movement, squeezing your triceps. Inhale as you slowly return the v-bar to the starting position, maintaining control. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ajusta el arm blaster a la altura del abdomen y apoya los codos en sus huecos. Sujeta la barra en V de una polea alta con las palmas hacia abajo. Estira los brazos hacia abajo sin despegar los codos del soporte y aprieta el tríceps. Vuelve despacio hasta que los codos queden a unos 90 grados.",
          "en": "Set the arm blaster at stomach height and rest your elbows in its grooves. Hold the V-bar of a high pulley with your palms facing down. Straighten your arms downwards without lifting your elbows off the support and squeeze your triceps. Return slowly until your elbows are at about 90 degrees."
        }
      }
    }
  },
  {
    "slugs": [
      "oblique_hanging_knee_raise",
      "oblique-hanging-knee-raise"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Colgado, sube las rodillas hacia un lado alternando. Añade trabajo de oblicuos a la elevación de rodillas estándar.",
          "en": "Hanging, bring your knees to one side alternating. Adds oblique work to the standard knee raise."
        },
        "to": {
          "es": "Cuélgate de la barra con los brazos estirados y los hombros activos. Sube las rodillas en diagonal hacia un lado, acercando la cadera a las costillas. Baja despacio sin balancearte. Alterna de lado en cada repetición.",
          "en": "Hang from the bar with straight arms and active shoulders. Bring your knees up diagonally to one side, moving your hip towards your ribs. Lower slowly without swinging. Switch sides on each rep."
        }
      }
    }
  },
  {
    "slugs": [
      "plank"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Posición estática de tabla con antebrazos apoyados. Mantén el core apretado y el cuerpo en línea recta.",
          "en": "Static forearm plank position. Keep your core tight and body in a straight line."
        },
        "to": {
          "es": "Apoya los antebrazos en el suelo con los codos bajo los hombros. Estira las piernas y apoya la punta de los pies. Aprieta abdomen y glúteos para formar una línea recta de la cabeza a los talones. Respira y para cuando la cadera empiece a caer.",
          "en": "Rest your forearms on the floor with your elbows under your shoulders. Straighten your legs and tuck your toes. Squeeze your abs and glutes to make a straight line from head to heels. Keep breathing and stop when your hips start to drop."
        }
      }
    }
  },
  {
    "slugs": [
      "ring_plank",
      "ring-plank"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Plank con manos o antebrazos en anillas. La inestabilidad de las anillas multiplica la activación de los estabilizadores del core.",
          "en": "Plank with hands or forearms on rings. The ring instability multiplies core stabilizer activation."
        },
        "to": {
          "es": "Coloca las anillas a pocos centímetros del suelo y sujétalas con las manos bajo los hombros. Estira las piernas y los brazos. Aprieta abdomen y glúteos y mantén las anillas quietas y cerca del cuerpo. Aguanta sin que la cadera caiga.",
          "en": "Set the rings a few centimetres off the floor and hold them with your hands under your shoulders. Straighten your legs and arms. Squeeze your abs and glutes and keep the rings still and close to your body. Hold without letting your hips drop."
        }
      }
    }
  },
  {
    "slugs": [
      "crab_walk",
      "crab-walk"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Desplazamiento boca arriba apoyado en manos y pies. Activa tríceps, core y movilidad de cadera.",
          "en": "Moving face-up supported on hands and feet. Activates triceps, core, and hip mobility."
        },
        "to": {
          "es": "Siéntate con las manos apoyadas detrás de ti y los pies en el suelo. Levanta la cadera. Avanza moviendo a la vez una mano y el pie contrario. Mantén el pecho abierto y la cadera alta, y vuelve hacia atrás igual.",
          "en": "Sit with your hands on the floor behind you and your feet flat. Lift your hips. Move forward by stepping one hand and the opposite foot together. Keep your chest open and your hips high, then go back the same way."
        }
      }
    }
  },
  {
    "slugs": [
      "side_lying_hip_adduction_male"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Túmbate de lado con las piernas rectas y apiladas una sobre la otra. Coloca el brazo de abajo bajo la cabeza para apoyarte. Activa los aductores y levanta la pierna de arriba lo más alto posible sin rotar las caderas ni inclinarte hacia atrás. Haz una pausa por un momento en la posición alta, luego baja lentamente la pierna de nuevo a la posición inicial. Repite el número de repeticiones deseado, luego cambia de lado.",
          "en": "Lie on your side with your legs straight and stacked on top of each other. Place your bottom arm under your head for support. Engage your adductors and lift your top leg as high as possible without rotating your hips or leaning backward. Pause for a moment at the top, then slowly lower your leg back down to the starting position. Repeat for the desired number of repetitions, then switch sides."
        },
        "to": {
          "es": "Túmbate de lado con la pierna de abajo estirada. Cruza la pierna de arriba por delante y apoya ese pie en el suelo. Sube la pierna de abajo con la fuerza de la cara interna del muslo. Haz una pausa, baja despacio y cambia de lado al terminar.",
          "en": "Lie on your side with your bottom leg straight. Cross your top leg in front and place that foot on the floor. Lift your bottom leg using your inner thigh. Pause, lower slowly and switch sides when you finish."
        }
      }
    }
  },
  {
    "slugs": [
      "bulgarian_adv",
      "bulgarian-split-jump"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Bulgarian split squat con salto explosivo desde la posición baja. Máxima potencia unilateral de pierna.",
          "en": "Bulgarian split squat with explosive jump from the bottom. Maximum unilateral leg power."
        },
        "to": {
          "es": "Apoya el empeine de un pie en un banco detrás de ti y adelanta el otro pie. Baja con control hasta que el muslo delantero quede casi paralelo al suelo. Empuja con fuerza y salta. Aterriza suave sobre el mismo pie, con la rodilla flexionada, y repite antes de cambiar de lado.",
          "en": "Rest the top of one foot on a bench behind you and step the other foot forward. Lower with control until your front thigh is almost parallel to the floor. Push hard and jump. Land softly on the same foot with your knee bent, and finish your reps before switching sides."
        }
      }
    }
  },
  {
    "slugs": [
      "calf_uni",
      "single-leg-calf-raise"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Elevación de talón con una sola pierna. Duplica la carga y corrige desbalances entre piernas.",
          "en": "Single-leg heel raise. Doubles the load and corrects imbalances between legs."
        },
        "to": {
          "es": "Ponte de pie sobre una pierna, con una mano en la pared para mantener el equilibrio. Eleva el talón todo lo que puedas. Aprieta un segundo arriba y baja despacio. Termina las repeticiones y cambia de pierna.",
          "en": "Stand on one leg with a hand on the wall for balance. Raise your heel as high as you can. Squeeze for a second at the top and lower slowly. Finish your reps and switch legs."
        }
      }
    }
  },
  {
    "slugs": [
      "deficit_calf_raise",
      "deficit-calf-raise"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Elevación de talón desde un escalón permitiendo bajar más allá del nivel del suelo. Aumenta el rango de movimiento completo.",
          "en": "Heel raise from a step allowing the heel to drop below floor level. Increases full range of motion."
        },
        "to": {
          "es": "Apoya la punta de los pies en un escalón, con los talones en el aire. Sujétate a algo estable. Baja los talones por debajo del escalón hasta notar el estiramiento. Sube todo lo que puedas, aprieta un segundo y repite despacio.",
          "en": "Stand with the balls of your feet on a step and your heels in the air. Hold on to something stable. Lower your heels below the step until you feel the stretch. Rise as high as you can, squeeze for a second and repeat slowly."
        }
      }
    }
  },
  {
    "slugs": [
      "tibialis_raise",
      "tibialis-raise"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Elevación de la punta del pie apoyado en los talones. Fortalece el tibial anterior para prevenir dolor de espinillas.",
          "en": "Toe raise while standing on your heels. Strengthens the tibialis anterior to prevent shin splints."
        },
        "to": {
          "es": "Apoya la espalda en una pared y adelanta los pies un paso. Mantén las piernas estiradas y los talones en el suelo. Levanta la punta de los pies hacia las espinillas. Aprieta un segundo y baja despacio.",
          "en": "Lean your back against a wall and step your feet forward. Keep your legs straight and your heels on the floor. Lift your toes towards your shins. Squeeze for a second and lower slowly."
        }
      }
    }
  },
  {
    "slugs": [
      "calf_raises_bilateral",
      "calf-raises-bilateral"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Elevación de talones con ambos pies. Ejercicio base para fortalecer gastrocnemio y sóleo.",
          "en": "Heel raises with both feet. Base exercise for strengthening the gastrocnemius and soleus."
        },
        "to": {
          "es": "De pie, con los pies al ancho de la cadera, reparte el peso entre las dos piernas. Eleva los talones todo lo que puedas empujando con el dedo gordo. Haz una pausa de un segundo arriba. Baja despacio hasta apoyar los talones.",
          "en": "Stand with your feet hip-width apart and your weight even on both legs. Raise your heels as high as you can, pushing through your big toes. Pause for a second at the top. Lower slowly until your heels touch the floor."
        }
      }
    }
  },
  {
    "slugs": [
      "hip_thrust_bodyweight",
      "hip-thrust-bodyweight"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Empuje de cadera con la espalda apoyada en un banco. El mejor ejercicio para activar glúteos al máximo.",
          "en": "Hip thrust with upper back on a bench. The best exercise for maximum glute activation."
        },
        "to": {
          "es": "Apoya la parte alta de la espalda en un banco, con las rodillas flexionadas y los pies en el suelo. Mete la barbilla y aprieta el abdomen. Empuja con los talones y sube la cadera hasta alinear hombros, cadera y rodillas. Aprieta los glúteos un segundo y baja con control.",
          "en": "Rest your upper back on a bench with your knees bent and your feet flat. Tuck your chin and brace your abs. Push through your heels and lift your hips until your shoulders, hips and knees line up. Squeeze your glutes for a second and lower with control."
        }
      }
    }
  },
  {
    "slugs": [
      "jumping_lunge",
      "jumping-lunge"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Zancadas alternando piernas con salto entre cada repetición. Combina fuerza explosiva con coordinación.",
          "en": "Alternating lunges with a jump between each rep. Combines explosive strength with coordination."
        },
        "to": {
          "es": "Baja en zancada con una pierna delante y la otra detrás. Salta con fuerza y cambia las piernas en el aire. Aterriza suave con las rodillas flexionadas y el torso erguido. Baja con control y salta de nuevo.",
          "en": "Lower into a lunge with one leg in front and the other behind. Jump hard and switch legs in the air. Land softly with bent knees and an upright torso. Lower with control and jump again."
        }
      }
    }
  },
  {
    "slugs": [
      "skaters",
      "skater-jumps-cardio"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Saltos laterales de una pierna a otra imitando el movimiento de un patinador. Trabaja glúteo medio, equilibrio y cardio.",
          "en": "Lateral single-leg jumps mimicking a skating motion. Works glute medius, balance, and cardio."
        },
        "to": {
          "es": "De pie sobre una pierna, flexiona un poco la rodilla. Salta de lado y cae sobre la otra pierna. Lleva la pierna libre por detrás sin apoyarla y frena con la cadera atrás. Salta hacia el otro lado con un ritmo constante.",
          "en": "Stand on one leg with your knee slightly bent. Jump sideways and land on the other leg. Sweep your free leg behind you without resting it, and absorb the landing with your hips back. Jump to the other side at a steady rhythm."
        }
      }
    }
  },
  {
    "slugs": [
      "weighted_pistol_squat",
      "weighted-pistol-squat"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Pistol squat con peso adicional (chaleco lastrado). La progresión final de fuerza unilateral de piernas.",
          "en": "Pistol squat with added weight (weighted vest). The ultimate unilateral leg strength progression."
        },
        "to": {
          "es": "Ponte un chaleco lastrado o sujeta un peso delante del pecho. Estira una pierna al frente. Baja con control sobre la otra pierna, con el talón apoyado y la rodilla alineada con el pie. Empuja el suelo para subir y cambia de lado al terminar.",
          "en": "Wear a weighted vest or hold a weight in front of your chest. Extend one leg forward. Lower with control on the other leg, keeping your heel down and your knee in line with your foot. Push the floor away to stand up, and switch sides when you finish."
        }
      }
    }
  },
  {
    "slugs": [
      "pistol_vol",
      "pistol-squat-volume"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Pistol squat con enfoque en repeticiones y volumen de entrenamiento. Consolida la técnica con series más largas.",
          "en": "Pistol squat focused on reps and training volume. Consolidates technique through longer sets."
        },
        "to": {
          "es": "Estira una pierna al frente y los brazos hacia delante para equilibrarte. Baja sobre la otra pierna hasta el fondo, sin levantar el talón. Sube sin impulso. Mantén el mismo ritmo en toda la serie y para si pierdes la técnica.",
          "en": "Extend one leg forward and reach your arms out for balance. Lower all the way down on the other leg without lifting your heel. Stand up without using momentum. Keep the same pace for the whole set and stop if your form breaks."
        }
      }
    }
  },
  {
    "slugs": [
      "box_jump_2",
      "box-jump"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Salto explosivo desde el suelo a un cajón. Desarrolla potencia de tren inferior y coordinación.",
          "en": "Explosive jump from the floor onto a box. Develops lower-body power and coordination."
        },
        "to": {
          "es": "Colócate a un paso de un cajón estable. Flexiona las rodillas y lleva los brazos atrás. Salta con fuerza y cae con los dos pies enteros sobre el cajón, con las rodillas flexionadas. Ponte de pie y baja andando, sin saltar.",
          "en": "Stand one step away from a stable box. Bend your knees and swing your arms back. Jump hard and land with both feet fully on the box and your knees bent. Stand up tall and step down instead of jumping."
        }
      }
    }
  },
  {
    "slugs": [
      "single_leg_box_jump",
      "single-leg-box-jump"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Salto al cajón impulsándote con una sola pierna. El ejercicio pliométrico unilateral más avanzado.",
          "en": "Box jump driving off a single leg. The most advanced unilateral plyometric exercise."
        },
        "to": {
          "es": "Empieza con un cajón bajo y estable. Apóyate en una pierna y flexiona la rodilla. Impúlsate con los brazos, salta y cae suave sobre el cajón con el pie entero. Baja andando y termina las repeticiones antes de cambiar de pierna.",
          "en": "Start with a low, stable box. Stand on one leg and bend your knee. Swing your arms, jump and land softly on the box with your whole foot. Step down and finish your reps before switching legs."
        }
      }
    }
  },
  {
    "slugs": [
      "broad_jump",
      "broad-jump"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Salto horizontal explosivo cubriendo la mayor distancia posible. Enfatiza cadena posterior y potencia de empuje.",
          "en": "Explosive horizontal jump covering maximum distance. Emphasizes posterior chain and push-off power."
        },
        "to": {
          "es": "De pie, con los pies al ancho de la cadera, lleva los brazos y la cadera hacia atrás. Lanza los brazos al frente y salta lo más lejos que puedas. Aterriza con los dos pies, las rodillas flexionadas y la cadera atrás. Estabilízate antes del siguiente salto.",
          "en": "Stand with your feet hip-width apart and swing your arms and hips back. Throw your arms forward and jump as far as you can. Land on both feet with your knees bent and your hips back. Get stable before the next jump."
        }
      }
    }
  },
  {
    "slugs": [
      "tuck_jumps",
      "tuck-jumps-cardio"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Salto vertical llevando las rodillas al pecho en el aire. Ejercicio pliométrico de alta intensidad cardiovascular.",
          "en": "Vertical jump bringing knees to chest in the air. High-intensity plyometric cardio exercise."
        },
        "to": {
          "es": "De pie, con los pies al ancho de la cadera, flexiona un poco las rodillas. Salta alto y lleva las rodillas hacia el pecho. Estira las piernas antes de caer. Aterriza suave con las rodillas flexionadas y enlaza el siguiente salto.",
          "en": "Stand with your feet hip-width apart and bend your knees slightly. Jump high and bring your knees towards your chest. Straighten your legs before landing. Land softly with bent knees and go into the next jump."
        }
      }
    }
  },
  {
    "slugs": [
      "bulgarian",
      "bulgarian-split-squat"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Sentadilla dividida con el pie trasero elevado en un banco. Gran demanda de fuerza unilateral y estabilidad.",
          "en": "Split squat with the rear foot elevated on a bench. High unilateral strength and stability demand."
        },
        "to": {
          "es": "Apoya el empeine de un pie en un banco detrás de ti y adelanta el otro pie. Baja recto hasta que el muslo delantero quede casi paralelo al suelo. Mantén la rodilla alineada con el pie. Empuja con todo el pie para subir y cambia de lado al terminar.",
          "en": "Rest the top of one foot on a bench behind you and step the other foot forward. Lower straight down until your front thigh is almost parallel to the floor. Keep your knee in line with your foot. Push through your whole foot to rise, and switch sides when you finish."
        }
      }
    }
  },
  {
    "slugs": [
      "jump_squat",
      "jump-squat"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Sentadilla explosiva saltando desde la posición baja. Desarrolla potencia y capacidad de salto.",
          "en": "Explosive squat jumping from the bottom position. Builds lower-body power and jump capacity."
        },
        "to": {
          "es": "De pie, con los pies al ancho de los hombros, baja a una sentadilla con la espalda recta. Empuja el suelo con fuerza y salta todo lo que puedas. Aterriza suave con las rodillas flexionadas. Baja de inmediato a la siguiente repetición.",
          "en": "Stand with your feet shoulder-width apart and squat down with a flat back. Push the floor away hard and jump as high as you can. Land softly with your knees bent. Go straight down into the next rep."
        }
      }
    }
  },
  {
    "slugs": [
      "squat_pause",
      "pause-squat"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Sentadilla con pausa de 3 segundos en la posición más baja. Elimina el impulso y aumenta el tiempo bajo tensión.",
          "en": "Squat with a 3-second hold at the bottom. Eliminates momentum and increases time under tension."
        },
        "to": {
          "es": "De pie, con los pies al ancho de los hombros, baja hasta el fondo de la sentadilla. Quédate quieto tres segundos con el pecho alto y el abdomen firme. No rebotes ni te relajes abajo. Sube empujando con todo el pie.",
          "en": "Stand with your feet shoulder-width apart and lower to the bottom of your squat. Stay still for three seconds with your chest up and your abs braced. Do not bounce or relax at the bottom. Stand up by pushing through your whole foot."
        }
      }
    }
  },
  {
    "slugs": [
      "step_up",
      "explosive-step-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Step-up con impulso explosivo para elevar la rodilla arriba del cajón. Desarrolla potencia unilateral.",
          "en": "Step-up with explosive drive to lift the knee above the box. Builds unilateral power."
        },
        "to": {
          "es": "Apoya un pie entero sobre un cajón estable. Empuja con esa pierna con fuerza y sube la otra rodilla por encima del cajón. Quédate un instante en equilibrio arriba. Baja con control y repite antes de cambiar de lado.",
          "en": "Place one whole foot on a stable box. Push hard with that leg and drive your other knee up above the box. Balance for a moment at the top. Step down with control and finish your reps before switching sides."
        }
      }
    }
  },
  {
    "slugs": [
      "step_up_2",
      "step-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Sube a un cajón impulsándote con una sola pierna. Trabaja fuerza unilateral y estabilidad de rodilla.",
          "en": "Step onto a box driving through one leg. Works unilateral strength and knee stability."
        },
        "to": {
          "es": "Apoya un pie entero sobre un cajón estable. Inclina un poco el torso y sube empujando con esa pierna, sin impulsarte con la de abajo. Estira la cadera arriba. Baja despacio y cambia de pierna al terminar.",
          "en": "Place one whole foot on a stable box. Lean forward slightly and step up by pushing with that leg, without springing off the lower one. Straighten your hips at the top. Lower slowly and switch legs when you finish."
        }
      }
    }
  },
  {
    "slugs": [
      "walking_lunge",
      "walking-lunge"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Zancadas continuas avanzando con cada paso. Añade un componente de equilibrio dinámico y coordinación.",
          "en": "Continuous lunges moving forward with each step. Adds dynamic balance and coordination demands."
        },
        "to": {
          "es": "De pie, da un paso largo hacia delante. Baja hasta que la rodilla de atrás casi toque el suelo. Empuja con el pie delantero y lleva la pierna de atrás al siguiente paso. Avanza con el torso erguido y pasos iguales.",
          "en": "Stand tall and take a long step forward. Lower until your back knee almost touches the floor. Push through your front foot and bring your back leg into the next step. Keep moving forward with an upright torso and even steps."
        }
      }
    }
  },
  {
    "slugs": [
      "forward_lunge",
      "forward-lunge"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Zancada básica dando un paso al frente y bajando la rodilla trasera. Fundamento de todos los ejercicios de zancada.",
          "en": "Basic lunge stepping forward and lowering the rear knee. Foundation for all lunge variations."
        },
        "to": {
          "es": "De pie, da un paso largo hacia delante. Baja la rodilla de atrás hasta casi tocar el suelo, con el torso erguido. Mantén la rodilla delantera alineada con el pie. Empuja con el pie delantero para volver y cambia de pierna.",
          "en": "Stand tall and take a long step forward. Lower your back knee until it almost touches the floor, with your torso upright. Keep your front knee in line with your foot. Push off your front foot to return and switch legs."
        }
      }
    }
  },
  {
    "slugs": [
      "reverse_lunge",
      "reverse-lunge"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Zancada dando un paso hacia atrás. Menos estrés en la rodilla delantera y mayor activación de glúteos e isquiotibiales.",
          "en": "Lunge stepping backward. Less stress on the front knee with greater glute and hamstring activation."
        },
        "to": {
          "es": "De pie, da un paso largo hacia atrás. Baja la rodilla de atrás hasta casi tocar el suelo. Carga el peso en el pie delantero y mantén el talón apoyado. Empuja con ese pie para volver y termina las repeticiones antes de cambiar.",
          "en": "Stand tall and take a long step back. Lower your back knee until it almost touches the floor. Keep your weight on your front foot with the heel down. Push through that foot to return, and finish your reps before switching sides."
        }
      }
    }
  },
  {
    "slugs": [
      "lateral_lunge",
      "lateral-lunge"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Zancada lateral con una pierna extendida. Trabaja aductores y movilidad de cadera en el plano frontal.",
          "en": "Side lunge with one leg extended. Works adductors and hip mobility in the frontal plane."
        },
        "to": {
          "es": "De pie, da un paso amplio hacia un lado. Lleva la cadera atrás y flexiona esa rodilla, con la otra pierna estirada. Mantén los dos pies apoyados y el pecho alto. Empuja para volver al centro y cambia de lado.",
          "en": "Stand tall and take a wide step to one side. Push your hips back and bend that knee while the other leg stays straight. Keep both feet flat and your chest up. Push back to the centre and switch sides."
        }
      }
    }
  },
  {
    "slugs": [
      "donkey_kick",
      "donkey-kick"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "En cuadrupedia, extiende una pierna hacia atrás y arriba con la rodilla flexionada. Aísla el glúteo mayor en extensión de cadera.",
          "en": "On all fours, extend one leg back and up with knee bent. Isolates the glute max in hip extension."
        },
        "to": {
          "es": "Ponte a cuatro patas con las manos bajo los hombros. Aprieta el abdomen. Con la rodilla flexionada, sube un talón hacia el techo hasta alinear el muslo con el torso. Aprieta el glúteo un segundo, baja despacio y no arquees la espalda.",
          "en": "Get on your hands and knees with your hands under your shoulders. Brace your abs. With your knee bent, drive one heel towards the ceiling until your thigh lines up with your torso. Squeeze your glute for a second, lower slowly and do not arch your back."
        }
      }
    }
  },
  {
    "slugs": [
      "glute_bridge",
      "glute-bridge"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Elevación de cadera tumbado boca arriba con pies apoyados. Aprieta los glúteos arriba y baja controladamente.",
          "en": "Hip raise lying face up with feet planted. Squeeze glutes at the top and lower with control."
        },
        "to": {
          "es": "Túmbate boca arriba con las rodillas flexionadas y los pies cerca de la cadera. Aprieta el abdomen. Empuja con los talones y sube la cadera hasta alinear hombros, cadera y rodillas. Aprieta los glúteos un segundo y baja despacio.",
          "en": "Lie on your back with your knees bent and your feet close to your hips. Brace your abs. Push through your heels and lift your hips until your shoulders, hips and knees line up. Squeeze your glutes for a second and lower slowly."
        }
      }
    }
  },
  {
    "slugs": [
      "glute_bridge_march",
      "glute-bridge-march"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Puente de glúteos alternando elevación de rodillas como si marcharas. Desafía la estabilidad del core y la cadera.",
          "en": "Glute bridge alternating knee raises as if marching. Challenges core and hip stability."
        },
        "to": {
          "es": "Túmbate boca arriba y sube la cadera a la posición de puente. Levanta un pie y lleva la rodilla hacia el pecho. Apóyalo y cambia de pierna, como si marcharas. Mantén la cadera alta y nivelada todo el tiempo.",
          "en": "Lie on your back and lift your hips into a bridge. Lift one foot and bring your knee towards your chest. Put it down and switch legs, as if you were marching. Keep your hips high and level the whole time."
        }
      }
    }
  },
  {
    "slugs": [
      "elevated_glute_bridge",
      "elevated-glute-bridge"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Puente con pies apoyados en un banco para mayor rango de movimiento. Aumenta la activación de glúteos e isquiotibiales.",
          "en": "Bridge with feet on a bench for greater range of motion. Increases glute and hamstring activation."
        },
        "to": {
          "es": "Túmbate boca arriba con los talones apoyados en un banco y las rodillas flexionadas. Aprieta el abdomen. Empuja con los talones y sube la cadera hasta alinear hombros, cadera y rodillas. Aprieta un segundo y baja con control.",
          "en": "Lie on your back with your heels on a bench and your knees bent. Brace your abs. Push through your heels and lift your hips until your shoulders, hips and knees line up. Squeeze for a second and lower with control."
        }
      }
    }
  },
  {
    "slugs": [
      "glute_bridge_uni",
      "single-leg-glute-bridge"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Puente de glúteos con una sola pierna apoyada. Duplica la carga por glúteo y corrige desbalances.",
          "en": "Glute bridge with one leg planted. Doubles the load per glute and corrects imbalances."
        },
        "to": {
          "es": "Túmbate boca arriba con un pie apoyado y la otra pierna estirada. Aprieta el abdomen. Empuja con el talón y sube la cadera sin que se incline hacia un lado. Aprieta el glúteo un segundo, baja despacio y cambia de pierna al terminar.",
          "en": "Lie on your back with one foot planted and the other leg straight. Brace your abs. Push through your heel and lift your hips without letting them tilt. Squeeze your glute for a second, lower slowly and switch legs when you finish."
        }
      }
    }
  },
  {
    "slugs": [
      "childs_pose",
      "childs-pose-traction"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Postura del niño extendiendo los brazos al frente y tirando hacia atrás con las caderas. Estira dorsales, espalda baja y caderas.",
          "en": "Child's pose reaching arms forward while pulling hips back. Stretches lats, lower back, and hips."
        },
        "to": {
          "es": "Ponte de rodillas y siéntate sobre los talones. Inclina el torso y estira los brazos al frente. Clava las manos en el suelo mientras llevas la cadera hacia atrás. Respira hondo y nota cómo se alargan la espalda y los costados.",
          "en": "Kneel and sit back on your heels. Lean forward and reach your arms out in front. Anchor your hands on the floor while you pull your hips back. Breathe deeply and feel your back and sides lengthen."
        }
      }
    }
  },
  {
    "slugs": [
      "hip_circles",
      "hip-circles"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "De pie, dibuja círculos amplios con la cadera. Lubrica la articulación de la cadera y activa los glúteos.",
          "en": "Standing, draw large circles with your hips. Lubricates the hip joint and activates the glutes."
        },
        "to": {
          "es": "De pie, con los pies al ancho de los hombros, pon las manos en la cintura. Dibuja círculos amplios y lentos con la cadera. Mantén los pies apoyados y el torso relajado. Completa las repeticiones y cambia de dirección.",
          "en": "Stand with your feet shoulder-width apart and your hands on your waist. Draw large, slow circles with your hips. Keep your feet flat and your torso relaxed. Finish your reps and switch direction."
        }
      }
    }
  },
  {
    "slugs": [
      "worlds_stretch",
      "worlds-greatest-stretch"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Secuencia de estiramiento dinámico que combina zancada, rotación torácica y apertura de cadera.",
          "en": "Dynamic stretch sequence combining lunge, thoracic rotation, and hip opening."
        },
        "to": {
          "es": "Da una zancada larga y apoya las manos a los lados del pie delantero. Baja el codo de ese lado hacia el suelo. Después gira el torso y estira ese brazo hacia el techo, siguiéndolo con la mirada. Vuelve y repite antes de cambiar de lado.",
          "en": "Take a long lunge and place your hands beside your front foot. Lower the elbow on that side towards the floor. Then rotate your torso and reach that arm to the ceiling, following it with your eyes. Return and finish your reps before switching sides."
        }
      }
    }
  },
  {
    "slugs": [
      "quad_stretch",
      "quad-stretch"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "De pie, lleva el talón al glúteo sujetando el tobillo. Estira el cuádriceps y el flexor de cadera.",
          "en": "Standing, bring your heel to your glute holding the ankle. Stretches the quad and hip flexor."
        },
        "to": {
          "es": "De pie, apóyate en una pared si lo necesitas. Sujeta un tobillo y lleva el talón hacia el glúteo. Junta las rodillas y empuja un poco la cadera hacia delante. Mantén la posición sin arquear la espalda y cambia de pierna.",
          "en": "Stand tall and use a wall for support if you need it. Hold one ankle and bring your heel towards your glute. Keep your knees together and push your hips slightly forward. Hold without arching your back and switch legs."
        }
      }
    }
  },
  {
    "slugs": [
      "hip_flexor_stretch",
      "hip-flexor-stretch"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Posición de zancada con rodilla trasera en el suelo. Empuja la cadera hacia adelante para estirar el flexor de cadera.",
          "en": "Lunge position with rear knee on the floor. Push hips forward to stretch the hip flexor."
        },
        "to": {
          "es": "Apoya una rodilla en el suelo y adelanta el otro pie. Aprieta el glúteo de la pierna de atrás. Lleva la cadera hacia delante sin arquear la espalda. Mantén el estiramiento mientras respiras y cambia de lado.",
          "en": "Kneel on one knee with your other foot in front. Squeeze the glute of your back leg. Move your hips forward without arching your back. Hold the stretch while you breathe and switch sides."
        }
      }
    }
  },
  {
    "slugs": [
      "ankle_mobility",
      "ankle-mobility-drill"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Lleva la rodilla por delante de los dedos del pie de forma controlada. Mejora la dorsiflexión del tobillo para sentadillas profundas.",
          "en": "Drive the knee past the toes in a controlled motion. Improves ankle dorsiflexion for deep squats."
        },
        "to": {
          "es": "Coloca un pie adelantado, con el talón bien apoyado. Lleva la rodilla hacia delante, por encima de los dedos, sin levantar el talón. Haz una pausa cuando notes el límite y vuelve. Termina las repeticiones y cambia de pie.",
          "en": "Put one foot forward with your heel firmly down. Drive your knee forward over your toes without lifting your heel. Pause when you reach your limit and come back. Finish your reps and switch feet."
        }
      }
    }
  },
  {
    "slugs": [
      "glute_bridge_warmup",
      "glute-bridge-warmup"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Puente de glúteos con pocas repeticiones y sin carga como activación. Despierta los glúteos antes de sentadillas o peso muerto.",
          "en": "Light glute bridge reps as activation. Wakes up the glutes before squats or deadlifts."
        },
        "to": {
          "es": "Túmbate boca arriba con las rodillas flexionadas y los pies apoyados. Sube la cadera a un ritmo suave empujando con los talones. Aprieta los glúteos un segundo arriba y baja con control. No busques fatiga: solo prepara los glúteos para entrenar.",
          "en": "Lie on your back with your knees bent and your feet flat. Lift your hips at an easy pace by pushing through your heels. Squeeze your glutes for a second at the top and lower with control. Do not aim for fatigue: this only gets your glutes ready to train."
        }
      }
    }
  },
  {
    "slugs": [
      "cossack_squat",
      "cossack-squat"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Sentadilla lateral profunda con una pierna extendida al lado. Trabaja aductores, caderas y movilidad lateral.",
          "en": "Deep lateral squat with one leg extended to the side. Works adductors, hips, and lateral mobility."
        },
        "to": {
          "es": "Separa mucho los pies, con las puntas algo hacia fuera. Baja hacia un lado flexionando esa rodilla y deja la otra pierna estirada. Mantén apoyado el talón de la pierna flexionada y el pecho alto. Empuja para volver al centro y cambia de lado.",
          "en": "Set your feet very wide with your toes slightly out. Lower to one side by bending that knee and keep the other leg straight. Keep the heel of your bent leg down and your chest up. Push back to the centre and switch sides."
        }
      }
    }
  },
  {
    "slugs": [
      "chinup",
      "chin-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Dominada con palmas mirando hacia ti. Mayor activacion de biceps comparada con la dominada prona clasica.",
          "en": "Pull-up with palms facing you. Greater biceps activation compared to the standard pronated pull-up."
        },
        "to": {
          "es": "Cuélgate de la barra con las palmas hacia ti y las manos al ancho de los hombros. Baja los hombros y aprieta el abdomen. Tira hasta que la barbilla pase la barra, con los codos cerca del cuerpo. Baja con control hasta estirar los brazos.",
          "en": "Hang from the bar with your palms facing you and your hands shoulder-width apart. Pull your shoulders down and brace your abs. Pull until your chin clears the bar, keeping your elbows close to your body. Lower with control until your arms are straight."
        }
      }
    }
  },
  {
    "slugs": [
      "barbell_standing_reverse_grip_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con los pies separados a la altura de los hombros y sujeta una barra con un agarre supino, con las palmas hacia arriba. Mantén los codos cerca del torso y los brazos superiores quietos. Exhala y flexiona el peso contrayendo los bíceps, llevando la barra lo más cerca posible de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala y baja lentamente la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand up straight with your feet shoulder-width apart and hold a barbell with an underhand grip, palms facing up. Keep your elbows close to your torso and your upper arms stationary. Exhale and curl the weights while contracting your biceps, bringing the barbell as close to your shoulders as possible. Hold the contracted position for a brief pause as you squeeze your biceps. Inhale and slowly lower the barbell back to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ponte de pie con los pies separados a la altura de los hombros y sujeta una barra con un agarre prono, con las palmas hacia abajo. Mantén los codos cerca del torso y los brazos superiores quietos. Exhala y flexiona el peso contrayendo los bíceps, llevando la barra lo más cerca posible de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala y baja lentamente la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand up straight with your feet shoulder-width apart and hold a barbell with an overhand grip, palms facing down. Keep your elbows close to your torso and your upper arms stationary. Exhale and curl the weights while contracting your biceps, bringing the barbell as close to your shoulders as possible. Hold the contracted position for a brief pause as you squeeze your biceps. Inhale and slowly lower the barbell back to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_reverse_spider_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con la espalda recta, con una mancuerna en cada mano, las palmas hacia tu cuerpo y los brazos completamente extendidos. Manteniendo los brazos superiores fijos, exhala y levanta el peso mientras contraes los bíceps. Continúa levantando las mancuernas hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala y comienza a bajar lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand up straight with a dumbbell in each hand, palms facing your body and arms fully extended. Keeping your upper arms stationary, exhale and curl the weights while contracting your biceps. Continue to raise the dumbbells until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Inhale and slowly begin to lower the dumbbells back to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Túmbate boca abajo en un banco inclinado, con el pecho apoyado y los brazos colgando. Sujeta una mancuerna en cada mano con las palmas hacia abajo. Flexiona los codos sin mover la parte superior de los brazos. Aprieta un segundo y baja despacio hasta estirar los brazos.",
          "en": "Lie face down on an incline bench with your chest supported and your arms hanging. Hold a dumbbell in each hand with your palms facing down. Curl the weights without moving your upper arms. Squeeze for a second and lower slowly until your arms are straight."
        }
      }
    }
  },
  {
    "slugs": [
      "ez_barbell_reverse_grip_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con los pies separados a la altura de los hombros y sostén la barra EZ con agarre supino. Mantén los codos cerca del torso y los brazos superiores inmóviles durante todo el ejercicio. Sube la barra contrayendo los bíceps, mientras exhalas. Continúa levantando la barra hasta que los bíceps estén completamente contraídos y la barra esté a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Comienza a regresar la barra lentamente a la posición inicial mientras inhalas. Repite el número de repeticiones deseado.",
          "en": "Stand up straight with your feet shoulder-width apart and hold the ez barbell with an underhand grip. Keep your elbows close to your torso and your upper arms stationary throughout the exercise. Curl the barbell upwards by contracting your biceps, while exhaling. Continue to raise the barbell until your biceps are fully contracted and the barbell is at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Slowly begin to bring the barbell back to the starting position as you inhale. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ponte de pie con los pies separados a la altura de los hombros y sostén la barra EZ con agarre prono. Mantén los codos cerca del torso y los brazos superiores inmóviles durante todo el ejercicio. Sube la barra contrayendo los bíceps, mientras exhalas. Continúa levantando la barra hasta que los bíceps estén completamente contraídos y la barra esté a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Comienza a regresar la barra lentamente a la posición inicial mientras inhalas. Repite el número de repeticiones deseado.",
          "en": "Stand up straight with your feet shoulder-width apart and hold the ez barbell with an overhand grip. Keep your elbows close to your torso and your upper arms stationary throughout the exercise. Curl the barbell upwards by contracting your biceps, while exhaling. Continue to raise the barbell until your biceps are fully contracted and the barbell is at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Slowly begin to bring the barbell back to the starting position as you inhale. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_seated_revers_grip_concentration_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Siéntate en un banco con los pies apoyados en el suelo y sostén una mancuerna en una mano, con la palma hacia arriba. Apoya el codo en la parte interna del muslo, justo por encima de la rodilla. Manteniendo el brazo superior quieto, exhala y flexiona la mancuerna hacia el hombro. Haz una pausa breve en la parte alta, apretando los bíceps. Inhala y baja lentamente la mancuerna de vuelta a la posición inicial. Repite el número de repeticiones deseado, luego cambia de brazo.",
          "en": "Sit on a bench with your feet flat on the ground and hold a dumbbell in one hand, palm facing up. Rest your elbow on the inside of your thigh, just above the knee. Keeping your upper arm stationary, exhale and curl the dumbbell towards your shoulder. Pause for a moment at the top, squeezing your biceps. Inhale and slowly lower the dumbbell back to the starting position. Repeat for the desired number of repetitions, then switch arms."
        },
        "to": {
          "es": "Siéntate en un banco con los pies apoyados en el suelo y sostén una mancuerna en una mano, con la palma hacia abajo. Apoya el codo en la parte interna del muslo, justo por encima de la rodilla. Manteniendo el brazo superior quieto, exhala y flexiona la mancuerna hacia el hombro. Haz una pausa breve en la parte alta, apretando los bíceps. Inhala y baja lentamente la mancuerna de vuelta a la posición inicial. Repite el número de repeticiones deseado, luego cambia de brazo.",
          "en": "Sit on a bench with your feet flat on the ground and hold a dumbbell in one hand, palm facing down. Rest your elbow on the inside of your thigh, just above the knee. Keeping your upper arm stationary, exhale and curl the dumbbell towards your shoulder. Pause for a moment at the top, squeezing your biceps. Inhale and slowly lower the dumbbell back to the starting position. Repeat for the desired number of repetitions, then switch arms."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_one_arm_reverse_preacher_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Siéntate en un banco scott con el pecho contra la almohadilla y el brazo extendido sobre el borde del banco, sosteniendo una mancuerna con agarre supino. Baja lentamente la mancuerna hasta que el brazo quede completamente extendido. Flexiona la mancuerna de nuevo hacia el hombro, manteniendo el brazo superior quieto. Contrae el bíceps en la parte más alta del movimiento, luego baja lentamente la mancuerna de vuelta a la posición inicial. Repite el número de repeticiones deseado, luego cambia de brazo.",
          "en": "Sit on a preacher bench with your chest against the pad and your arm extended over the edge of the bench, holding a dumbbell with an underhand grip. Lower the dumbbell slowly until your arm is fully extended. Curl the dumbbell back up towards your shoulder, keeping your upper arm stationary. Squeeze your biceps at the top of the movement, then slowly lower the dumbbell back down to the starting position. Repeat for the desired number of repetitions, then switch arms."
        },
        "to": {
          "es": "Siéntate en un banco scott con el pecho contra la almohadilla y el brazo extendido sobre el borde del banco, sosteniendo una mancuerna con agarre prono. Baja lentamente la mancuerna hasta que el brazo quede completamente extendido. Flexiona la mancuerna de nuevo hacia el hombro, manteniendo el brazo superior quieto. Contrae el bíceps en la parte más alta del movimiento, luego baja lentamente la mancuerna de vuelta a la posición inicial. Repite el número de repeticiones deseado, luego cambia de brazo.",
          "en": "Sit on a preacher bench with your chest against the pad and your arm extended over the edge of the bench, holding a dumbbell with an overhand grip. Lower the dumbbell slowly until your arm is fully extended. Curl the dumbbell back up towards your shoulder, keeping your upper arm stationary. Squeeze your biceps at the top of the movement, then slowly lower the dumbbell back down to the starting position. Repeat for the desired number of repetitions, then switch arms."
        }
      }
    }
  },
  {
    "slugs": [
      "cable_reverse_one_arm_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie frente a una máquina de cable con los pies separados a la altura de los hombros. Sujeta la agarradera del cable con un agarre supino, con la palma hacia abajo. Mantén el codo cerca del costado y curva lentamente el antebrazo hacia el hombro. Haz una pausa por un momento en la parte superior, luego baja lentamente el antebrazo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand facing a cable machine with your feet shoulder-width apart. Grasp the cable handle with an underhand grip, palm facing down. Keep your elbow close to your side and slowly curl your forearm up towards your shoulder. Pause for a moment at the top, then slowly lower your forearm back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ponte de pie frente a una máquina de cable con los pies separados a la altura de los hombros. Sujeta la agarradera del cable con un agarre prono, con la palma hacia abajo. Mantén el codo cerca del costado y curva lentamente el antebrazo hacia el hombro. Haz una pausa por un momento en la parte superior, luego baja lentamente el antebrazo de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand facing a cable machine with your feet shoulder-width apart. Grasp the cable handle with an overhand grip, palm facing down. Keep your elbow close to your side and slowly curl your forearm up towards your shoulder. Pause for a moment at the top, then slowly lower your forearm back down to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_standing_reverse_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con la espalda recta y los pies separados a la altura de los hombros, sujetando una mancuerna en cada mano, con las palmas hacia tu cuerpo. Manteniendo fija la parte superior de los brazos, exhala y flexiona los pesos mientras contraes los bíceps. Continúa subiendo los pesos hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala y comienza a bajar lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand up straight with your feet shoulder-width apart and hold a dumbbell in each hand, palms facing your body. Keeping your upper arms stationary, exhale and curl the weights while contracting your biceps. Continue to raise the weights until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Inhale and slowly begin to lower the dumbbells back to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ponte de pie con la espalda recta y los pies separados a la altura de los hombros, sujetando una mancuerna en cada mano, con las palmas hacia abajo. Manteniendo fija la parte superior de los brazos, exhala y flexiona los pesos mientras contraes los bíceps. Continúa subiendo los pesos hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala y comienza a bajar lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand up straight with your feet shoulder-width apart and hold a dumbbell in each hand, palms facing down. Keeping your upper arms stationary, exhale and curl the weights while contracting your biceps. Continue to raise the weights until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Inhale and slowly begin to lower the dumbbells back to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_reverse_preacher_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Siéntate en un banco predicador con los brazos superiores apoyados en el cojín y el pecho contra el soporte. Sujeta una mancuerna en cada mano con agarre supino, con las palmas hacia arriba. Manteniendo la parte superior de los brazos fija, exhala y flexiona las mancuernas mientras contraes los bíceps. Continúa flexionando las mancuernas hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala y baja lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Sit on a preacher bench with your upper arms resting on the pad and your chest against the support. Hold a dumbbell in each hand with an underhand grip, palms facing up. Keeping your upper arms stationary, exhale and curl the dumbbells as you contract your biceps. Continue to curl the dumbbells until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Inhale and slowly lower the dumbbells back to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Siéntate en un banco predicador con los brazos superiores apoyados en el cojín y el pecho contra el soporte. Sujeta una mancuerna en cada mano con agarre prono, con las palmas hacia abajo. Manteniendo la parte superior de los brazos fija, exhala y flexiona las mancuernas mientras contraes los bíceps. Continúa flexionando las mancuernas hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala y baja lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Sit on a preacher bench with your upper arms resting on the pad and your chest against the support. Hold a dumbbell in each hand with an overhand grip, palms facing down. Keeping your upper arms stationary, exhale and curl the dumbbells as you contract your biceps. Continue to curl the dumbbells until your biceps are fully contracted and the dumbbells are at shoulder level. Hold the contracted position for a brief pause as you squeeze your biceps. Inhale and slowly lower the dumbbells back to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "cable_reverse_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Coloca una barra recta en una máquina de cable con polea baja. Ponte de pie frente a la máquina con los pies separados a la altura de los hombros y las rodillas ligeramente flexionadas. Sujeta la barra con agarre supino, manos separadas a la altura de los hombros. Mantén los codos cerca de los costados y los brazos superiores quietos durante todo el ejercicio. Exhala y flexiona la barra hacia los hombros, contrayendo los bíceps. Haz una pausa breve en la parte alta, apretando los bíceps. Inhala y baja lentamente la barra de vuelta a la posición inicial, extendiendo completamente los brazos. Repite el número de repeticiones deseado.",
          "en": "Attach a straight bar to a low pulley cable machine. Stand facing the machine with your feet shoulder-width apart and your knees slightly bent. Grasp the bar with an underhand grip, hands shoulder-width apart. Keep your elbows close to your sides and your upper arms stationary throughout the exercise. Exhale and curl the bar up towards your shoulders, contracting your biceps. Pause for a moment at the top, squeezing your biceps. Inhale and slowly lower the bar back to the starting position, fully extending your arms. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Coloca una barra recta en una máquina de cable con polea baja. Ponte de pie frente a la máquina con los pies separados a la altura de los hombros y las rodillas ligeramente flexionadas. Sujeta la barra con agarre prono, manos separadas a la altura de los hombros. Mantén los codos cerca de los costados y los brazos superiores quietos durante todo el ejercicio. Exhala y flexiona la barra hacia los hombros, contrayendo los bíceps. Haz una pausa breve en la parte alta, apretando los bíceps. Inhala y baja lentamente la barra de vuelta a la posición inicial, extendiendo completamente los brazos. Repite el número de repeticiones deseado.",
          "en": "Attach a straight bar to a low pulley cable machine. Stand facing the machine with your feet shoulder-width apart and your knees slightly bent. Grasp the bar with an overhand grip, hands shoulder-width apart. Keep your elbows close to your sides and your upper arms stationary throughout the exercise. Exhale and curl the bar up towards your shoulders, contracting your biceps. Pause for a moment at the top, squeezing your biceps. Inhale and slowly lower the bar back to the starting position, fully extending your arms. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "lever_reverse_grip_preacher_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ajusta la altura del asiento y colócate en la máquina de palanca. Sujeta las asas con un agarre supino, con las palmas hacia arriba. Apoya los brazos superiores sobre la almohadilla de predicador, asegurándote de que los codos queden completamente extendidos. Manteniendo los brazos superiores inmóviles, exhala y flexiona las asas hacia los hombros. Haz una pausa breve en la parte más alta del movimiento, contrayendo los bíceps. Inhala y baja lentamente las agarraderas de vuelta a la posición inicial, extendiendo los codos por completo. Repite el número de repeticiones deseado.",
          "en": "Adjust the seat height and position yourself on the leverage machine. Grasp the handles with an underhand grip, palms facing up. Rest your upper arms on the preacher pad, ensuring your elbows are fully extended. Keeping your upper arms stationary, exhale and curl the handles towards your shoulders. Pause for a moment at the top of the movement, squeezing your biceps. Inhale and slowly lower the handles back to the starting position, fully extending your elbows. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ajusta la altura del asiento y colócate en la máquina de palanca. Sujeta las asas con un agarre prono, con las palmas hacia abajo. Apoya los brazos superiores sobre la almohadilla de predicador, asegurándote de que los codos queden completamente extendidos. Manteniendo los brazos superiores inmóviles, exhala y flexiona las asas hacia los hombros. Haz una pausa breve en la parte más alta del movimiento, contrayendo los bíceps. Inhala y baja lentamente las agarraderas de vuelta a la posición inicial, extendiendo los codos por completo. Repite el número de repeticiones deseado.",
          "en": "Adjust the seat height and position yourself on the leverage machine. Grasp the handles with an overhand grip, palms facing down. Rest your upper arms on the preacher pad, ensuring your elbows are fully extended. Keeping your upper arms stationary, exhale and curl the handles towards your shoulders. Pause for a moment at the top of the movement, squeezing your biceps. Inhale and slowly lower the handles back to the starting position, fully extending your elbows. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "ez_barbell_reverse_grip_preacher_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Siéntate en un banco scott con el pecho apoyado en la almohadilla y los pies planos sobre el suelo. Sujeta la barra EZ con agarre supino, manos separadas a la altura de los hombros. Apoya los brazos superiores en la almohadilla, dejando que los antebrazos cuelguen hacia abajo. Manteniendo los brazos superiores fijos, exhala y levanta la barra hacia los hombros. Haz una pausa breve en la parte más alta, luego inhala y baja lentamente la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Sit on a preacher bench with your chest against the pad and your feet flat on the floor. Grasp the ez barbell with an underhand grip, hands shoulder-width apart. Rest your upper arms on the pad, allowing your forearms to hang down. Keeping your upper arms stationary, exhale and curl the barbell up towards your shoulders. Pause for a moment at the top, then inhale and slowly lower the barbell back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Siéntate en un banco scott con el pecho apoyado en la almohadilla y los pies planos sobre el suelo. Sujeta la barra EZ con agarre prono, manos separadas a la altura de los hombros. Apoya los brazos superiores en la almohadilla, dejando que los antebrazos cuelguen hacia abajo. Manteniendo los brazos superiores fijos, exhala y levanta la barra hacia los hombros. Haz una pausa breve en la parte más alta, luego inhala y baja lentamente la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Sit on a preacher bench with your chest against the pad and your feet flat on the floor. Grasp the ez barbell with an overhand grip, hands shoulder-width apart. Rest your upper arms on the pad, allowing your forearms to hang down. Keeping your upper arms stationary, exhale and curl the barbell up towards your shoulders. Pause for a moment at the top, then inhale and slowly lower the barbell back down to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "cable_reverse_preacher_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ajusta la máquina de cable de modo que la almohadilla para curl en banco scott quede a la altura del pecho. Siéntate en el banco scott y coloca la parte superior de los brazos sobre la almohadilla, con las palmas hacia abajo y los codos completamente extendidos. Agarra las agarraderas del cable con un agarre supino, separadas a la altura de los hombros. Manteniendo la parte superior de los brazos inmóvil, exhala y curva las agarraderas hacia los hombros, contrayendo los bíceps. Haz una pausa breve en la parte más alta del movimiento, contrayendo los bíceps. Inhala y baja lentamente las agarraderas de vuelta a la posición inicial, extendiendo los codos por completo. Repite el número de repeticiones deseado.",
          "en": "Adjust the cable machine so that the preacher curl pad is at chest height. Sit on the preacher curl bench and place your upper arms on the pad, with your palms facing down and your elbows fully extended. Grab the cable handles with an underhand grip, shoulder-width apart. Keeping your upper arms stationary, exhale and curl the handles towards your shoulders, contracting your biceps. Pause for a moment at the top of the movement, squeezing your biceps. Inhale and slowly lower the handles back to the starting position, fully extending your elbows. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ajusta la máquina de cable de modo que la almohadilla para curl en banco scott quede a la altura del pecho. Siéntate en el banco scott y coloca la parte superior de los brazos sobre la almohadilla, con las palmas hacia abajo y los codos completamente extendidos. Agarra las agarraderas del cable con un agarre prono, separadas a la altura de los hombros. Manteniendo la parte superior de los brazos inmóvil, exhala y curva las agarraderas hacia los hombros, contrayendo los bíceps. Haz una pausa breve en la parte más alta del movimiento, contrayendo los bíceps. Inhala y baja lentamente las agarraderas de vuelta a la posición inicial, extendiendo los codos por completo. Repite el número de repeticiones deseado.",
          "en": "Adjust the cable machine so that the preacher curl pad is at chest height. Sit on the preacher curl bench and place your upper arms on the pad, with your palms facing down and your elbows fully extended. Grab the cable handles with an overhand grip, shoulder-width apart. Keeping your upper arms stationary, exhale and curl the handles towards your shoulders, contracting your biceps. Pause for a moment at the top of the movement, squeezing your biceps. Inhale and slowly lower the handles back to the starting position, fully extending your elbows. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "cable_one_arm_reverse_preacher_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ajusta la máquina de cable de modo que la polea quede en la posición más baja. Ponte de pie frente a la máquina de cable con los pies separados a la altura de los hombros. Sujeta la agarradera del cable con un agarre supino y coloca la parte superior del brazo contra la almohadilla del banco scott. Mantén la espalda recta y el core activado durante todo el ejercicio. Curva lentamente el antebrazo hacia el bíceps, manteniendo la parte superior del brazo inmóvil contra la almohadilla. Haz una pausa por un momento en la parte más alta del movimiento, apretando el bíceps. Baja lentamente la agarradera del cable de vuelta a la posición inicial. Repite el número de repeticiones deseado. Cambia de brazo y repite el ejercicio.",
          "en": "Adjust the cable machine so that the pulley is at the lowest position. Stand facing the cable machine with your feet shoulder-width apart. Grasp the cable handle with an underhand grip and position your upper arm against the preacher bench pad. Keep your back straight and your core engaged throughout the exercise. Slowly curl your forearm towards your bicep, keeping your upper arm stationary against the pad. Pause for a moment at the top of the movement, squeezing your bicep. Slowly lower the cable handle back to the starting position. Repeat for the desired number of repetitions. Switch arms and repeat the exercise."
        },
        "to": {
          "es": "Ajusta la máquina de cable de modo que la polea quede en la posición más baja. Ponte de pie frente a la máquina de cable con los pies separados a la altura de los hombros. Sujeta la agarradera del cable con un agarre prono y coloca la parte superior del brazo contra la almohadilla del banco scott. Mantén la espalda recta y el core activado durante todo el ejercicio. Curva lentamente el antebrazo hacia el bíceps, manteniendo la parte superior del brazo inmóvil contra la almohadilla. Haz una pausa por un momento en la parte más alta del movimiento, apretando el bíceps. Baja lentamente la agarradera del cable de vuelta a la posición inicial. Repite el número de repeticiones deseado. Cambia de brazo y repite el ejercicio.",
          "en": "Adjust the cable machine so that the pulley is at the lowest position. Stand facing the cable machine with your feet shoulder-width apart. Grasp the cable handle with an overhand grip and position your upper arm against the preacher bench pad. Keep your back straight and your core engaged throughout the exercise. Slowly curl your forearm towards your bicep, keeping your upper arm stationary against the pad. Pause for a moment at the top of the movement, squeezing your bicep. Slowly lower the cable handle back to the starting position. Repeat for the desired number of repetitions. Switch arms and repeat the exercise."
        }
      }
    }
  },
  {
    "slugs": [
      "cable_rope_one_arm_hammer_preacher_curl"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Sujeta una agarradera de cuerda a una máquina de cable con polea baja. Ponte de pie frente a la máquina con los pies separados a la altura de los hombros. Sujeta la agarradera de cuerda con un agarre supino, con las palmas hacia arriba. Coloca la parte superior del brazo contra la almohadilla del banco scott, manteniendo el codo ligeramente flexionado. Mantén la espalda recta y el core activado durante todo el ejercicio. Curva lentamente la agarradera de cuerda hacia el hombro, manteniendo la parte superior del brazo inmóvil. Aprieta el bíceps en la parte más alta del movimiento y luego baja lentamente la agarradera de cuerda de vuelta a la posición inicial. Repite el número de repeticiones deseado, luego cambia de brazo.",
          "en": "Attach a rope handle to a low pulley cable machine. Stand facing the machine with your feet shoulder-width apart. Grasp the rope handle with an underhand grip, palms facing up. Position your upper arm against the preacher bench pad, keeping your elbow slightly bent. Keep your back straight and your core engaged throughout the exercise. Slowly curl the rope handle towards your shoulder, keeping your upper arm stationary. Squeeze your biceps at the top of the movement, then slowly lower the rope handle back to the starting position. Repeat for the desired number of repetitions, then switch arms."
        },
        "to": {
          "es": "Sujeta una agarradera de cuerda a una máquina de cable con polea baja. Ponte de pie frente a la máquina con los pies separados a la altura de los hombros. Sujeta la agarradera de cuerda con un agarre neutro, con el pulgar hacia arriba. Coloca la parte superior del brazo contra la almohadilla del banco scott, manteniendo el codo ligeramente flexionado. Mantén la espalda recta y el core activado durante todo el ejercicio. Curva lentamente la agarradera de cuerda hacia el hombro, manteniendo la parte superior del brazo inmóvil. Aprieta el bíceps en la parte más alta del movimiento y luego baja lentamente la agarradera de cuerda de vuelta a la posición inicial. Repite el número de repeticiones deseado, luego cambia de brazo.",
          "en": "Attach a rope handle to a low pulley cable machine. Stand facing the machine with your feet shoulder-width apart. Grasp the rope handle with a neutral grip, thumb pointing up. Position your upper arm against the preacher bench pad, keeping your elbow slightly bent. Keep your back straight and your core engaged throughout the exercise. Slowly curl the rope handle towards your shoulder, keeping your upper arm stationary. Squeeze your biceps at the top of the movement, then slowly lower the rope handle back to the starting position. Repeat for the desired number of repetitions, then switch arms."
        }
      }
    }
  },
  {
    "slugs": [
      "one_arm_pull_up",
      "one-arm-pull-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Dominada completa con un solo brazo. Uno de los movimientos de tiron mas avanzados en calistenia.",
          "en": "Full pull-up with a single arm. One of the most advanced pulling movements in calisthenics."
        },
        "to": {
          "es": "Cuélgate de una mano, con la palma hacia delante. Activa el hombro y aprieta el abdomen para no girar. Tira llevando el codo hacia las costillas hasta que la barbilla pase la barra. Baja despacio, cambia de brazo y para si notas dolor en el codo.",
          "en": "Hang from one hand with your palm facing away. Engage your shoulder and brace your abs so you do not spin. Pull your elbow towards your ribs until your chin clears the bar. Lower slowly, switch arms and stop if your elbow hurts."
        }
      }
    }
  },
  {
    "slugs": [
      "wide_pullup",
      "wide-grip-pull-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Dominada con agarre mas ancho que los hombros. Mayor enfasis en el dorsal ancho y el redondo mayor.",
          "en": "Pull-up with a grip wider than shoulder width. Greater emphasis on the lats and teres major."
        },
        "to": {
          "es": "Agarra la barra con las palmas hacia delante y las manos más abiertas que los hombros. Cuélgate y baja los hombros. Tira llevando los codos hacia abajo hasta que la barbilla pase la barra. Baja con control sin balancearte.",
          "en": "Hold the bar with your palms facing away and your hands wider than your shoulders. Hang and pull your shoulders down. Drive your elbows down until your chin clears the bar. Lower with control without swinging."
        }
      }
    }
  },
  {
    "slugs": [
      "towel_pullup",
      "towel-pull-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Dominada agarrando una toalla colgada de la barra. Incrementa drasticamente la demanda de fuerza de agarre.",
          "en": "Pull-up gripping a towel draped over the bar. Drastically increases grip strength demand."
        },
        "to": {
          "es": "Pasa una toalla resistente por encima de la barra y comprueba que aguanta. Sujeta un extremo con cada mano. Aprieta fuerte, baja los hombros y tira hasta que la barbilla llegue a la altura de las manos. Baja despacio sin soltar el agarre.",
          "en": "Drape a strong towel over the bar and check that it holds. Grip one end in each hand. Squeeze hard, pull your shoulders down and pull until your chin reaches your hands. Lower slowly without losing your grip."
        }
      }
    }
  },
  {
    "slugs": [
      "ring_pull_up",
      "ring-pull-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Dominada en anillas que permite rotacion libre de las munyecas. Requiere mayor estabilizacion que en barra fija.",
          "en": "Pull-up on rings allowing free wrist rotation. Requires greater stabilization than on a fixed bar."
        },
        "to": {
          "es": "Cuélgate de las anillas con los brazos estirados y las palmas hacia delante. Baja los hombros y aprieta el abdomen. Tira dejando que las manos giren de forma natural hasta que la barbilla pase las anillas. Baja con control y mantén las anillas quietas.",
          "en": "Hang from the rings with straight arms and your palms facing away. Pull your shoulders down and brace your abs. Pull, letting your hands rotate naturally, until your chin passes the rings. Lower with control and keep the rings steady."
        }
      }
    }
  },
  {
    "slugs": [
      "lever_reverse_grip_lateral_pulldown"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ajusta la altura del asiento y colócate en la máquina con las rodillas debajo de las almohadillas y los pies planos en el suelo. Agarra las agarraderas con un agarre prono, un poco más separadas que el ancho de los hombros. Siéntate erguido con el pecho hacia afuera y los hombros hacia atrás, manteniendo un ligero arco en la zona lumbar. Tira de las asas hacia el pecho, liderando con los codos y juntando los omóplatos. Haz una pausa breve en la parte baja del movimiento, luego suelta lentamente las asas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Adjust the seat height and position yourself on the machine with your knees under the pads and your feet flat on the ground. Grasp the handles with an overhand grip, slightly wider than shoulder-width apart. Sit upright with your chest out and shoulders back, maintaining a slight arch in your lower back. Pull the handles down towards your chest, leading with your elbows and squeezing your shoulder blades together. Pause for a moment at the bottom of the movement, then slowly release the handles back to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ajusta la altura del asiento y colócate en la máquina con las rodillas debajo de las almohadillas y los pies planos en el suelo. Agarra las agarraderas con un agarre supino, un poco más separadas que el ancho de los hombros. Siéntate erguido con el pecho hacia afuera y los hombros hacia atrás, manteniendo un ligero arco en la zona lumbar. Tira de las asas hacia el pecho, liderando con los codos y juntando los omóplatos. Haz una pausa breve en la parte baja del movimiento, luego suelta lentamente las asas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Adjust the seat height and position yourself on the machine with your knees under the pads and your feet flat on the ground. Grasp the handles with an underhand grip, slightly wider than shoulder-width apart. Sit upright with your chest out and shoulders back, maintaining a slight arch in your lower back. Pull the handles down towards your chest, leading with your elbows and squeezing your shoulder blades together. Pause for a moment at the bottom of the movement, then slowly release the handles back to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "weighted_muscle_up",
      "weighted-muscle-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Muscle-up con peso adicional. Progresion de fuerza maxima para la transicion y el empuje.",
          "en": "Muscle-up with added weight. Maximum strength progression for the transition and push phase."
        },
        "to": {
          "es": "Ponte un chaleco o cinturón con un peso ligero. Cuélgate y tira explosivo hasta llevar la barra a la parte baja del pecho. Pasa los codos por encima e inclina el torso hacia delante. Empuja hasta estirar los brazos y baja con control.",
          "en": "Put on a vest or belt with a light weight. Hang and pull explosively until the bar reaches your lower chest. Move your elbows over the bar and lean your torso forward. Push until your arms are straight and lower with control."
        }
      }
    }
  },
  {
    "slugs": [
      "one_arm_pullup_prog",
      "one-arm-pull-up-progression"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Variantes asistidas hacia la dominada a un brazo: negativas a un brazo, agarre de munyeca, o asistencia con banda.",
          "en": "Assisted variants toward the one-arm pull-up: one-arm negatives, wrist grip, or band assistance."
        },
        "to": {
          "es": "Elige una ayuda: una banda, sujetar la muñeca con la otra mano o hacer solo la bajada. Cuélgate y activa el hombro del brazo que trabaja. Sube con la menor ayuda posible. Baja despacio con ese brazo y cambia de lado.",
          "en": "Choose your assistance: a band, holding your wrist with your other hand, or lowering only. Hang and engage the shoulder of your working arm. Pull up with as little help as possible. Lower slowly with that arm and switch sides."
        }
      }
    }
  },
  {
    "slugs": [
      "pullup_strict",
      "strict-pull-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Dominada con agarre prono a la anchura de los hombros. Sube hasta que la barbilla pase la barra sin balanceo.",
          "en": "Pull-up with pronated grip at shoulder width. Pull until your chin clears the bar without swinging."
        },
        "to": {
          "es": "Cuélgate con las palmas hacia delante y las manos al ancho de los hombros. Baja los hombros y aprieta el abdomen. Tira hasta que la barbilla pase la barra, sin balancearte. Baja con control hasta estirar los brazos.",
          "en": "Hang with your palms facing away and your hands shoulder-width apart. Pull your shoulders down and brace your abs. Pull until your chin clears the bar without swinging. Lower with control until your arms are straight."
        }
      }
    }
  },
  {
    "slugs": [
      "dumbbell_reverse_grip_row_female"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con los pies separados a la altura de los hombros y las rodillas ligeramente flexionadas. Sujeta una mancuerna en cada mano con agarre prono, con las palmas hacia tu cuerpo. Inclínate hacia adelante desde la cintura, manteniendo la espalda recta y el core activado. Deja que tus brazos cuelguen rectos hacia abajo, completamente extendidos, con una ligera flexión en los codos. Tira de las mancuernas hacia arriba, hacia el pecho, apretando los omóplatos entre sí. Haz una pausa breve en la parte alta, luego baja lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand with your feet shoulder-width apart and knees slightly bent. Hold a dumbbell in each hand with an overhand grip, palms facing your body. Bend forward at the waist, keeping your back straight and your core engaged. Let your arms hang straight down, fully extended, with a slight bend in your elbows. Pull the dumbbells up towards your chest, squeezing your shoulder blades together. Pause for a moment at the top, then slowly lower the dumbbells back down to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ponte de pie con los pies separados a la altura de los hombros y las rodillas ligeramente flexionadas. Sujeta una mancuerna en cada mano con agarre supino, con las palmas hacia delante. Inclínate hacia adelante desde la cintura, manteniendo la espalda recta y el core activado. Deja que tus brazos cuelguen rectos hacia abajo, completamente extendidos, con una ligera flexión en los codos. Tira de las mancuernas hacia arriba, hacia el pecho, apretando los omóplatos entre sí. Haz una pausa breve en la parte alta, luego baja lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand with your feet shoulder-width apart and knees slightly bent. Hold a dumbbell in each hand with an underhand grip, palms facing forward. Bend forward at the waist, keeping your back straight and your core engaged. Let your arms hang straight down, fully extended, with a slight bend in your elbows. Pull the dumbbells up towards your chest, squeezing your shoulder blades together. Pause for a moment at the top, then slowly lower the dumbbells back down to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "lever_t_bar_reverse_grip_row"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ajusta la altura del asiento y colócate en la máquina con el pecho contra la almohadilla y los pies planos en el suelo. Agarra las agarraderas con un agarre prono, un poco más separadas que el ancho de los hombros. Mantén la espalda recta y activa el core. Tira de las asas hacia el pecho, juntando los omóplatos. Haz una pausa breve en la parte alta del movimiento, luego suelta lentamente y extiende los brazos de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Adjust the seat height and position yourself on the machine with your chest against the pad and your feet flat on the floor. Grasp the handles with an overhand grip, slightly wider than shoulder-width apart. Keep your back straight and engage your core. Pull the handles towards your chest, squeezing your shoulder blades together. Pause for a moment at the top of the movement, then slowly release and extend your arms back to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ajusta la altura del asiento y colócate en la máquina con el pecho contra la almohadilla y los pies planos en el suelo. Agarra las agarraderas con un agarre supino, un poco más separadas que el ancho de los hombros. Mantén la espalda recta y activa el core. Tira de las asas hacia el pecho, juntando los omóplatos. Haz una pausa breve en la parte alta del movimiento, luego suelta lentamente y extiende los brazos de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Adjust the seat height and position yourself on the machine with your chest against the pad and your feet flat on the floor. Grasp the handles with an underhand grip, slightly wider than shoulder-width apart. Keep your back straight and engage your core. Pull the handles towards your chest, squeezing your shoulder blades together. Pause for a moment at the top of the movement, then slowly release and extend your arms back to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "barbell_reverse_grip_bent_over_row"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ponte de pie con los pies separados a la altura de los hombros y las rodillas ligeramente flexionadas. Sujeta una barra con un agarre pronado, palmas hacia abajo, y las manos un poco más separadas que el ancho de los hombros. Inclínate hacia delante desde las caderas, manteniendo la espalda recta y el pecho elevado, hasta que el torso quede casi paralelo al suelo. Tira de la barra hacia la parte inferior del pecho, juntando los omóplatos. Haz una pausa breve en la parte alta y luego baja lentamente la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand with your feet shoulder-width apart and knees slightly bent. Hold a barbell with an overhand grip, palms facing down, and hands slightly wider than shoulder-width apart. Bend forward at the hips, keeping your back straight and chest up, until your torso is almost parallel to the floor. Pull the barbell towards your lower chest, squeezing your shoulder blades together. Pause for a moment at the top, then slowly lower the barbell back to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ponte de pie con los pies separados a la altura de los hombros y las rodillas ligeramente flexionadas. Sujeta una barra con un agarre supino, palmas hacia arriba, y las manos un poco más separadas que el ancho de los hombros. Inclínate hacia delante desde las caderas, manteniendo la espalda recta y el pecho elevado, hasta que el torso quede casi paralelo al suelo. Tira de la barra hacia la parte inferior del pecho, juntando los omóplatos. Haz una pausa breve en la parte alta y luego baja lentamente la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Stand with your feet shoulder-width apart and knees slightly bent. Hold a barbell with an underhand grip, palms facing up, and hands slightly wider than shoulder-width apart. Bend forward at the hips, keeping your back straight and chest up, until your torso is almost parallel to the floor. Pull the barbell towards your lower chest, squeezing your shoulder blades together. Pause for a moment at the top, then slowly lower the barbell back to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "dead_hang",
      "dead-hang"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Agarre pasivo colgado de la barra con brazos completamente extendidos. Trabaja fuerza de agarre y descompresión espinal.",
          "en": "Passive hang from the bar with fully extended arms. Builds grip strength and spinal decompression."
        },
        "to": {
          "es": "Agarra la barra con las manos al ancho de los hombros. Cuélgate con los brazos estirados y los pies en el aire. Relaja la espalda y respira despacio. Baja con cuidado cuando el agarre empiece a fallar.",
          "en": "Hold the bar with your hands shoulder-width apart. Hang with straight arms and your feet off the floor. Relax your back and breathe slowly. Step down carefully when your grip starts to fail."
        }
      }
    }
  },
  {
    "slugs": [
      "dips_chair",
      "bench-dips"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Fondos con las manos apoyadas en un banco y los pies en el suelo. Versión accesible que aísla los tríceps.",
          "en": "Dips with hands on a bench and feet on the floor. Accessible version that isolates the triceps."
        },
        "to": {
          "es": "Apoya las manos en el borde de un banco estable, junto a la cadera. Adelanta los pies y saca la cadera del banco. Baja flexionando los codos hacia atrás hasta unos 90 grados. Empuja hasta estirar los brazos, con los hombros lejos de las orejas.",
          "en": "Place your hands on the edge of a stable bench beside your hips. Step your feet forward and move your hips off the bench. Lower by bending your elbows backwards to about 90 degrees. Push until your arms are straight, keeping your shoulders away from your ears."
        }
      }
    }
  },
  {
    "slugs": [
      "dips_parallel",
      "parallel-bar-dips"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Fondos en barras paralelas con el peso corporal completo. Trabaja tríceps y pecho inferior de forma intensa.",
          "en": "Dips on parallel bars at full bodyweight. Intensely works triceps and lower chest."
        },
        "to": {
          "es": "Usa unas barras paralelas o dos sillas firmes que no se muevan. Sostente con los brazos estirados y los hombros bajos. Inclina un poco el torso y baja hasta que los codos queden a unos 90 grados. Empuja hasta estirar los brazos sin balancearte.",
          "en": "Use parallel bars or two sturdy chairs that cannot move. Support yourself with straight arms and your shoulders down. Lean forward slightly and lower until your elbows reach about 90 degrees. Push until your arms are straight without swinging."
        }
      }
    }
  },
  {
    "slugs": [
      "clapping_pushup",
      "clapping-push-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Flexión explosiva en la que das una palmada en el aire antes de aterrizar. Desarrolla potencia y velocidad de empuje.",
          "en": "Explosive push-up where you clap in mid-air before landing. Builds pushing power and speed."
        },
        "to": {
          "es": "Colócate en posición de flexión con el cuerpo recto. Baja con control hasta acercar el pecho al suelo. Empuja con fuerza para despegar las manos y da una palmada. Aterriza con los codos flexionados y enlaza la siguiente repetición.",
          "en": "Get into a push-up position with your body straight. Lower with control until your chest is near the floor. Push hard so your hands leave the floor and clap. Land with bent elbows and go into the next rep."
        }
      }
    }
  },
  {
    "slugs": [
      "decline_pushup",
      "decline-push-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Flexión con los pies elevados sobre un banco. Transfiere más carga al pecho superior y hombros.",
          "en": "Push-up with feet elevated on a bench. Shifts more load to the upper chest and shoulders."
        },
        "to": {
          "es": "Apoya los pies en un banco y las manos en el suelo, algo más abiertas que los hombros. Aprieta abdomen y glúteos para mantener el cuerpo recto. Baja hasta acercar el pecho al suelo. Empuja hasta estirar los brazos sin que la cadera caiga.",
          "en": "Put your feet on a bench and your hands on the floor, slightly wider than your shoulders. Squeeze your abs and glutes to keep your body straight. Lower until your chest is near the floor. Push until your arms are straight without letting your hips drop."
        }
      }
    }
  },
  {
    "slugs": [
      "diamond_pushup",
      "diamond-push-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Flexión con las manos juntas formando un diamante bajo el pecho. Enfatiza tríceps y pecho interno.",
          "en": "Push-up with hands close together forming a diamond shape under your chest. Emphasizes triceps and inner chest."
        },
        "to": {
          "es": "Colócate en posición de flexión y junta las manos bajo el pecho, formando un diamante con los pulgares y los índices. Mantén el cuerpo recto. Baja con los codos cerca del cuerpo hasta acercar el pecho a las manos. Empuja hasta estirar los brazos.",
          "en": "Get into a push-up position and bring your hands together under your chest, forming a diamond with your thumbs and index fingers. Keep your body straight. Lower with your elbows close to your body until your chest is near your hands. Push until your arms are straight."
        }
      }
    }
  },
  {
    "slugs": [
      "smith_reverse_grip_press"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ajusta la altura de la barra de la máquina Smith a la altura del pecho. Ponte de pie frente a la barra con los pies separados a la altura de los hombros. Sujeta la barra con un agarre prono, con las manos un poco más separadas que el ancho de los hombros. Da un paso atrás y colócate con una ligera flexión en las rodillas. Mantén el pecho elevado y el core activado durante todo el ejercicio. Baja la barra hacia el pecho, manteniendo los codos pegados al cuerpo. Haz una pausa por un momento en la posición baja, luego empuja la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Adjust the height of the smith machine bar to chest level. Stand facing the bar with your feet shoulder-width apart. Grasp the bar with an overhand grip, hands slightly wider than shoulder-width apart. Step back and position yourself with a slight bend in your knees. Keep your chest up and core engaged throughout the exercise. Lower the bar towards your chest, keeping your elbows tucked in. Pause for a moment at the bottom, then push the bar back up to the starting position. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ajusta la altura de la barra de la máquina Smith a la altura del pecho. Ponte de pie frente a la barra con los pies separados a la altura de los hombros. Sujeta la barra con un agarre supino, con las manos un poco más separadas que el ancho de los hombros. Da un paso atrás y colócate con una ligera flexión en las rodillas. Mantén el pecho elevado y el core activado durante todo el ejercicio. Baja la barra hacia el pecho, manteniendo los codos pegados al cuerpo. Haz una pausa por un momento en la posición baja, luego empuja la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.",
          "en": "Adjust the height of the smith machine bar to chest level. Stand facing the bar with your feet shoulder-width apart. Grasp the bar with an underhand grip, hands slightly wider than shoulder-width apart. Step back and position yourself with a slight bend in your knees. Keep your chest up and core engaged throughout the exercise. Lower the bar towards your chest, keeping your elbows tucked in. Pause for a moment at the bottom, then push the bar back up to the starting position. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "smith_incline_reverse_grip_press"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Ajusta el asiento de la máquina Smith a un ángulo de inclinación cómodo. Siéntate en la máquina con la espalda contra la almohadilla y los pies planos sobre el suelo. Sujeta la barra con un agarre prono un poco más ancho que el ancho de los hombros. Suelta la barra y bájala lentamente hacia el pecho, manteniendo los codos pegados al cuerpo. Haz una pausa por un momento cuando la barra esté justo por encima del pecho. Empuja la barra de vuelta a la posición inicial, extendiendo los brazos por completo. Repite el número de repeticiones deseado.",
          "en": "Adjust the seat of the smith machine to a comfortable incline angle. Sit on the machine with your back against the pad and your feet flat on the ground. Grasp the bar with an overhand grip that is slightly wider than shoulder-width apart. Unrack the bar and lower it slowly towards your chest, keeping your elbows tucked in. Pause for a moment when the bar is just above your chest. Push the bar back up to the starting position, fully extending your arms. Repeat for the desired number of repetitions."
        },
        "to": {
          "es": "Ajusta el asiento de la máquina Smith a un ángulo de inclinación cómodo. Siéntate en la máquina con la espalda contra la almohadilla y los pies planos sobre el suelo. Sujeta la barra con un agarre supino un poco más ancho que el ancho de los hombros. Suelta la barra y bájala lentamente hacia el pecho, manteniendo los codos pegados al cuerpo. Haz una pausa por un momento cuando la barra esté justo por encima del pecho. Empuja la barra de vuelta a la posición inicial, extendiendo los brazos por completo. Repite el número de repeticiones deseado.",
          "en": "Adjust the seat of the smith machine to a comfortable incline angle. Sit on the machine with your back against the pad and your feet flat on the ground. Grasp the bar with an underhand grip that is slightly wider than shoulder-width apart. Unrack the bar and lower it slowly towards your chest, keeping your elbows tucked in. Pause for a moment when the bar is just above your chest. Push the bar back up to the starting position, fully extending your arms. Repeat for the desired number of repetitions."
        }
      }
    }
  },
  {
    "slugs": [
      "side_crow",
      "side-crow"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Equilibrio lateral sobre las manos con las piernas apoyadas en un brazo. Trabaja los oblicuos y el equilibrio asimétrico.",
          "en": "Lateral hand balance with legs stacked on one arm. Works the obliques and asymmetric balance."
        },
        "to": {
          "es": "Ponte en cuclillas con las rodillas juntas y gira el torso hacia un lado. Apoya las manos en el suelo al ancho de los hombros. Flexiona los codos y apoya el muslo sobre un brazo. Inclínate hacia delante hasta despegar los pies, mantén el equilibrio y cambia de lado.",
          "en": "Squat with your knees together and twist your torso to one side. Place your hands on the floor shoulder-width apart. Bend your elbows and rest your thigh on one arm. Lean forward until your feet lift, hold your balance and switch sides."
        }
      }
    }
  },
  {
    "slugs": [
      "elbow_lever",
      "elbow-lever"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Equilibrio horizontal boca abajo con el codo clavado en el abdomen. Enseña el control del centro de gravedad.",
          "en": "Horizontal face-down balance with elbow planted in the abdomen. Teaches center of gravity control."
        },
        "to": {
          "es": "Arrodíllate y apoya las manos en el suelo con los dedos hacia fuera o hacia atrás. Flexiona los codos y clava uno o los dos en el abdomen, junto a la cadera. Inclínate hacia delante y estira las piernas hasta despegar los pies. Mantén el cuerpo recto y paralelo al suelo.",
          "en": "Kneel and place your hands on the floor with your fingers pointing out or back. Bend your elbows and press one or both into your abdomen, near your hips. Lean forward and straighten your legs until your feet lift. Hold your body straight and parallel to the floor."
        }
      }
    }
  },
  {
    "slugs": [
      "front_lever_tuck",
      "front-lever-tucked"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Suspensión horizontal boca arriba con rodillas recogidas al pecho. Primera progresión del front lever.",
          "en": "Horizontal hang face-up with knees tucked to chest. First front lever progression."
        },
        "to": {
          "es": "Cuélgate de la barra con los brazos estirados y baja los hombros. Lleva las rodillas al pecho. Empuja la barra hacia abajo con los brazos rectos hasta que la espalda quede paralela al suelo. Mantén la posición sin flexionar los codos.",
          "en": "Hang from the bar with straight arms and pull your shoulders down. Bring your knees to your chest. Push the bar down with straight arms until your back is parallel to the floor. Hold the position without bending your elbows."
        }
      }
    }
  },
  {
    "slugs": [
      "handstand_60",
      "freestanding-handstand-60s"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Parada de manos libre mantenida durante 60 segundos. Demuestra dominio del equilibrio y resistencia de hombros.",
          "en": "Freestanding handstand held for 60 seconds. Demonstrates mastery of balance and shoulder endurance."
        },
        "to": {
          "es": "Calienta bien muñecas y hombros. Apoya las manos al ancho de los hombros y sube a la vertical con control. Empuja el suelo, aprieta el cuerpo y corrige el equilibrio con los dedos. Intenta llegar a 60 segundos y baja antes de perder la línea.",
          "en": "Warm up your wrists and shoulders well. Place your hands shoulder-width apart and kick up with control. Push the floor away, squeeze your body tight and correct your balance with your fingers. Aim for 60 seconds and come down before you lose your line."
        }
      }
    }
  },
  {
    "slugs": [
      "handstand_walk",
      "handstand-walk"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Desplazamiento sobre las manos en posición invertida. Requiere dominio previo del handstand estático.",
          "en": "Walking on your hands in an inverted position. Requires prior mastery of the static handstand."
        },
        "to": {
          "es": "Sube a la vertical en un espacio despejado. Inclina un poco el cuerpo hacia delante. Avanza con pasos cortos de las manos, pasando el peso de un brazo al otro. Mantén el abdomen firme y sal de lado si pierdes el equilibrio.",
          "en": "Kick up into a handstand in a clear space. Lean your body slightly forward. Take short steps with your hands, shifting your weight from one arm to the other. Keep your abs tight and step out sideways if you lose balance."
        }
      }
    }
  },
  {
    "slugs": [
      "muscleup_flow",
      "muscle-up-x5-flow"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Cinco muscle-ups encadenados sin pausa. Trabaja la resistencia y fluidez en la transicion.",
          "en": "Five muscle-ups chained without pause. Trains endurance and fluidity in the transition."
        },
        "to": {
          "es": "Cuélgate de la barra con los hombros activos. Haz un muscle-up limpio: tira explosivo, pasa los codos por encima y empuja. Baja con control y usa ese ritmo para enlazar el siguiente. Completa cinco seguidos y para si se rompe la técnica.",
          "en": "Hang from the bar with active shoulders. Do a clean muscle-up: pull explosively, move your elbows over the bar and push. Lower with control and use that rhythm to link the next one. Complete five in a row and stop if your form breaks."
        }
      }
    }
  },
  {
    "slugs": [
      "crow_pose",
      "crow-pose"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Equilibrio sobre las manos con rodillas apoyadas en los tríceps y brazos flexionados. Primer skill de equilibrio en manos.",
          "en": "Balance on your hands with knees resting on triceps and arms bent. First hand-balancing skill."
        },
        "to": {
          "es": "Ponte en cuclillas y apoya las manos al ancho de los hombros. Flexiona los codos y apoya las rodillas en los tríceps. Mira un poco hacia delante y pasa el peso a las manos hasta despegar los pies. Mantén el equilibrio apretando el suelo con los dedos.",
          "en": "Squat and place your hands shoulder-width apart. Bend your elbows and rest your knees on your triceps. Look slightly forward and shift your weight onto your hands until your feet lift. Keep your balance by gripping the floor with your fingers."
        }
      }
    }
  },
  {
    "slugs": [
      "straddle_planche",
      "straddle-planche"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Planche con piernas abiertas y extendidas. Reduce ligeramente la palanca respecto al full planche.",
          "en": "Planche with legs straddled and extended. Slightly reduces leverage compared to the full planche."
        },
        "to": {
          "es": "Sujeta las paralelas con los brazos estirados. Empuja hacia abajo para separar las escápulas e inclina los hombros por delante de las manos. Eleva la cadera y abre las piernas estiradas hasta quedar paralelo al suelo. Mantén los codos bloqueados y para si pierdes la línea.",
          "en": "Hold the parallettes with straight arms. Push down to spread your shoulder blades and lean your shoulders in front of your hands. Lift your hips and open your straight legs until you are parallel to the floor. Keep your elbows locked and stop if you lose your line."
        }
      }
    }
  },
  {
    "slugs": [
      "planche_tuck",
      "tuck-planche"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Soporte horizontal con rodillas recogidas al pecho y pies despegados del suelo. Primera posición real de planche.",
          "en": "Horizontal support with knees tucked to chest and feet off the ground. First real planche position."
        },
        "to": {
          "es": "Sujeta las paralelas con los brazos estirados. Empuja hacia abajo e inclina los hombros por delante de las manos. Lleva las rodillas al pecho y despega los pies. Mantén la cadera a la altura de los hombros y los codos bloqueados.",
          "en": "Hold the parallettes with straight arms. Push down and lean your shoulders in front of your hands. Bring your knees to your chest and lift your feet. Keep your hips at shoulder height and your elbows locked."
        }
      }
    }
  },
  {
    "slugs": [
      "tuck_planche_pushup",
      "tuck-planche-push-up"
    ],
    "fields": {
      "description": {
        "from": {
          "es": "Flexión desde posición de tuck planche. Añade componente dinámico de empuje a la fuerza isométrica de la planche.",
          "en": "Push-up from tuck planche position. Adds a dynamic pushing component to planche isometric strength."
        },
        "to": {
          "es": "Colócate en tuck planche, con las rodillas al pecho y los hombros por delante de las manos. Flexiona los codos y baja sin apoyar los pies. Mantén la cadera a la altura de los hombros. Empuja hasta estirar los brazos y vuelve a la posición inicial.",
          "en": "Get into a tuck planche with your knees to your chest and your shoulders in front of your hands. Bend your elbows and lower without putting your feet down. Keep your hips at shoulder height. Push until your arms are straight and return to the start."
        }
      }
    }
  }
]

migrate((app) => {
  const TAG = "[hide_duplicate_exercises]"

  const catalog = app.findCollectionByNameOrId("exercises_catalog")
  catalog.fields.getByName("status").values = ["official", "private", "promoted", "hidden"]
  catalog.viewRule = '@request.auth.id != "" && (status = "official" || status = "promoted" || status = "hidden" || created_by = @request.auth.id)'
  app.save(catalog)

  const I18N = ["name", "description", "muscles", "note"]
  const PLAIN = ["youtube", "category", "equipment", "difficulty_level"]
  const ROW = { id: "", status: "" }
  for (const field of I18N.concat(PLAIN)) ROW[field] = ""
  const COLUMNS = Object.keys(ROW).map((c) => "COALESCE(" + c + ", '') AS " + c).join(", ")

  function findRow(slugs) {
    for (const slug of slugs) {
      const rows = arrayOf(new DynamicModel(ROW))
      app.db()
        .newQuery("SELECT " + COLUMNS + " FROM exercises_catalog WHERE slug = {:slug}")
        .bind({ slug: slug })
        .all(rows)
      if (rows.length > 0) return rows[0]
    }
    return null
  }

  let hidden = 0
  for (const pair of HIDE) {
    const copy = findRow(pair.copy)
    const keep = findRow(pair.keep)
    if (!copy || copy.status !== "official") continue
    if (!keep || (keep.status !== "official" && keep.status !== "promoted")) {
      console.log(TAG + " " + pair.copy[0] + ": se queda visible, su ficha principal no está en PB")
      continue
    }
    app.db().newQuery("UPDATE exercises_catalog SET status = 'hidden' WHERE id = {:id}").bind({ id: copy.id }).execute()
    hidden++
  }

  // json i18n → objeto. Una cadena plana de un registro viejo no se toca.
  function parse(raw) {
    if (!raw || raw === "null" || raw === '""') return {}
    try {
      const value = JSON.parse(raw)
      return value && typeof value === "object" ? value : null
    } catch (e) {
      return null
    }
  }

  let fixed = 0
  for (const item of TEXTS) {
    const row = findRow(item.slugs)
    if (!row) continue
    let touched = false
    for (const field of I18N) {
      const change = item.fields[field]
      const value = change ? parse(row[field]) : null
      if (!value) continue
      let changed = false
      for (const lang of ["es", "en"]) {
        const now = value[lang] || ""
        if (now === change.to[lang] || (now !== "" && now !== change.from[lang])) continue
        value[lang] = change.to[lang]
        changed = true
      }
      if (!changed) continue
      app.db().newQuery("UPDATE exercises_catalog SET " + field + " = {:value} WHERE id = {:id}")
        .bind({ value: JSON.stringify(value), id: row.id }).execute()
      touched = true
    }
    for (const field of PLAIN) {
      const change = item.fields[field]
      if (!change || row[field] === change.to || (row[field] !== "" && row[field] !== change.from)) continue
      app.db().newQuery("UPDATE exercises_catalog SET " + field + " = {:value} WHERE id = {:id}")
        .bind({ value: change.to, id: row.id }).execute()
      touched = true
    }
    if (touched) fixed++
  }

  console.log(TAG + " ocultas: " + hidden + " · textos corregidos: " + fixed)
}, (app) => {
  // Los textos no se revierten: los anteriores eran erróneos.
  app.db().newQuery("UPDATE exercises_catalog SET status = 'official' WHERE status = 'hidden'").execute()
  const catalog = app.findCollectionByNameOrId("exercises_catalog")
  catalog.fields.getByName("status").values = ["official", "private", "promoted"]
  catalog.viewRule = '@request.auth.id != "" && (status = "official" || status = "promoted" || created_by = @request.auth.id)'
  app.save(catalog)
})
