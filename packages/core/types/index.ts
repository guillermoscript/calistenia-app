import type { RecordModel } from 'pocketbase'
import type { TranslatableField } from '../lib/i18n-db'
import type { PantrySnapshotItem, Recipe } from './pantry'

// Integración smartwatch / hub de salud (Health Connect / HealthKit)
export * from './health'

// ─── Workout & Program Data ──────────────────────────────────────────────────

export type DayId = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom'

export type DayType = 'push' | 'pull' | 'lumbar' | 'legs' | 'full' | 'rest' | 'cardio' | 'yoga' | 'circuit'

export type Priority = 'high' | 'med' | 'low'

export type ExerciseStatus = 'official' | 'private' | 'promoted'

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced'

/** Campos de `Exercise` sobre los que una rampa semanal puede actuar (#755). */
export const PROGRESSION_FIELDS = ['sets', 'reps', 'timerSeconds', 'rest'] as const

export type ProgressionField = (typeof PROGRESSION_FIELDS)[number]

/**
 * Cómo cambia UN campo de un ejercicio a lo largo de las semanas de su fase
 * (#755). Dos formas, excluyentes: `step` (lineal, acotada por `min`/`max`) o
 * `values` (un valor por semana, índice 0 = primera semana de la fase). Lo
 * aplica `lib/weeklyProgression.ts`, que es donde está documentada la
 * semántica completa.
 */
export interface WeeklyProgression {
  field: ProgressionField
  /** Delta por semana. Excluyente con `values`. */
  step?: number
  /** Valor por semana; índice 0 = primera semana de la fase. Excluyente con `step`. */
  values?: readonly (number | string)[]
  /** Suelo de la forma lineal (para `step` negativo). */
  min?: number
  /** Techo de la forma lineal. */
  max?: number
}

/** Una rampa o varias sobre el mismo ejercicio, nunca dos sobre el mismo campo. */
export type WeeklyProgressionSpec = WeeklyProgression | readonly WeeklyProgression[]

export interface ExerciseTempo {
  /** Lowering phase duration in seconds (e.g. eccentric: 5 = "baja 5s") */
  eccentric?: number
  /** Pause at bottom position in seconds */
  pauseBottom?: number
  /** Lifting phase duration in seconds (1 = explosive) */
  concentric?: number
  /** Pause at top position in seconds */
  pauseTop?: number
}

export interface Exercise {
  id: string
  name: string
  /** Usually a number, but can be a string like "m\u00FAltiples" or "intentos" */
  sets: number | string
  reps: string
  rest: number
  muscles: string
  note: string
  youtube: string
  priority: Priority
  isTimer?: boolean
  timerSeconds?: number
  pbRecordId?: string
  demoImages?: string[]
  demoVideo?: string
  supersetGroup?: string  // exercises with same group ID are done back-to-back
  equipment?: string[]
  created_by?: string
  status?: ExerciseStatus
  variant_of?: string
  promoted_from?: string
  difficulty?: DifficultyLevel
  section?: 'warmup' | 'main' | 'cooldown'
  stretchType?: 'dynamic' | 'static'
  tempo?: ExerciseTempo
  /**
   * Cómo cambia este ejercicio a lo largo de las semanas de su fase (#755).
   * `program_exercises.weekly_progression`. Lo aplica `applyWeeklyProgression`
   * (`lib/weeklyProgression.ts`); sin el campo, el ejercicio se comporta
   * exactamente como antes de #755.
   */
  weeklyProgression?: WeeklyProgressionSpec
}

export interface Workout {
  phase: number
  day: DayId
  title: string
  exercises: Exercise[]
  /**
   * `true` cuando `applyDeload` (#716) ya ha reducido las series: la semana en
   * curso es la última de una fase con `deload_last_week`. Las pantallas lo
   * usan para el badge «Semana de descarga»; no lo pone ningún dato de PB.
   */
  deload?: boolean
}

/** Keyed as `p${phase}_${day}`, e.g. "p1_lun" */
export type WorkoutsMap = Record<string, Workout>

export interface Phase {
  id: number
  name: string
  nameKey?: string
  weeks: string
  color: string
  bg: string
  /**
   * `program_phases.deload_last_week` (#716): la última semana del rango
   * `weeks` es de descarga. Ausente = `false`.
   */
  deloadLastWeek?: boolean
}

export interface CardioDayConfig {
  activityType: CardioActivityType
  targetDistanceKm?: number
  targetDurationMin?: number
}

export interface CircuitExercise {
  exerciseId: string
  name: TranslatableField
  reps?: string
  workSecondsOverride?: number
  restSecondsOverride?: number
}

export interface CircuitDefinition {
  id: string
  name: TranslatableField
  mode: 'circuit' | 'timed'
  exercises: CircuitExercise[]
  rounds: number
  restBetweenExercises: number
  restBetweenRounds: number
  workSeconds?: number
  restSeconds?: number
}

export interface WeekDay {
  id: DayId
  name: string
  nameKey?: string
  focus: string
  focusKey?: string
  type: DayType
  color: string
  cardioConfig?: CardioDayConfig
  circuitConfig?: CircuitDefinition
}

// ─── Progress & Sessions ─────────────────────────────────────────────────────

export interface SetData {
  reps: string
  note: string
  weight?: number
  rpe?: number  // Rate of Perceived Exertion 1-10
  timestamp: number
}

export interface ExerciseLog {
  sets: SetData[]
  date: string
  workoutKey: string
  exerciseId: string
}

/** Wall-clock time spent on one exercise within a session (sets + intra-rests) */
export interface ExerciseTiming {
  exerciseId: string
  exerciseName: string
  seconds: number
}

export interface SessionDone {
  done: true
  date: string
  workoutKey: string
  /** Nº de sesiones completadas para este día+workout. Ausente = 1.
   *  Permite contar repeticiones del mismo entrenamiento el mismo día,
   *  que comparten la misma clave `done_${date}_${workoutKey}` en el ProgressMap. */
  count?: number
  completedAt?: number
  note: string
  warmupCompleted?: boolean
  warmupSkipped?: boolean
  warmupDurationSeconds?: number
  cooldownCompleted?: boolean
  cooldownSkipped?: boolean
  cooldownDurationSeconds?: number
  durationSeconds?: number
  posesCompleted?: number
  totalPoses?: number
  exerciseTimings?: ExerciseTiming[]
  /**
   * Si está presente, este marcador de "día hecho" deriva de una sesión de
   * cardio (cardio_sessions) vinculada a un día de programa — NO de la colección
   * `sessions`. Las listas de historial/actividad/stats lo IGNORAN (la sesión de
   * cardio ya se pinta por separado vía useCardioSessions); solo existe para que
   * isWorkoutDone marque el día del programa como completado.
   */
  cardioSessionId?: string
}

/** The progress map stores both exercise logs and session-done markers */
export type ProgressMap = Record<string, ExerciseLog | SessionDone>

export interface Settings {
  phase: number
  startDate: string | null
  /**
   * `settings.weekly_goal`. NO es el objetivo que se enseña: úsalo a través de
   * `getEffectiveWeeklyGoal` (`lib/weeklyGoal.ts`), que lo ignora mientras
   * `weeklyGoalCustom` no sea `true` (#853).
   */
  weeklyGoal: number
  /** `settings.weekly_goal_custom`: el usuario fijó `weeklyGoal` a mano. */
  weeklyGoalCustom?: boolean
  /**
   * `settings.weekly_goal_log`: cambios del objetivo EFECTIVO, `[{from, goal}]`.
   * Lo mantiene `useWorkoutStreak` y lo leen la racha del cliente y la del
   * servidor (#801). `undefined` = aún no se ha leído de PocketBase.
   */
  weeklyGoalLog?: { from: string; goal: number }[]
  pr_pullups?: number
  pr_pushups?: number
  pr_lsit?: number
  pr_pistol?: number
  pr_handstand?: number
  /** Universal PRs: exerciseId → best achieved reps. Authoritative for ALL
   *  exercises. The 5 pr_* fields above are kept in sync for legacy UI. */
  prs?: Record<string, number>
  /** Weight PRs (gym/weighted exercises): exerciseId → best set by estimated
   *  1RM. Like `prs`, localStorage-only — rebuilt from sets_log.weight_kg. */
  weight_prs?: Record<string, WeightPR>
}

/** Best weighted set for an exercise: raw kg + reps and its estimated 1RM. */
export interface WeightPR {
  weight: number
  reps: number
  e1rm: number
}

// ─── Auth ────────────────────────────────────────────────────────────────────

/**
 * PocketBase user record shape.
 * The exact fields depend on the PB `users` collection schema;
 * these are the ones used throughout the app.
 */
export interface User {
  id: string
  email: string
  name?: string
  avatar?: string
  created?: string
  updated?: string
  /**
   * Nombre público, editable en el perfil. Es el que se pinta en el muro, en
   * las clasificaciones y en las tarjetas para compartir; el `name` de arriba
   * es el que trae el registro de auth y casi nunca es el que se enseña.
   */
  display_name?: string
  /** Código de invitación propio (#354). */
  referral_code?: string
}

/**
 * El usuario logueado, tal y como lo devuelve PocketBase.
 *
 * Es el `RecordModel` de PB (que trae `[key: string]: any`, así que cualquier
 * campo de la colección `users` se puede leer sin que TypeScript proteste)
 * intersecado con `User` para DECLARAR los campos que la app usa de verdad.
 * Sin esta intersección `User` era tipo muerto —nadie tipaba el usuario con
 * ella— y `display_name`/`referral_code` se leían con `(user as any)` por toda
 * la app: casts que nunca hicieron nada porque el índice de `RecordModel` ya
 * los permitía (#531).
 *
 * `Partial<User>`, y no `User`, porque `RecordModel` tiene que poder asignarse
 * a este tipo tal cual: los campos obligatorios de `User` no los declara.
 */
export type AuthUser = RecordModel & Partial<User>

// ─── Work Day ────────────────────────────────────────────────────────────────

export type PauseType = '25' | '60'

export interface Pause {
  at: string   // ISO timestamp
  type: PauseType
}

export interface WorkDay {
  workStart: string | null   // ISO timestamp
  workEnd: string | null     // ISO timestamp
  pauses: Pause[]
  date: string               // YYYY-MM-DD
}

// ─── Lumbar Page ─────────────────────────────────────────────────────────────

export interface ProtocolExercise {
  name: string
  time: number | null
  reps: string
  note: string
  youtube: string
  isTimer?: boolean
}

export interface Protocol {
  id: string
  name: string
  desc: string
  accent: string
  border: string
  badge: string
  dot: string
  duration: string
  exercises: ProtocolExercise[]
}

export interface LumbarCheck {
  date: string
  lumbar_score: number       // 1-5
  slept_well?: boolean       // derived from sleep_entries when available
  sitting_hours: number
  created_at: string         // ISO timestamp
}

// ─── Exercise Media ─────────────────────────────────────────────────────────

export interface ExerciseMedia {
  pbRecordId?: string
  demoImages?: string[]
  demoVideo?: string
}

// ─── Programs ────────────────────────────────────────────────────────────────

export type UserRole = 'user' | 'editor' | 'admin'
export type UserTier = 'free' | 'premium'
export type ProgramDifficulty = 'beginner' | 'intermediate' | 'advanced'

export type ProgramGoalType = 'fat_loss' | 'muscle_gain' | 'maintain' | 'skill'
export type ProgramSkill = 'pull_up' | 'handstand' | 'muscle_up' | 'planche'
export type ProgramIntensity = 'light' | 'moderate' | 'intense'

/**
 * Nivel de exposición elegido por el autor (#603).
 *
 * `link` está en el enum y en el selector, pero en la API de colección se
 * comporta como `private`: las reglas de lectura solo abren `public`. Lo hace
 * alcanzable la landing anónima de #604, que sirve el programa desde
 * `pb_hooks` con `$app`.
 */
export type ProgramVisibility = 'private' | 'link' | 'public'

export interface ProgramMeta {
  id: string
  name: string
  description: string
  duration_weeks: number
  created_by?: string
  created_by_name?: string
  is_official?: boolean
  is_featured?: boolean
  /** Variante «Mujer ·» de su celda nivel × objetivo (#717): «PARA TI» la prefiere si `sex === 'female'`. */
  for_women?: boolean
  /** Desempate explícito del catálogo curado (#717); 0 o ausente = sin orden. */
  sort_order?: number
  /** Vacío en filas creadas por clientes anteriores a #603: se trata como `private`. */
  visibility?: ProgramVisibility
  difficulty?: ProgramDifficulty
  cover_image?: string
  /** Resolved cover image URL (built from PB file service) */
  cover_image_url?: string
  /** Foco de la portada, «x y» en %; vacío = centrado (`lib/coverFocus.ts`). */
  cover_focus?: string
  discipline?: 'yoga' | 'calistenia'
  /** Catalog-matching fields (see specs/2026-04-18-programs-catalog-personas-design.md) */
  goal_type?: ProgramGoalType
  skill?: ProgramSkill
  intensity?: ProgramIntensity
  days_per_week?: number
  equipment_required?: string[]
  contraindications?: string[]
  /** Clave estable del catálogo oficial (#712); vacía en programas de usuario. */
  slug?: string
  /**
   * Ruta al terminar (#935): slugs en orden de preferencia. Solo la llevan los
   * oficiales; `lib/nextProgram.ts` la usa antes que el nivel.
   */
  next_programs?: string[]
  /**
   * «Cómo seguir este programa» (#618) — ya localizado. `undefined` significa
   * «no se ha cargado», que no es lo mismo que `''` («el autor no escribió
   * nada»): el catálogo de `usePrograms` no trae este campo, así que la ficha
   * lo pide aparte.
   */
  instructions?: string
  /**
   * Id del programa del que se duplicó este (#620). Vacío en los originales, en
   * los duplicados anteriores a #620 —el vínculo no se guardaba— y en aquellos
   * cuyo original se borró: `forked_from` va SIN cascade a propósito, así que la
   * copia sobrevive y PocketBase le vacía la relación.
   */
  forked_from?: string
  /** Nombre YA LOCALIZADO del programa original. El campo en PB es `json {es,en}`. */
  forked_from_name?: string
  /** Autor del original, por `authorDisplayName` (`display_name || name || email`). */
  forked_from_author?: string
}

// ─── Nutrition ──────────────────────────────────────────────────────────────

export type FoodCategory =
  | 'proteinas'
  | 'carbohidratos'
  | 'frutas'
  | 'verduras'
  | 'lacteos'
  | 'grasas'
  | 'legumbres'
  | 'bebidas'
  | 'procesados'
  | 'otros'

export type PortionUnit = 'g' | 'kg' | 'ml' | 'L' | 'oz' | 'unidad'

export const UNIT_WEIGHT_GRAMS: Record<PortionUnit, number> = {
  g: 1,
  kg: 1000,
  ml: 1,
  L: 1000,
  oz: 28.35,
  unidad: 100,
}

export interface FoodItem {
  name: string
  portionAmount: number
  portionUnit: PortionUnit
  unitWeightInGrams: number
  calories: number
  protein: number
  carbs: number
  fat: number
  baseCal100: number
  baseProt100: number
  baseCarbs100: number
  baseFat100: number
  category?: FoodCategory
  tags?: string[]
  portionNote?: string
}

export type MealType = 'desayuno' | 'almuerzo' | 'cena' | 'snack'

export interface MealTemplate {
  id?: string
  user?: string
  name: string
  foods: FoodItem[]
  mealType: MealType
  usageCount: number
  lastUsedAt: string
}

/** Plantilla reutilizable de sesión libre: la lista de ejercicios que el
 *  usuario armó, para re-lanzar el mismo entreno otra vez. */
export interface FreeSessionTemplate {
  id?: string
  user?: string
  title: string
  exercises: Exercise[]
  usageCount: number
  lastUsedAt: string
}

export interface FoodHistoryItem {
  id?: string
  user?: string
  foodData: FoodItem
  mealType: MealType
  loggedHour: number
  usageCount: number
  lastUsedAt: string
}

export interface MealReminder {
  id?: string
  user?: string
  mealType: MealType
  hour: number
  minute: number
  enabled: boolean
  daysOfWeek: number[]
}

export type NutritionSource = 'manual' | 'ai_weekly_plan' | 'ai_daily_plan'

export type QualityScore = 'A' | 'B' | 'C' | 'D' | 'E'

export interface QualityBreakdown {
  positives: string[]
  negatives: string[]
  summary: string
}

export interface QualitySuggestion {
  text: string
  alternatives: { name: string; portionNote: string }[]
}

export interface NutritionEntry {
  id?: string
  user?: string
  photoUrls?: string[]
  mealType: 'desayuno' | 'almuerzo' | 'cena' | 'snack'
  foods: FoodItem[]
  totalCalories: number
  totalProtein: number
  totalCarbs: number
  totalFat: number
  aiModel?: string
  source?: NutritionSource
  loggedAt: string
  /** Wall-clock time the user finished the meal (PB datetime). Falls back to loggedAt when unset. */
  eatenAt?: string
  /** How long the meal took, in minutes. */
  durationMin?: number
  qualityScore?: QualityScore
  qualityBreakdown?: QualityBreakdown
  qualityMessage?: string
  qualitySuggestion?: QualitySuggestion | null
}

export interface NutritionCoachInsight {
  id?: string
  user?: string
  type: 'daily' | 'weekly'
  periodStart: string
  overallScore?: QualityScore
  insights?: { patterns: { type: string; message: string }[]; highlights: string[]; concerns: string[] }
  coachMessage?: string
  streaks?: { currentGood: number; bestGood: number; currentBad: number }
  generatedAt?: string
}

export type BadgeType = 'first_a' | 'streak_3' | 'streak_7' | 'streak_30' | 'weekly_improvement' | 'no_e_week' | 'balanced_day' | 'comeback'

export interface NutritionBadge {
  id?: string
  user?: string
  badgeType: BadgeType
  earnedAt?: string
  metadata?: Record<string, unknown>
}

export type NutritionGoalType = 'muscle_gain' | 'fat_loss' | 'recomp' | 'maintain'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
export type Sex = 'male' | 'female'

export interface NutritionGoal {
  id?: string
  user?: string
  dailyCalories: number
  dailyProtein: number
  dailyCarbs: number
  dailyFat: number
  goal: NutritionGoalType
  weight: number
  height: number
  age: number
  sex: Sex
  activityLevel: ActivityLevel
  /** Origen del objetivo: 'auto' (derivado de la fórmula) o 'manual' (editado por el usuario). #243 */
  source?: 'auto' | 'manual'
}

export interface DailyTotals {
  calories: number
  protein: number
  carbs: number
  fat: number
}

// ─── Exercise Progressions ─────────────────────────────────────────────────

export interface ExerciseProgression {
  id?: string
  exerciseId: string
  exerciseName: string
  category: string
  difficultyOrder: number
  nextExerciseId?: string
  prevExerciseId?: string
  targetRepsToAdvance: number
  sessionsAtTarget: number
}

// ─── Cardio / GPS ─────────────────────────────────────────────────────────
export type CardioActivityType = 'running' | 'walking' | 'cycling'

export interface GpsPoint {
  lat: number
  lng: number
  alt?: number
  timestamp: number
  speed?: number
  accuracy?: number
  /** True when this point is the re-entry after a background gap (>30s without GPS) */
  gap?: boolean
}

export interface KmSplit {
  km: number
  time_seconds: number
  pace: number // min/km
}

export interface CardioSession {
  id?: string
  user?: string
  program?: string
  program_day_key?: string
  activity_type: CardioActivityType
  gps_points: GpsPoint[]
  distance_km: number
  duration_seconds: number
  avg_pace: number
  elevation_gain: number
  started_at: string
  finished_at: string
  note?: string
  calories_burned?: number
  max_pace?: number
  avg_speed_kmh?: number
  max_speed_kmh?: number
  splits?: KmSplit[]
  /** Frecuencia cardíaca y calorías reales importadas del reloj (Health Connect / HealthKit). */
  hr_avg?: number
  hr_max?: number
  calories_actual?: number
}

// ─── Challenges ──────────────────────────────────────────────────────────────

export type ChallengeMetric =
  | 'most_sessions'
  | 'most_pullups'
  | 'most_pushups'
  | 'longest_streak'
  | 'most_lsit'
  | 'most_handstand'
  | 'exercise'
  | 'custom'
  /** Acumulativas (#352): totales derivados de registros canónicos en la ventana del reto. */
  | 'total_workouts'
  | 'total_exercise'
  | 'total_distance'
export type ChallengeStatus = 'active' | 'ended'

export interface Challenge {
  id: string
  creator: string
  title: string
  metric: ChallengeMetric
  custom_metric?: string
  /** Catalog slug when metric === 'exercise' or 'total_exercise' (matches sets_log.exercise_id). */
  exercise_slug?: string
  description?: string
  goal?: number
  starts_at: string
  ends_at: string
  status: ChallengeStatus
  /** Curado por admin/editor para la card de Home (#351); false por defecto. */
  is_featured?: boolean
  /** Stable catalog identity for a beginner preset enrollment. */
  preset_key?: string
  /** 'express' = reto de referidos: daily_target reps/día durante duration_days. */
  type?: 'standard' | 'express'
  /**
   * Relation id a exercises_catalog. Solo retos express, y solo los ANTIGUOS:
   * los nuevos identifican el ejercicio por `exercise_slug` como el resto de
   * retos con metric 'exercise'. Se conserva para poder resolver el slug de los
   * que ya existen (ver `useChallengeExpress`).
   */
  exercise_id?: string
  daily_target?: number
  duration_days?: number
}

export interface ChallengeParticipant {
  id: string
  challenge: string
  user: string
}

// ─── Comments ───────────────────────────────────────────────────────────────

export interface CommentRecord {
  id: string
  session_id: string
  author: string
  text: string
  parent_id: string | null
  created: string
}

// ─── Notifications ──────────────────────────────────────────────────────────

export type NotificationType = 'follow' | 'reaction' | 'comment' | 'comment_reply' | 'challenge_join' | 'challenge_complete' | 'achievement' | 'streak' | 'referral_signup' | 'referral_bonus' | 'friend_streak' | 'friend_achievement' | 'friend_workout' | 'friend_joined' | 'inactivity_24h' | 'inactivity_72h' | 'inactivity_7d' | 'inactivity_14d' | 'inactivity_new_start' | 'challenge_reminder' | 'program_complete_nudge'

export interface NotificationRecord {
  id: string
  user: string
  type: NotificationType
  actor: string
  reference_id: string
  reference_type: string
  read: boolean
  data?: Record<string, any>
  created: string
}

// ─── Sleep Tracking ──────────────────────────────────────────────────────────

export interface SleepEntry {
  id: string
  user: string
  date: string
  bedtime: string
  wake_time: string
  awakenings: number
  quality: number
  duration_minutes: number
  awake_minutes?: number
  caffeine?: boolean
  screen_before_bed?: boolean
  stress_level?: number
  note?: string
  /** 'health_connect' = importada del reloj (sin despertares); vacío/'manual' = apuntada a mano. */
  source?: string
  created: string
  updated: string
}

export interface SleepInsightPayload {
  headline: string
  avgDurationMin: number
  avgQuality: number
  bedtimeConsistency: 'consistent' | 'variable' | 'irregular'
  patterns: string[]
  suggestion: string
  trend: 'improving' | 'declining' | 'stable'
  model_used?: string
}
// ─── Weekly Meal Plan ───────────────────────────────────────────────────────

export interface WeeklyMealPlan {
  id: string
  user: string
  week_start: string
  status: 'active' | 'archived'
  goal_snapshot: DailyTotals
  ai_model: string
  created: string
  updated: string
}

export interface WeeklyPlannedMeal {
  id: string
  meal_type: MealType
  label: string
  description: string
  calories: number
  protein: number
  carbs: number
  fat: number
  logged: boolean
  logged_entry_id?: string
  recipe?: Recipe | null   // F2 #171: solo presente en planes pantry-aware; planes viejos no lo traen
}

// Comida de un plan pantry-aware ANTES de persistir (sin id/logged — los agrega el job)
export interface PantryPlannedMeal {
  meal_type: MealType
  label: string
  description: string
  calories: number
  protein: number
  carbs: number
  fat: number
  recipe: Recipe | null
}

export interface PantryDayPlanResult {
  target_date: string | null
  meals: PantryPlannedMeal[]
  notes: string
  model_used?: string
}

export interface WeeklyPlanDay {
  id: string
  plan: string
  user: string
  date: string
  day_index: number
  meals: WeeklyPlannedMeal[]
  notes: string
}

// ─── Plan de UN día (colección meal_day_plans) ──────────────────────────────

/** Con qué se generó el plan: solo la despensa, o libre etiquetando qué comprar. */
export type PlanSource = 'pantry' | 'buy'

/**
 * Plan de un solo día, persistido en PB para que web y móvil vean lo mismo.
 * Colección aparte de weekly_meal_plans a propósito: esa asume una única fila
 * activa por usuario y meterlos juntos rompería el plan semanal en clientes
 * viejos. Las comidas comparten forma con las del plan semanal, así que la
 * misma fila de UI sirve para ambos.
 */
export interface MealDayPlan {
  id: string
  user: string
  /** YYYY-MM-DD ya normalizado (PB devuelve "YYYY-MM-DD 00:00:00.000Z"). */
  target_date: string
  source: PlanSource
  /** Qué representa goal_snapshot: día entero o lo que quedaba al generarlo. */
  macro_basis: 'full' | 'remaining'
  status: 'active' | 'archived'
  goal_snapshot: DailyTotals
  pantry_snapshot: PantrySnapshotItem[]
  meals: WeeklyPlannedMeal[]
  notes: string
  ai_model: string
  created?: string
  updated?: string
}

// ─── Races ──────────────────────────────────────────────────────────────────
export type {
  RaceMode,
  RaceStatus,
  RaceActivityType,
  ParticipantStatus,
  Race,
  RaceParticipant,
  RaceGpsPoint,
} from './race'

// ─── Collaborative circuit battles ────────────────────────────────────────
export type {
  BattleStatus,
  BattleParticipantStatus,
  BattleTarget,
  BattleExerciseTarget,
  BattleScoringMode,
  BattleConfiguration,
  Battle,
  BattleProgress,
  BattleParticipant,
  BattleInvite,
  BattleScoreInput,
  BattleScore,
} from './battle'

// ─── Programas de comunidad (#353) ──────────────────────────────────────────
// Distintos de los programas de entrenamiento (`ProgramMeta` y compañía).
export type {
  CommunityMilestoneKind,
  CommunityMembershipStatus,
  CommunityProgram,
  CommunityProgramMilestone,
  CommunityProgramMember,
} from './community-program'

// ─── Pantry ─────────────────────────────────────────────────────────────────
export type {
  PantryCategory, PantryUnit, PantryConfidence, PantryStatus, PantrySource,
  PantryEventType, PantryIntent, PantryItem, PantryEvent,
  PantryParsedItem, PantryParseResult,
  ReceiptParsedItem, ReceiptParseResult,
  PantrySnapshotItem, Recipe, RecipeIngredient,
  HowManyMealsBreakdownRow, HowManyMealsResult,
  ShoppingReason, ShoppingListItem, ShoppingList,
  SavedRecipe,
  ConsumptionMatch, MatchConsumptionResult,
} from './pantry'

// ─── Feed de actividad ──────────────────────────────────────────────────────
export { FEED_ITEM_TYPES } from './feed'
export type {
  FeedItem, FeedItemType,
  FeedCardioMeta, FeedCircuitMeta, FeedChallengeMeta, FeedRaceMeta, FeedBattleMeta,
} from './feed'
