#!/usr/bin/env node
/**
 * Build a comprehensive, deduplicated exercise catalog.
 *
 * DEFAULT (no flag) = OFFLINE MERGE:
 *   - Reads existing packages/core/data/exercise-catalog.json as base
 *   - Merges seeds/exercises/*.json using seeds/exercises/_id-map.json
 *   - Enriches existing entries where a seed maps to their id
 *   - Adds new entries for seeds that have no existing id
 *   - Merges seeds/exercisedb/exercises.json (ExerciseDB v1 layer, es/en):
 *     matched entries (curated seeds/exercisedb/_matches.json + exact
 *     normalized-name equality) are enriched in place; the rest are added
 *     as new `source: 'exercisedb'` entries. See
 *     scripts/prepare-exercisedb-seed.mjs for the seed's provenance.
 *     seeds/exercisedb/_overrides.json then patches equipment / difficulty /
 *     text of individual ExerciseDB entries (they are not in base.json).
 *   - Writes identical JSON to all 3 catalog copies
 *
 * --refresh-wger flag = ONLINE: fetches from wger API (old behavior), THEN merges seeds.
 *
 * Translatable fields (name, muscles, note, description) are stored as
 * i18n JSON objects: { es: "...", en: "..." }.
 *
 * Usage:
 *   node scripts/build-exercise-catalog.mjs            # OFFLINE merge (default)
 *   node scripts/build-exercise-catalog.mjs --refresh-wger  # online wger fetch + merge
 */

import { readFileSync, writeFileSync } from 'fs'
import { resolve, join } from 'path'

const ROOT = resolve(import.meta.dirname, '..')
// FROZEN pre-merge base (local + wger layer). OFFLINE merge reads this — never
// the merged output — so re-running the pipeline from a clean checkout is
// idempotent. `--refresh-wger` rewrites this snapshot from the wger fetch.
const BASE_PATH = join(ROOT, 'packages/core/data/exercise-catalog.base.json')
const SEEDS_DIR = join(ROOT, 'seeds/exercises')
const ID_MAP_PATH = join(SEEDS_DIR, '_id-map.json')
// ExerciseDB layer (seeds/exercisedb/) — see scripts/prepare-exercisedb-seed.mjs
const EXDB_PATH = join(ROOT, 'seeds/exercisedb/exercises.json')
const EXDB_MATCHES_PATH = join(ROOT, 'seeds/exercisedb/_matches.json')
// Curated per-entry corrections for ExerciseDB rows that are NOT persisted in
// base.json (they are rebuilt from the seed on every run, so editing the output
// would be lost). Keyed by final catalog id. See #714.
const EXDB_OVERRIDES_PATH = join(ROOT, 'seeds/exercisedb/_overrides.json')
// Curated es descriptions for wger entries whose upstream has no es translation
// (the fetch falls back to `es: enDesc`, which leaks English into the Spanish UI)
// Copias del mismo ejercicio que se ocultan sin borrar su id
const DUPLICATES_PATH = join(ROOT, 'seeds/exercise-duplicates.json')
const WGER_ES_OVERRIDES_PATH = join(ROOT, 'seeds/wger-es-overrides.json')

// 3 output copies — must always be byte-identical
const OUTPUT_PATHS = [
  join(ROOT, 'packages/core/data/exercise-catalog.json'),
  join(ROOT, 'mcp-server/data/exercise-catalog.json'),
  join(ROOT, 'mcp-server/src/data/exercise-catalog.json'),
]

const WGER_BASE = 'https://wger.de/api/v2'

// Seed file -> catalog category map
const SEED_CAT_MAP = {
  'push': 'push',
  'pull': 'pull',
  'legs': 'legs',
  'core': 'core',
  'skills': 'skill',
  'mobility': 'movilidad',
  'glutes-lower-back': 'lumbar',
  'cardio': 'full',
}

// Deterministic seed file order
const SEED_FILES = Object.keys(SEED_CAT_MAP).sort()

// ── Equipment mapping (seed English keys → canonical Spanish ids) ─────────────
const EQUIP_MAP = {
  'jump_rope': 'cuerda',         // #714: antes se perdía como 'ninguno'
  'pull_up_bar': 'barra_dominadas',
  'bench': 'banco',
  'rings': 'anillas',
  'resistance_band': 'banda_elastica',
  'weighted_vest': 'lastre',
  'step_box': 'escalon',
  'towel': 'toalla',
  'wall': 'pared',
  'parallel_bars': 'paralelas',
  // canonical keys pass through unchanged
  'ninguno': 'ninguno',
  'barra_dominadas': 'barra_dominadas',
  'paralelas': 'paralelas',
  'anillas': 'anillas',
  'banda_elastica': 'banda_elastica',
  'lastre': 'lastre',
  'fitball': 'fitball',
  'rueda_abdominal': 'rueda_abdominal',
  'trx': 'trx',
  'banco': 'banco',
  'kettlebell': 'kettlebell',
  'pared': 'pared',
  'toalla': 'toalla',
  'escalon': 'escalon',
}

const CANONICAL_EQUIPMENT = new Set([
  'ninguno','barra_dominadas','paralelas','anillas','banda_elastica',
  'lastre','fitball','rueda_abdominal','trx','banco','kettlebell',
  'pared','toalla','escalon',
])

const LOSSY_MAP_LOG = [] // track lossy mappings

function mapEquipment(equipArr) {
  if (!Array.isArray(equipArr) || equipArr.length === 0) return ['ninguno']
  const result = new Set()
  for (const e of equipArr) {
    if (EQUIP_MAP[e] !== undefined) {
      result.add(EQUIP_MAP[e])
    } else if (CANONICAL_EQUIPMENT.has(e)) {
      result.add(e)
    } else {
      console.warn(`  WARN: Unknown equipment key "${e}" — keeping as-is`)
      result.add(e)
    }
  }
  if (result.size === 0) return ['ninguno']
  return [...result]
}

function mapDifficulty(dl) {
  const valid = new Set(['beginner', 'intermediate', 'advanced'])
  if (!valid.has(dl)) {
    throw new Error(`Invalid difficulty_level "${dl}" — must be beginner|intermediate|advanced`)
  }
  return dl
}

function youtubeUrl(name) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' exercise tutorial')}`
}

/** Extract plain string from an i18n field (or pass through plain strings). */
function str(field, lang = 'es') {
  if (!field) return ''
  if (typeof field === 'string') return field
  return field[lang] ?? field['es'] ?? Object.values(field)[0] ?? ''
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

async function fetchJSON(url, timeoutMs = 8000) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timeout)
    if (!res.ok) return null
    return await res.json()
  } catch { clearTimeout(timeout); return null }
}

// ── wger mappings ─────────────────────────────────────────────────────────────
const WGER_MUSCLE_MAP = {
  1: 'Biceps', 2: 'Deltoides', 3: 'Pecho', 4: 'Trapecio',
  5: 'Pecho', 6: 'Core', 7: 'Pantorrillas', 8: 'Gluteos',
  9: 'Dorsal', 10: 'Dorsal', 11: 'Biceps', 12: 'Core',
  13: 'Pantorrillas', 14: 'Cuadriceps', 15: 'Isquios',
}

const WGER_EQUIP_MAP = {
  1: 'lastre', 3: 'lastre', 4: 'ninguno', 5: 'fitball',
  6: 'barra_dominadas', 7: 'ninguno', 8: 'banco', 9: 'banco', 10: 'kettlebell',
}

const SEARCH_TERMS = [
  'push up', 'push-up', 'dip', 'handstand push', 'pike push', 'diamond push',
  'archer push', 'decline push', 'incline push', 'clap push', 'wide push',
  'hindu push', 'one arm push', 'pseudo planche', 'sphinx',
  'pull up', 'pull-up', 'chin up', 'row', 'inverted row', 'australian',
  'muscle up', 'face pull', 'typewriter', 'commando', 'towel pull',
  'squat', 'lunge', 'pistol', 'bulgarian', 'nordic curl', 'calf raise',
  'step up', 'wall sit', 'box jump', 'shrimp squat', 'hip thrust',
  'glute', 'leg raise', 'sissy squat', 'cossack', 'split squat',
  'plank', 'crunch', 'sit up', 'hollow body', 'dead bug', 'v up',
  'dragon flag', 'ab wheel', 'windshield wiper', 'mountain climber',
  'flutter kick', 'bicycle crunch', 'russian twist', 'toe touch',
  'leg raise hang', 'knee raise', 'side plank',
  'handstand', 'l-sit', 'l sit', 'front lever', 'back lever', 'planche',
  'human flag', 'muscle-up', 'frog stand', 'crow pose', 'elbow lever',
  'skin the cat', 'ring', 'tuck planche', 'iron cross',
  'stretch', 'yoga', 'mobility', 'hip flexor', 'pigeon pose',
  'thoracic', 'foam roll', 'shoulder dislocate', 'pancake',
  'hamstring stretch', 'quad stretch', 'calf stretch',
  'burpee', 'jumping jack', 'bear crawl', 'high knee', 'skater',
  'jump rope', 'star jump', 'inchworm', 'turkish get up',
  'bridge', 'superman', 'bird dog', 'good morning', 'back extension',
  'hip hinge', 'reverse hyper',
]

const MACHINE_KEYWORDS = [
  'machine', 'barbell', 'dumbbell', 'cable', 'smith', 'ez bar', 'ez-bar',
  'kettlebell', 'trap bar', 'plate pinch', 'rope pull', 'bench press',
  'lat pull down', 'lat pulldown', 'pulldown', 'pullover machine',
  'pulley', 'leg press', 'leg curl machine', 'leg extension',
  'incline bench', 'decline bench', 'power clean', 'deadlift', 'snatch',
  'landmine', 'sled', 'hack squat machine', 'pec deck', 'fly machine',
  'cable fly', 'cable cross', 'seated row machine', 'chest press machine',
  'shoulder press machine', 'ab machine', 'hip abduct', 'hip adduct',
  'treadmill', 'elliptical', 'rowing machine', 'stairmaster',
]

function normalize(name) {
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim()
}

function slugify(name) {
  return name.toLowerCase()
    .replace(/[áà]/g, 'a').replace(/[éè]/g, 'e').replace(/[íì]/g, 'i')
    .replace(/[óò]/g, 'o').replace(/[úù]/g, 'u').replace(/ñ/g, 'n')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
}

function inferCategory(name, muscles, note = '') {
  const n = name.toLowerCase()
  const m = muscles.toLowerCase()
  const nt = note.toLowerCase()

  if (n.includes('handstand') || n.includes('l-sit') || n.includes('l sit') ||
      n.includes('muscle-up') || n.includes('muscle up') ||
      n.includes('front lever') || n.includes('back lever') || n.includes('planche') ||
      n.includes('human flag') || n.includes('skill') || n.includes('test de fuerza') ||
      n.includes('iron cross') || n.includes('maltese') || n.includes('frog stand') ||
      n.includes('crow pose') || n.includes('elbow lever') || n.includes('ring support')) return 'skill'
  if (n.includes('stretch') || n.includes('yoga') || n.includes('mobility') || n.includes('movilidad') ||
      n.includes('cat-cow') || n.includes('cat cow') || n.includes('pigeon') || n.includes('child') ||
      n.includes('forward fold') || n.includes('hip flexor') || n.includes('hip mobility') ||
      n.includes('thoracic') || n.includes('cossack') || n.includes('jefferson') ||
      n.includes('world') || n.includes('90/90') || n.includes('psoas') ||
      n.includes('ankle mobil') || n.includes('wrist mobil') || n.includes('arm circle') ||
      n.includes('leg swing') || n.includes('inchworm') || n.includes('shoulder dislocate') ||
      n.includes('pancake') || n.includes('pike stretch') || n.includes('foam roll') ||
      n.includes('quad stretch') || n.includes('calf stretch') || n.includes('hamstring stretch') ||
      n.includes('3d lunge warmup')) return 'movilidad'
  if (n.includes('bird-dog') || n.includes('bird dog') || n.includes('superman') ||
      n.includes('glute bridge') || n.includes('hip bridge') ||
      n.includes('glute activation') || n.includes('back extension') ||
      n.includes('reverse hyper') || n.includes('hip hinge') ||
      nt.includes('lumbar')) return 'lumbar'
  if (n.includes('push-up') || n.includes('push up') || n.includes('pushup') ||
      n.includes('dip') || n.includes('pike push') || n.includes('pike hspu') ||
      n.includes('hspu') || n.includes('diamond') || n.includes('wide push') ||
      n.includes('archer push') || n.includes('sphinx') || n.includes('tiger bend') ||
      n.includes('hindu push') || n.includes('decline push') || n.includes('clapping push') ||
      n.includes('clap push') || n.includes('ring dip') || n.includes('wall push') ||
      n.includes('floor dip') || n.includes('bench dip') || n.includes('chair dip') ||
      n.includes('deficit push') || n.includes('weighted push') ||
      n.includes('finger push') || n.includes('side to side push') ||
      n.includes('parallettes push') || n.includes('incline push')) return 'push'
  if (n.includes('pull-up') || n.includes('pull up') || n.includes('pullup') ||
      n.includes('chin-up') || n.includes('chin up') || n.includes('chinup') ||
      n.includes('row') || n.includes('face pull') || n.includes('facepull') ||
      n.includes('retraccion') || n.includes('retracción') ||
      n.includes('australian') || n.includes('renegade') || n.includes('inverted row') ||
      n.includes('towel pull') || n.includes('dominada') || n.includes('typewriter') ||
      n.includes('commando') || n.includes('l-sit pull') || n.includes('skin the cat') ||
      n.includes('wide grip pull') || n.includes('close grip pull') ||
      n.includes('escapular') || n.includes('scap pull') || n.includes('scapula') ||
      n.includes('bent high pull') || n.includes('band pull') ||
      n.includes('neutral grip pull') || n.includes('archer pull') ||
      n.includes('isometric hold') || n.includes('dead hang') ||
      n.includes('recruitment pull')) return 'pull'
  if (n.includes('squat') || n.includes('sentadilla') || n.includes('lunge') ||
      n.includes('bulgarian') || n.includes('pistol') || n.includes('nordic') ||
      n.includes('step-up') || n.includes('step up') || n.includes('calf raise') ||
      n.includes('wall sit') || n.includes('box jump') || n.includes('shrimp') ||
      n.includes('good morning') || n.includes('rdl') || n.includes('skater') ||
      n.includes('tuck jump') || n.includes('high knee') || n.includes('goblet') ||
      n.includes('hindu squat') || n.includes('sissy') || n.includes('split squat') ||
      n.includes('hip thrust') || n.includes('hamstring kick') ||
      n.includes('hamstring choke') || n.includes('star jump') ||
      n.includes('squat jump') || n.includes('jump squat')) return 'legs'
  if (n.includes('hollow') || n.includes('plank') || n.includes('dead bug') ||
      n.includes('dragon flag') || n.includes('hanging leg raise') || n.includes('leg raise') ||
      n.includes('hanging knee raise') || n.includes('knee raise') ||
      n.includes('windshield') || n.includes('v-up') || n.includes('v up') ||
      n.includes('ab wheel') || n.includes('mountain climb') || n.includes('crunch') ||
      n.includes('sit up') || n.includes('sit-up') || n.includes('russian twist') ||
      n.includes('flutter kick') || n.includes('bicycle') || n.includes('toe touch') ||
      n.includes('plank jack') || n.includes('plank reach') || n.includes('reverse plank') ||
      n.includes('turkish get') ||
      (m.includes('core') && !m.includes('cuad') && !m.includes('dorsal') && !m.includes('pecho'))) return 'core'
  if (n.includes('burpee') || n.includes('jumping jack') || n.includes('bear crawl') ||
      n.includes('jump rope')) return 'full'
  return 'full'
}

function inferDifficulty(name) {
  const n = name.toLowerCase()
  if (n.includes('beginner') || n.includes('assisted') || n.includes('knee push') ||
      n.includes('wall push') || n.includes('wall sit') || n.includes('bodyweight squat') ||
      n.includes('basic') || n.includes('dead hang') || n.includes('arm circle') ||
      n.includes('inchworm') || n.includes('jumping jack') || n.includes('high knee') ||
      n.includes('mountain climb') || n.includes('crunch') || n.includes('bird dog') ||
      n.includes('glute bridge') && !n.includes('single') && !n.includes('march') ||
      n.includes('cat-cow') || n.includes('cat cow') || n.includes('child') ||
      n.includes('superman') || n.includes('v-up') || n.includes('v up') ||
      n.includes('flutter') || n.includes('leg swing') || n.includes('frog stand') ||
      n.includes('plank') && !n.includes('planche') && !n.includes('dynamic')) return 'beginner'
  if (n.includes('one arm') || n.includes('one-arm') || n.includes('handstand push') ||
      n.includes('muscle up') || n.includes('muscle-up') || n.includes('front lever full') ||
      n.includes('front lever completo') || n.includes('back lever') || n.includes('planche') ||
      n.includes('dragon flag') || n.includes('human flag') || n.includes('iron cross') ||
      n.includes('typewriter') || n.includes('weighted pull') || n.includes('tuck planche') ||
      n.includes('ring dip') || n.includes('windshield') || n.includes('full nordic') ||
      n.includes('pistol squat libre') || n.includes('pistol squat free') ||
      n.includes('shrimp squat completo') || n.includes('360') ||
      n.includes('tiger bend') || n.includes('clapping') || n.includes('clap push')) return 'advanced'
  return 'intermediate'
}

// ── Extract exercises from TS source files ────────────────────────────────────
function extractFromTS(filepath) {
  const content = readFileSync(filepath, 'utf8')
  const exercises = []
  const blocks = content.match(/\{[^{}]*id:\s*"[^"]+",\s*name:\s*"[^"]+"[^{}]*\}/g) || []

  for (const block of blocks) {
    const id = block.match(/id:\s*"([^"]+)"/)?.[1]
    const name = block.match(/name:\s*"([^"]+)"/)?.[1]
    const muscles = block.match(/muscles:\s*"([^"]+)"/)?.[1] || ''
    const sets = block.match(/sets:\s*(\d+)/)?.[1] || '3'
    const reps = block.match(/reps:\s*"([^"]+)"/)?.[1] || '8-12'
    const rest = block.match(/rest:\s*(\d+)/)?.[1] || '60'
    const note = block.match(/note:\s*"([^"]+)"/)?.[1] || ''
    const youtube = block.match(/youtube:\s*"([^"]+)"/)?.[1] || ''
    const priority = block.match(/priority:\s*"([^"]+)"/)?.[1] || 'med'
    const isTimer = block.includes('isTimer: true')
    const timerSeconds = block.match(/timerSeconds:\s*(\d+)/)?.[1]
    const category = block.match(/category:\s*"([^"]+)"/)?.[1]
    const difficulty = block.match(/difficulty:\s*"([^"]+)"/)?.[1]
    const equipmentMatch = block.match(/equipment:\s*\[([^\]]*)\]/)
    const equipment = equipmentMatch
      ? equipmentMatch[1].match(/'([^']+)'/g)?.map(s => s.replace(/'/g, '')) || ['ninguno']
      : ['ninguno']

    if (!id || !name) continue
    if (['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'].includes(id)) continue

    exercises.push({
      id,
      name: { es: name },
      muscles: { es: muscles },
      sets: parseInt(sets) || 3, reps, rest: parseInt(rest) || 60,
      note: { es: note },
      priority, isTimer,
      timerSeconds: timerSeconds ? parseInt(timerSeconds) : undefined,
      category, difficulty,
      equipment, source: 'local',
      youtube_search: youtubeUrl(name),
      youtube_query: youtube || `${name} exercise tutorial`,
      images: [],
    })
  }
  return exercises
}

// ── Fetch from wger API ───────────────────────────────────────────────────────
async function fetchWgerExercises() {
  const seenIds = new Set()
  const searchResults = []

  for (const term of SEARCH_TERMS) {
    process.stdout.write(`  wger: "${term}"...`)
    const data = await fetchJSON(`${WGER_BASE}/exercise/search/?term=${encodeURIComponent(term)}&language=en&format=json`)
    if (!data?.suggestions) { console.log(' (no results)'); await sleep(200); continue }

    let added = 0
    for (const s of data.suggestions) {
      const wgerId = s.data?.id
      if (!wgerId || seenIds.has(wgerId)) continue
      seenIds.add(wgerId)
      searchResults.push({
        wger_id: wgerId,
        name: s.data.name,
        category_name: s.data.category?.name || s.data.category || '',
      })
      added++
    }
    console.log(` +${added}`)
    await sleep(150)
  }

  console.log(`  Total unique from search: ${searchResults.length}`)

  const bodyweight = searchResults.filter(r => {
    const nl = r.name.toLowerCase()
    return !MACHINE_KEYWORDS.some(kw => nl.includes(kw))
  })
  console.log(`  After filtering machines: ${bodyweight.length}`)

  console.log(`  Fetching exercise details (${bodyweight.length} exercises)...`)
  const detailed = []
  let i = 0

  for (const ex of bodyweight) {
    i++
    if (i % 20 === 0) process.stdout.write(`  ${i}/${bodyweight.length}...\r`)

    const info = await fetchJSON(`${WGER_BASE}/exerciseinfo/${ex.wger_id}/?format=json`, 10000)
    if (!info) { await sleep(200); continue }

    const equipIds = (info.equipment || []).map(e => e.id)
    const heavyGymEquip = [1, 2, 3, 10]
    if (equipIds.some(id => heavyGymEquip.includes(id)) && !equipIds.includes(7) && !equipIds.includes(6)) {
      await sleep(100)
      continue
    }

    const muscles = [...new Set([
      ...(info.muscles || []).map(m => WGER_MUSCLE_MAP[m.id] || m.name_en || m.name),
      ...(info.muscles_secondary || []).map(m => WGER_MUSCLE_MAP[m.id] || m.name_en || m.name),
    ])].filter(Boolean).join(', ')

    const equipment = [...new Set(
      (info.equipment || []).map(e => WGER_EQUIP_MAP[e.id] || 'ninguno')
    )]
    if (equipment.length === 0) equipment.push('ninguno')

    const enTrans = info.translations?.find(t => t.language === 2)
    const esTrans = info.translations?.find(t => t.language === 4)

    const enDesc = (enTrans?.description || info.description || '').replace(/<[^>]+>/g, '').trim()
    const esDesc = (esTrans?.description || '').replace(/<[^>]+>/g, '').trim()
    const description = { es: esDesc || enDesc, ...(enDesc ? { en: enDesc } : {}) }

    const esName = esTrans?.name
    const enName = enTrans?.name || ex.name
    const displayNameEs = (esName && normalize(esName).includes(normalize(enName).slice(0, 4)))
      ? esName : enName
    const nameField = { es: displayNameEs || enName, ...(enName ? { en: enName } : {}) }

    const category = inferCategory(ex.name, muscles, str(description))
    const difficulty = inferDifficulty(ex.name)

    const images = (info.images || [])
      .sort((a, b) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0))
      .slice(0, 3)
      .map(img => img.image.startsWith('http') ? img.image : `https://wger.de${img.image}`)

    const videos = (info.videos || [])
      .slice(0, 1)
      .map(v => v.video?.startsWith('http') ? v.video : `https://wger.de${v.video}`)

    const musclesField = { es: muscles || 'General', ...(muscles ? { en: muscles } : { en: 'General' }) }
    // La nota repetía la descripción cortada a 300 caracteres: la explicación ya sale entera.
    const noteField = { es: '', en: '' }

    detailed.push({
      id: slugify(ex.name),
      name: nameField,
      muscles: musclesField,
      sets: 3, reps: '8-12', rest: 60,
      note: noteField,
      description,
      priority: 'med',
      isTimer: false,
      category, difficulty, equipment,
      source: 'wger',
      wger_id: ex.wger_id,
      // Pre-enrichment search-suggestion name (see #692): the wger translation
      // fetched into `nameField` above can be wrong/mismatched, so the blacklist
      // filter needs this original name too, not just the enriched one.
      source_name: ex.name,
      youtube_search: youtubeUrl(ex.name),
      youtube_query: `${ex.name} exercise tutorial`,
      images,
      videos,
    })

    await sleep(150)
  }
  console.log(`  Detailed exercises fetched: ${detailed.length}         `)

  return detailed
}

async function buildBaseListFromWger() {
  console.log('1. Extracting local exercises...')
  const workoutExercises = extractFromTS('packages/core/data/workouts.ts')
  console.log(`   workouts.ts: ${workoutExercises.length} exercises`)
  const suppExercises = extractFromTS('packages/core/data/supplementary-exercises.ts')
  console.log(`   supplementary-exercises.ts: ${suppExercises.length} exercises`)

  console.log('\n2. Fetching wger exercises...')
  const wgerExercises = await fetchWgerExercises()

  console.log('\n3. Merging and deduplicating...')
  const catalog = new Map()
  const normalizedNames = new Map()

  for (const ex of [...workoutExercises, ...suppExercises]) {
    if (catalog.has(ex.id)) continue
    if (!ex.category) ex.category = inferCategory(str(ex.name), str(ex.muscles), str(ex.note))
    if (!ex.difficulty) ex.difficulty = inferDifficulty(str(ex.name))
    catalog.set(ex.id, ex)
    normalizedNames.set(normalize(str(ex.name)), ex.id)
  }

  let wgerAdded = 0, wgerSkipped = 0
  for (const ex of wgerExercises) {
    const normName = normalize(str(ex.name))
    const normEn = ex.name?.en ? normalize(ex.name.en) : normName

    if (normalizedNames.has(normName) || normalizedNames.has(normEn)) { wgerSkipped++; continue }

    let isDupe = false
    for (const existingNorm of normalizedNames.keys()) {
      if ((normName.length > 8 && existingNorm === normName) ||
          (normEn.length > 8 && existingNorm === normEn)) {
        isDupe = true; break
      }
    }
    if (isDupe) { wgerSkipped++; continue }

    if (catalog.has(ex.id)) ex.id = `wger_${ex.wger_id}`
    catalog.set(ex.id, ex)
    normalizedNames.set(normName, ex.id)
    if (normEn !== normName) normalizedNames.set(normEn, ex.id)
    wgerAdded++
  }
  console.log(`   wger added: ${wgerAdded}, skipped: ${wgerSkipped}`)

  const BLACKLIST_NAMES = [
    'reverse bar curl', 'preacher curls', 'lateral raises', 'rear delt raises',
    'standing rope forearm', 'front plate raise', 'butterfly reverse',
    'suspended crossess', 'bus drivers', 'axe hold', 'jogging',
    'kneeling kickbacks', 'body-ups', 'backward shoulder rotation',
    'chin tuck', 't-bar row', 'leg curls', 'medicine ball',
    'curl de bíceps', 'cruce de poleas', 'curl con mancuernas',
    'elevación de pantorrillas en hack', 'front raise (cable)',
    'press diagonal', 'sentadilla con disco', 'squats on multipress',
    'extensión de tríceps', 'remo con polea', 'low-cable cross',
    'standing calf stretch', 'bicep curl', 'full sit outs',
    'blaze', 'pallof press', 'scorpion kick', 'schwimmen',
    'shoulder shrug', 'side lateral raise', 'lat pull down',
    'l hold', 'levantamiento de piernas', 'back lever',
    'hip raise, lying', 'banded shoulder', 'band pull-apart',
    'leg wheel', 'shinbox', 'foam roller',
  ]

  for (const [id, ex] of catalog) {
    if (ex.source !== 'wger') continue
    // Test both the enriched name AND the original pre-enrichment search-suggestion
    // name (#692: a wger entry's enriched name can drift from what got it flagged,
    // e.g. search suggestion "Jogging" enriching into "Muscle up").
    const nl = str(ex.name, 'en').toLowerCase() || str(ex.name).toLowerCase()
    const sourceNl = (ex.source_name || '').toLowerCase()
    if (BLACKLIST_NAMES.some(b => nl.includes(b) || sourceNl.includes(b))) { catalog.delete(id); continue }
    delete ex.source_name
  }

  return Array.from(catalog.values())
}

// ── Load seeds and id map ─────────────────────────────────────────────────────
function loadSeeds() {
  const idMap = JSON.parse(readFileSync(ID_MAP_PATH, 'utf8'))
  const allSeeds = [] // { slug, entry, category, file }

  for (const seedFile of SEED_FILES) {
    const seedPath = join(SEEDS_DIR, `${seedFile}.json`)
    const seedData = JSON.parse(readFileSync(seedPath, 'utf8'))
    const category = SEED_CAT_MAP[seedFile]

    for (const sub of seedData.subcategories ?? []) {
      for (const ex of sub.exercises ?? []) {
        allSeeds.push({ slug: ex.slug, entry: ex, category, file: seedFile })
      }
    }
  }

  return { idMap, allSeeds }
}

// ── OFFLINE MERGE: read the FROZEN base snapshot (not the merged output) ──────
function loadBaseListFromCatalog() {
  const catalogRaw = JSON.parse(readFileSync(BASE_PATH, 'utf8'))
  const baseList = []
  for (const [, catVal] of Object.entries(catalogRaw.categories ?? {})) {
    for (const ex of catVal.exercises ?? []) {
      baseList.push({ ...ex })
    }
  }
  return baseList
}

// ── Merge seeds into baseList ─────────────────────────────────────────────────
function mergeSeeds(baseList, idMap, allSeeds) {
  // Build lookup: id -> baseList entry (for enrichment)
  const byId = new Map()
  for (const ex of baseList) byId.set(ex.id, ex)

  // Invert map: canonicalId -> first slug (first claim wins)
  const enrichTargets = new Map() // canonicalId -> seed entry
  const newEntries = [] // seeds that need new entries

  // Track which existing ids are targeted
  const existingIds = new Set(baseList.map(e => e.id))

  for (const { slug, entry, category } of allSeeds) {
    const canonicalId = idMap[slug]
    if (!canonicalId) {
      console.warn(`  WARN: slug "${slug}" not found in id map — skipping`)
      continue
    }

    if (existingIds.has(canonicalId)) {
      // Enrichment target — first slug wins
      if (!enrichTargets.has(canonicalId)) {
        enrichTargets.set(canonicalId, { slug, entry, category })
      }
      // else: multi-claim, later slug treated as new
      // But wait — if later slug has a NEW id (from idMap), it would be different
      // So we don't need extra handling here — the slug->id mapping already
      // assigned a different id for multi-claim extras
    } else {
      // New entry
      if (!enrichTargets.has(canonicalId)) {
        newEntries.push({ canonicalId, slug, entry, category })
        enrichTargets.set(canonicalId, { slug, entry, category, isNew: true })
      }
    }
  }

  // ENRICH pass
  let enrichedCount = 0
  for (const ex of baseList) {
    const target = enrichTargets.get(ex.id)
    if (!target || target.isNew) continue

    const { entry } = target
    // Overlay: seed wins for description, difficulty, equipment, muscles
    // KEEP: id, category, sets, reps, rest, note, priority, isTimer, timerSeconds,
    //       source, images, videos, youtube_search, youtube_query
    if (entry.description) {
      ex.description = entry.description
    }
    if (entry.difficulty_level) {
      ex.difficulty = mapDifficulty(entry.difficulty_level)
    }
    if (entry.equipment !== undefined) {
      ex.equipment = mapEquipment(entry.equipment)
    }
    if (entry.muscles) {
      ex.muscles = entry.muscles
    }
    // [015] Carry structured media into the bundled catalog as origin-relative paths
    if (entry.media && typeof entry.media === 'object') {
      const m = entry.media
      const built = {}
      if (m.sequence) built.sequence = `/exercise-media/${target.slug}/${m.sequence}`
      if (m.muscles)  built.muscles  = `/exercise-media/${target.slug}/${m.muscles}`
      if (m.thumbnail) built.thumbnail = `/exercise-media/${target.slug}/${m.thumbnail}`
      if (m.video)    built.video    = `/exercise-media/${target.slug}/${m.video}`
      if (Object.keys(built).length > 0) ex.media = built
    }
    // Add provenance
    ex.seed_slug = target.slug

    // Overlay tempo if seed provides it (plan-013: structured tempo plumbing)
    if (entry.tempo) ex.tempo = entry.tempo

    // Ensure name.en is populated (may be missing on old entries)
    if (!ex.name.en && ex.name.es) {
      ex.name = { es: ex.name.es, en: entry.name?.en || ex.name.es }
    }
    if (!ex.name.es && ex.name.en) {
      ex.name = { es: entry.name?.es || ex.name.en, en: ex.name.en }
    }

    enrichedCount++
  }

  // NEW ENTRY pass
  let newCount = 0
  for (const { canonicalId, slug, entry, category } of newEntries) {
    const nameEs = entry.name?.es || entry.name?.en || slug
    const nameEn = entry.name?.en || entry.name?.es || slug
    const seedTimerSeconds = Number(entry.default_timer_seconds) || 0

    const newEx = {
      id: canonicalId,
      name: { es: nameEs || nameEn, en: nameEn || nameEs },
      muscles: entry.muscles || { es: 'General', en: 'General' },
      sets: entry.default_sets ?? 3,
      reps: entry.default_reps ?? (seedTimerSeconds ? `${seedTimerSeconds}s` : '8-12'),
      rest: entry.default_rest_seconds ?? 60,
      note: { es: '', en: '' },
      description: entry.description || { es: '', en: '' },
      priority: 'med',
      // Isometric holds declare is_timer / default_timer_seconds in the seed;
      // before #714 every new seed entry was stamped isTimer:false.
      isTimer: !!entry.is_timer || seedTimerSeconds > 0,
      ...(seedTimerSeconds > 0 ? { timerSeconds: seedTimerSeconds } : {}),
      category,
      difficulty: mapDifficulty(entry.difficulty_level),
      equipment: mapEquipment(entry.equipment),
      source: 'seed',
      youtube_search: youtubeUrl(nameEn || nameEs),
      youtube_query: `${nameEn || nameEs} exercise tutorial`,
      images: [],
      seed_slug: slug,
      // plan-013: structured tempo plumbing — included when seed provides it
      ...(entry.tempo ? { tempo: entry.tempo } : {}),
      // [015] Carry structured media into the bundled catalog as origin-relative paths
      ...((() => {
        if (!entry.media || typeof entry.media !== 'object') return {}
        const m = entry.media
        const built = {}
        if (m.sequence)  built.sequence  = `/exercise-media/${slug}/${m.sequence}`
        if (m.muscles)   built.muscles   = `/exercise-media/${slug}/${m.muscles}`
        if (m.thumbnail) built.thumbnail = `/exercise-media/${slug}/${m.thumbnail}`
        if (m.video)     built.video     = `/exercise-media/${slug}/${m.video}`
        return Object.keys(built).length > 0 ? { media: built } : {}
      })()),
    }

    // Ensure both name fields are non-empty
    if (!newEx.name.es) newEx.name.es = newEx.name.en
    if (!newEx.name.en) newEx.name.en = newEx.name.es

    baseList.push(newEx)
    newCount++
  }

  // variant_of pass: stamp _N collision pairs conservatively.
  // Only links x_2 → x when x also exists in the final list.
  // No guessing for anything else.
  const finalIdSet = new Set(baseList.map(e => e.id))
  for (const ex of baseList) {
    const m = ex.id.match(/^(.+)_(\d+)$/)
    if (m && finalIdSet.has(m[1])) {
      ex.variant_of = m[1]
    }
  }

  return { enrichedCount, newCount }
}

// ── ExerciseDB layer ──────────────────────────────────────────────────────────
// Merges seeds/exercisedb/exercises.json (ExerciseDB v1 data, es/en trimmed).
// Matched entries (curated _matches.json + exact normalized-name equality)
// are ENRICHED in place; the rest are added as new `source: 'exercisedb'`
// entries. Skipped entirely when the seed file is absent.

// Dataset equipment string → canonical equipment id
const EXDB_EQUIP_MAP = {
  'body weight': 'ninguno',
  'band': 'banda_elastica',
  'resistance band': 'banda_elastica',
  'stability ball': 'fitball',
  'bosu ball': 'bosu',
  'kettlebell': 'kettlebell',
  'weighted': 'lastre',
  'medicine ball': 'balon_medicinal',
  'dumbbell': 'mancuernas',
  'barbell': 'barra',
  'ez barbell': 'barra',
  'olympic barbell': 'barra',
  'trap bar': 'barra',
  'cable': 'polea',
  'rope': 'cuerda',
  'wheel roller': 'rueda_abdominal',
  'roller': 'rodillo',
  'leverage machine': 'maquina',
  'sled machine': 'maquina',
  'smith machine': 'maquina',
  'assisted': 'maquina',
  'upper body ergometer': 'maquina',
  'skierg machine': 'maquina',
  'stationary bike': 'maquina',
  'elliptical machine': 'maquina',
  'stepmill machine': 'maquina',
  'hammer': 'otro',
  'tire': 'otro',
}

// Dataset target muscle → catalog category (movilidad handled by name override)
const EXDB_TARGET_CATEGORY = {
  'abs': 'core',
  'pectorals': 'push',
  'triceps': 'push',
  'delts': 'push',
  'serratus anterior': 'push',
  'biceps': 'pull',
  'lats': 'pull',
  'upper back': 'pull',
  'traps': 'pull',
  'forearms': 'pull',
  'levator scapulae': 'pull',
  'quads': 'legs',
  'hamstrings': 'legs',
  'calves': 'legs',
  'glutes': 'legs',
  'adductors': 'legs',
  'abductors': 'legs',
  'spine': 'lumbar',
  'cardiovascular system': 'full',
}

const EXDB_MOBILITY_RE = /\b(stretch|stretching|mobility|yoga|pose|dislocate|foam roll)\b/i

// Muscle display names (en term → es). Covers every target + secondary_muscles
// value in the dataset; unknown terms fall back to the capitalized en term.
const EXDB_MUSCLE_ES = {
  'abs': 'Abdominales', 'abdominals': 'Abdominales', 'lower abs': 'Abdominales inferiores',
  'obliques': 'Oblicuos', 'core': 'Core',
  'pectorals': 'Pecho', 'chest': 'Pecho', 'upper chest': 'Pecho superior',
  'triceps': 'Tríceps', 'biceps': 'Bíceps', 'brachialis': 'Braquial',
  'delts': 'Deltoides', 'deltoids': 'Deltoides', 'rear deltoids': 'Deltoides posterior',
  'shoulders': 'Hombros', 'rotator cuff': 'Manguito rotador',
  'serratus anterior': 'Serrato anterior', 'levator scapulae': 'Elevador de la escápula',
  'lats': 'Dorsales', 'latissimus dorsi': 'Dorsal ancho', 'upper back': 'Espalda alta',
  'back': 'Espalda', 'rhomboids': 'Romboides', 'traps': 'Trapecios', 'trapezius': 'Trapecio',
  'spine': 'Columna', 'lower back': 'Zona lumbar',
  'quads': 'Cuádriceps', 'quadriceps': 'Cuádriceps', 'hamstrings': 'Isquios',
  'glutes': 'Glúteos', 'calves': 'Pantorrillas', 'soleus': 'Sóleo',
  'adductors': 'Aductores', 'abductors': 'Abductores',
  'hip flexors': 'Flexores de cadera', 'inner thighs': 'Cara interna del muslo',
  'groin': 'Ingle', 'shins': 'Espinillas', 'ankles': 'Tobillos',
  'ankle stabilizers': 'Estabilizadores de tobillo', 'feet': 'Pies',
  'forearms': 'Antebrazos', 'wrists': 'Muñecas', 'hands': 'Manos',
  'wrist extensors': 'Extensores de muñeca', 'wrist flexors': 'Flexores de muñeca',
  'grip muscles': 'Agarre',
  'sternocleidomastoid': 'Esternocleidomastoideo',
  'cardiovascular system': 'Sistema cardiovascular',
}

function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s
}

// Unlike legacy normalize() (strips punctuation), this folds punctuation into
// spaces so "push-up" and "push up" produce the same key.
function exdbNormalize(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function exdbMuscles(dbEx) {
  const terms = [...new Set([dbEx.target, ...(dbEx.secondary_muscles || [])].filter(Boolean))]
  const en = terms.map(capitalize).join(', ')
  const es = terms.map(t => EXDB_MUSCLE_ES[t.toLowerCase()] || capitalize(t)).join(', ')
  return { es: es || 'General', en: en || 'General' }
}

function exdbCategory(dbEx) {
  if (EXDB_MOBILITY_RE.test(dbEx.name.en) || dbEx.body_part === 'neck') return 'movilidad'
  return EXDB_TARGET_CATEGORY[dbEx.target] || 'full'
}

function mergeExercisedb(baseList) {
  let exdbData, matchesData
  try {
    exdbData = JSON.parse(readFileSync(EXDB_PATH, 'utf8'))
    matchesData = JSON.parse(readFileSync(EXDB_MATCHES_PATH, 'utf8'))
  } catch {
    console.log('  seeds/exercisedb/ not found — skipping ExerciseDB layer')
    return { exdbEnriched: 0, exdbNew: 0 }
  }

  const curated = matchesData.matches || {}
  const byId = new Map(baseList.map(ex => [ex.id, ex]))

  // Normalized-name index of the current list. Keys claimed by 2+ distinct
  // ids are ambiguous and excluded from auto-matching.
  const nameIndex = new Map()
  const ambiguous = new Set()
  for (const ex of baseList) {
    const keys = new Set()
    for (const lang of ['en', 'es']) {
      const n = ex.name?.[lang]
      if (n) keys.add(exdbNormalize(n))
    }
    for (const key of keys) {
      if (nameIndex.has(key) && nameIndex.get(key) !== ex.id) ambiguous.add(key)
      else nameIndex.set(key, ex.id)
    }
  }

  for (const [exdbId, targetId] of Object.entries(curated)) {
    if (!byId.has(targetId)) {
      throw new Error(`_matches.json maps ${exdbId} → "${targetId}" but that id is not in the catalog`)
    }
  }

  const usedIds = new Set(baseList.map(ex => ex.id))
  // Upstream dataset contains a handful of literally duplicated rows (same
  // name + equipment under two ids). First row wins; later ones are skipped.
  const addedKeys = new Set()
  let exdbEnriched = 0
  let exdbNew = 0
  let exdbSkippedDup = 0

  for (const dbEx of exdbData.exercises) {
    const paragraph = {
      es: (dbEx.steps?.es || []).join(' '),
      en: (dbEx.steps?.en || []).join(' '),
    }

    // Resolve match: curated map first, then unambiguous exact name equality
    let targetId = curated[dbEx.id]
    if (!targetId) {
      const key = exdbNormalize(dbEx.name.en)
      if (!ambiguous.has(key)) targetId = nameIndex.get(key)
    }

    if (targetId && byId.has(targetId)) {
      const ex = byId.get(targetId)
      ex.exercisedb_id = dbEx.id
      if (dbEx.media_id) ex.exercisedb_media_id = dbEx.media_id
      if (dbEx.target) ex.target_muscle = dbEx.target
      if (dbEx.secondary_muscles?.length) ex.secondary_muscles = dbEx.secondary_muscles
      if (dbEx.body_part) ex.body_part = dbEx.body_part
      // Fill missing description languages only — never overwrite curated text
      if (paragraph.es || paragraph.en) {
        const desc = typeof ex.description === 'object' && ex.description ? ex.description : {}
        ex.description = {
          es: desc.es || paragraph.es || paragraph.en,
          en: desc.en || paragraph.en || paragraph.es,
        }
      }
      exdbEnriched++
      continue
    }

    // New entry
    const equipId = EXDB_EQUIP_MAP[dbEx.equipment]
    if (equipId === undefined) {
      console.warn(`  WARN: unknown ExerciseDB equipment "${dbEx.equipment}" — using "otro"`)
    }

    const dupKey = `${exdbNormalize(dbEx.name.en)}|${equipId ?? 'otro'}`
    if (addedKeys.has(dupKey)) {
      console.warn(`  WARN: upstream duplicate row ${dbEx.id} ("${dbEx.name.en}") — skipping`)
      exdbSkippedDup++
      continue
    }

    let id = slugify(dbEx.name.en)
    if (usedIds.has(id)) id = `${id}_exdb`
    if (usedIds.has(id)) {
      console.warn(`  WARN: id collision for ExerciseDB ${dbEx.id} ("${dbEx.name.en}") — skipping`)
      continue
    }

    const category = exdbCategory(dbEx)
    const isCardio = dbEx.target === 'cardiovascular system'
    const isTimer = category === 'movilidad' || isCardio
    const timerSeconds = isTimer ? (isCardio ? 60 : 30) : undefined

    const newEx = {
      id,
      name: {
        es: dbEx.name.es || capitalize(dbEx.name.en),
        en: capitalize(dbEx.name.en) || dbEx.name.es,
      },
      muscles: exdbMuscles(dbEx),
      sets: 3,
      reps: isTimer ? `${timerSeconds}s` : '8-12',
      rest: 60,
      note: { es: '', en: '' },
      description: {
        es: paragraph.es || paragraph.en,
        en: paragraph.en || paragraph.es,
      },
      priority: 'med',
      isTimer,
      ...(timerSeconds ? { timerSeconds } : {}),
      category,
      difficulty: inferDifficulty(dbEx.name.en),
      equipment: [equipId ?? 'otro'],
      source: 'exercisedb',
      exercisedb_id: dbEx.id,
      ...(dbEx.media_id ? { exercisedb_media_id: dbEx.media_id } : {}),
      ...(dbEx.target ? { target_muscle: dbEx.target } : {}),
      ...(dbEx.secondary_muscles?.length ? { secondary_muscles: dbEx.secondary_muscles } : {}),
      ...(dbEx.body_part ? { body_part: dbEx.body_part } : {}),
      youtube_search: youtubeUrl(dbEx.name.en),
      youtube_query: `${dbEx.name.en} exercise tutorial`,
      images: [],
    }

    baseList.push(newEx)
    usedIds.add(id)
    addedKeys.add(dupKey)
    exdbNew++
  }

  if (exdbSkippedDup > 0) console.log(`  Skipped upstream duplicate rows: ${exdbSkippedDup}`)
  const exdbOverridden = applyExercisedbOverrides(baseList)
  return { exdbEnriched, exdbNew, exdbOverridden }
}

/**
 * Curated corrections for `source: 'exercisedb'` entries (#714).
 *
 * Those rows are rebuilt from seeds/exercisedb/exercises.json on every run and
 * never persisted in base.json, so editing the output would be lost on the
 * next build. The upstream dataset labels every row done without a machine
 * as "body weight" — including cable rows and dumbbell rows — and the
 * program validator trusts that label. `_overrides.json` is keyed by the
 * FINAL catalog id and may set: equipment (canonical ids), difficulty,
 * description / note ({es,en}), isTimer, timerSeconds, reps. Throws if an id
 * is unknown or is not an ExerciseDB entry, so a typo cannot silently do nothing.
 */
function applyExercisedbOverrides(baseList) {
  let data
  try {
    data = JSON.parse(readFileSync(EXDB_OVERRIDES_PATH, 'utf8'))
  } catch {
    return 0
  }
  const overrides = data.overrides || {}
  const byId = new Map(baseList.map(e => [e.id, e]))
  const ALLOWED = new Set(['equipment', 'difficulty', 'description', 'note', 'isTimer', 'timerSeconds', 'reps'])
  let n = 0
  for (const [id, patch] of Object.entries(overrides)) {
    const ex = byId.get(id)
    if (!ex) throw new Error(`_overrides.json: "${id}" is not in the catalog`)
    if (ex.source !== 'exercisedb') {
      throw new Error(`_overrides.json: "${id}" is source "${ex.source}" — fix it in base.json / its seed instead`)
    }
    for (const [k, v] of Object.entries(patch)) {
      if (k.startsWith('_')) continue
      if (!ALLOWED.has(k)) throw new Error(`_overrides.json: "${id}" has unsupported field "${k}"`)
      if (k === 'equipment') {
        for (const eq of v) {
          if (!CANONICAL_EQUIPMENT.has(eq) && !Object.values(EXDB_EQUIP_MAP).includes(eq)) {
            throw new Error(`_overrides.json: "${id}" uses unknown equipment "${eq}"`)
          }
        }
        ex.equipment = [...v]
      } else if (k === 'difficulty') {
        ex.difficulty = mapDifficulty(v)
      } else {
        ex[k] = v
      }
    }
    n++
  }
  if (n > 0) console.log(`  ExerciseDB curated overrides applied: ${n}`)
  return n
}

// ── Muscle-group taxonomy ─────────────────────────────────────────────────────
// Canonical muscle groups baked into every entry as `muscle_groups` so apps
// can filter on clean enum ids instead of free-text substring matching.
// Labels live in i18n (muscleGroup.<id>). Derived from target_muscle +
// secondary_muscles (ExerciseDB enums) plus tokens of the free-text `muscles`
// field (both languages). Non-muscle qualities (balance, movilidad, etc.) are
// intentionally unmapped.

const MUSCLE_GROUP_ORDER = [
  'pecho', 'hombros', 'triceps', 'biceps', 'antebrazos', 'espalda', 'core',
  'lumbar', 'gluteos', 'cuadriceps', 'isquios', 'pantorrillas', 'cadera',
  'cuello', 'cardio',
]

// token (lowercase, accent-stripped) → group id
const MUSCLE_TOKEN_MAP = {
  // pecho
  'pecho': 'pecho', 'chest': 'pecho', 'pectorals': 'pecho', 'pectoral': 'pecho',
  'pecho superior': 'pecho', 'upper chest': 'pecho',
  'serrato anterior': 'pecho', 'serratus anterior': 'pecho', 'serrato': 'pecho',
  // hombros
  'hombros': 'hombros', 'shoulders': 'hombros', 'hombro': 'hombros',
  'deltoides': 'hombros', 'delts': 'hombros', 'deltoids': 'hombros',
  'deltoides posterior': 'hombros', 'rear deltoids': 'hombros', 'rear delts': 'hombros',
  'manguito rotador': 'hombros', 'rotator cuff': 'hombros',
  'elevador de la escapula': 'hombros', 'levator scapulae': 'hombros',
  // triceps
  'triceps': 'triceps',
  // biceps
  'biceps': 'biceps', 'braquial': 'biceps', 'brachialis': 'biceps',
  // antebrazos
  'antebrazos': 'antebrazos', 'forearms': 'antebrazos', 'antebrazo': 'antebrazos',
  'agarre': 'antebrazos', 'grip': 'antebrazos', 'grip muscles': 'antebrazos',
  'munecas': 'antebrazos', 'wrists': 'antebrazos',
  'flexores de muneca': 'antebrazos', 'wrist flexors': 'antebrazos',
  'extensores de muneca': 'antebrazos', 'wrist extensors': 'antebrazos',
  'manos': 'antebrazos', 'hands': 'antebrazos',
  // espalda (alta/dorsal/trapecios)
  'espalda': 'espalda', 'back': 'espalda',
  'espalda alta': 'espalda', 'upper back': 'espalda',
  'dorsales': 'espalda', 'dorsal': 'espalda', 'lats': 'espalda',
  'dorsal ancho': 'espalda', 'latissimus dorsi': 'espalda',
  'dorsal unilateral': 'espalda', 'unilateral lats': 'espalda',
  'romboides': 'espalda', 'rhomboids': 'espalda',
  'trapecio': 'espalda', 'trapecios': 'espalda', 'traps': 'espalda', 'trapezius': 'espalda',
  // core
  'core': 'core', 'abdominales': 'core', 'abs': 'core', 'abdominals': 'core',
  'oblicuos': 'core', 'obliques': 'core',
  'core total': 'core', 'total core': 'core', 'core profundo': 'core', 'deep core': 'core',
  'core inferior': 'core', 'lower core': 'core', 'lower abs': 'core',
  'abdominales inferiores': 'core',
  'recto abdominal': 'core', 'rectus abdominis': 'core',
  'transverso abdominal': 'core', 'tva': 'core',
  'core rotacional': 'core', 'rotational core': 'core', 'anti-rotation core': 'core',
  'core anti-rotacion': 'core', 'core superior e inferior': 'core',
  'core superior': 'core', 'upper and lower core': 'core', 'upper core': 'core',
  // lumbar
  'zona lumbar': 'lumbar', 'lower back': 'lumbar', 'espalda baja': 'lumbar',
  'lumbar': 'lumbar', 'columna': 'lumbar', 'spine': 'lumbar',
  'erectores': 'lumbar', 'erectors': 'lumbar', 'erector spinae': 'lumbar',
  // gluteos
  'gluteos': 'gluteos', 'glutes': 'gluteos', 'gluteo': 'gluteos',
  'gluteo medio': 'gluteos', 'glute medius': 'gluteos',
  'piriforme': 'gluteos', 'piriformis': 'gluteos',
  // cuadriceps
  'cuadriceps': 'cuadriceps', 'quadriceps': 'cuadriceps', 'quads': 'cuadriceps',
  // isquios
  'isquios': 'isquios', 'hamstrings': 'isquios', 'isquiotibiales': 'isquios',
  // pantorrillas (+ tobillos/pies)
  'pantorrillas': 'pantorrillas', 'calves': 'pantorrillas',
  'soleo': 'pantorrillas', 'soleus': 'pantorrillas',
  'tobillos': 'pantorrillas', 'ankles': 'pantorrillas',
  'estabilizadores de tobillo': 'pantorrillas', 'ankle stabilizers': 'pantorrillas',
  'pies': 'pantorrillas', 'feet': 'pantorrillas',
  'espinillas': 'pantorrillas', 'shins': 'pantorrillas',
  'tibial anterior': 'pantorrillas', 'tibialis anterior': 'pantorrillas',
  // cadera
  'flexores de cadera': 'cadera', 'hip flexors': 'cadera',
  'caderas': 'cadera', 'hips': 'cadera', 'psoas': 'cadera',
  'aductores': 'cadera', 'adductors': 'cadera',
  'abductores': 'cadera', 'abductors': 'cadera',
  'ingle': 'cadera', 'groin': 'cadera',
  'cara interna del muslo': 'cadera', 'inner thighs': 'cadera',
  // cuello
  'cuello': 'cuello', 'neck': 'cuello',
  'esternocleidomastoideo': 'cuello', 'sternocleidomastoid': 'cuello',
  // cardio
  'sistema cardiovascular': 'cardio', 'cardiovascular system': 'cardio', 'cardio': 'cardio',
}

function stripAccents(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

// 'cadena posterior' spans several groups — handled apart from the 1:1 map.
const MUSCLE_TOKEN_MULTI = {
  'cadena posterior': ['isquios', 'gluteos', 'lumbar'],
  'posterior chain': ['isquios', 'gluteos', 'lumbar'],
}

function muscleTokenToGroups(raw) {
  // Drop parenthetical qualifiers: "isquiotibiales (excéntrico)" → "isquiotibiales"
  const tok = stripAccents(String(raw).toLowerCase().replace(/\([^)]*\)/g, '').trim())
  if (MUSCLE_TOKEN_MULTI[tok]) return MUSCLE_TOKEN_MULTI[tok]
  const g = MUSCLE_TOKEN_MAP[tok]
  return g ? [g] : null
}

/** Stamp `muscle_groups` on every entry (union of enum fields + free text). */
function stampMuscleGroups(baseList) {
  let covered = 0
  const unmapped = new Map()
  for (const ex of baseList) {
    const groups = new Set()
    const terms = [
      ex.target_muscle,
      ...(ex.secondary_muscles ?? []),
      ...str(ex.muscles, 'es').split(','),
      ...(ex.muscles?.en ? ex.muscles.en.split(',') : []),
    ]
    for (const term of terms) {
      if (!term || !String(term).trim()) continue
      const gs = muscleTokenToGroups(term)
      if (gs) gs.forEach(g => groups.add(g))
      else {
        const key = stripAccents(String(term).toLowerCase().trim())
        unmapped.set(key, (unmapped.get(key) ?? 0) + 1)
      }
    }
    ex.muscle_groups = MUSCLE_GROUP_ORDER.filter(g => groups.has(g))
    if (ex.muscle_groups.length > 0) covered++
  }
  return { covered, unmapped }
}

// ── Variation families ────────────────────────────────────────────────────────
// Deterministic `family` id per entry, from name patterns (en+es, accents
// stripped). First match wins — specific families (front_lever) before broad
// ones (push_up). Apps use it to list "variantes" of an exercise; entries
// without a family simply show none. Labels are not needed: the family is an
// internal grouping key, never rendered directly.

const FAMILY_PATTERNS = [
  ['front_lever', /front lever/],
  ['back_lever', /back lever/],
  ['planche', /planche/],
  ['l_sit', /\bl[- ]?sit/],
  // `\bpino\b`: sin límite de palabra «su-pino» (chin-up en agarre supino) caía
  // aquí en vez de en pull_up (#714).
  ['handstand', /handstand|\bpino\b/],
  ['muscle_up', /muscle[- ]?up/],
  ['push_up', /push[- ]?up|pushup|flexion/],
  ['pull_up', /pull[- ]?up|pullup|chin[- ]?up|chinup|dominada/],
  ['dip', /\bdips?\b/],
  ['row', /\brows?\b|remo/],
  ['leg_press', /leg press/],
  ['bench_press', /bench press/],
  ['shoulder_press', /(overhead|shoulder|military|arnold) press/],
  ['leg_curl', /leg curl|nordic/],
  ['wrist_curl', /wrist curl/],
  ['biceps_curl', /\bcurls?\b/],
  ['squat', /squat|sentadilla/],
  ['lunge', /lunge|zancada/],
  ['deadlift', /deadlift|peso muerto|romanian|\brdl\b/],
  ['lateral_raise', /lateral raise|side raise|elevaciones laterales/],
  ['chest_fly', /\bfly\b|\bflye|crossover/],
  ['pulldown', /pull[- ]?down|jalon/],
  ['pullover', /pullover/],
  ['shrug', /shrug|encogimiento/],
  ['calf_raise', /calf raise/],
  ['plank', /plank|plancha lateral/],
  ['crunch', /crunch/],
  ['sit_up', /sit[- ]?up/],
  ['leg_raise', /leg raise|knee raise/],
  ['glute_bridge', /hip thrust|bridge|puente/],
  ['triceps_extension', /triceps extension|skull ?crusher|pushdown|kickback|extension de triceps/],
  ['step_up', /step[- ]?up/],
  ['burpee', /burpee/],
  ['mountain_climber', /mountain climber|escalador/],
]

/** Stamp `family` on entries whose name matches a variation family. */
function stampFamilies(baseList) {
  let withFamily = 0
  for (const ex of baseList) {
    const name = stripAccents(`${ex.name?.en ?? ''} | ${ex.name?.es ?? ''}`.toLowerCase())
    const hit = FAMILY_PATTERNS.find(([, re]) => re.test(name))
    if (hit) {
      ex.family = hit[0]
      withFamily++
    } else {
      delete ex.family
    }
  }
  return { withFamily }
}

// ── Copias ocultas ────────────────────────────────────────────────────────────
/** Marca con `duplicate_of` las copias de seeds/exercise-duplicates.json. */
function stampDuplicates(baseList) {
  const { duplicates } = JSON.parse(readFileSync(DUPLICATES_PATH, 'utf8'))
  const byId = new Map(baseList.map(e => [e.id, e]))
  for (const ex of baseList) delete ex.duplicate_of
  for (const [copy, keep] of Object.entries(duplicates)) {
    if (!byId.has(copy)) throw new Error(`exercise-duplicates.json: "${copy}" is not in the catalog`)
    if (!byId.has(keep)) throw new Error(`exercise-duplicates.json: "${keep}" is not in the catalog`)
    if (duplicates[keep]) throw new Error(`exercise-duplicates.json: "${copy}" points to "${keep}", which is hidden too`)
    byId.get(copy).duplicate_of = keep
  }
  return Object.keys(duplicates).length
}

// ── HARD INVARIANT check ──────────────────────────────────────────────────────
function assertInvariant(originalIds, finalList) {
  const finalIds = new Set(finalList.map(e => e.id))

  // Check for duplicates
  const seen = new Map()
  for (const ex of finalList) {
    if (seen.has(ex.id)) {
      throw new Error(`INVARIANT VIOLATED: Duplicate id "${ex.id}" in final catalog!`)
    }
    seen.set(ex.id, true)
  }

  // Check old ⊆ new
  const missing = []
  for (const id of originalIds) {
    if (!finalIds.has(id)) missing.push(id)
  }
  if (missing.length > 0) {
    throw new Error(
      `INVARIANT VIOLATED: These original ids are MISSING from final catalog:\n  ${missing.join('\n  ')}\n` +
      'DO NOT WRITE — fix the merge logic.'
    )
  }
}

// ── Rebuild catalog structure ─────────────────────────────────────────────────
function rebuildCatalog(finalList) {
  const byCategory = {}
  for (const ex of finalList) {
    const cat = ex.category || 'full'
    if (!byCategory[cat]) byCategory[cat] = []
    byCategory[cat].push(ex)
  }

  // Sort each category by name.es
  for (const cat of Object.keys(byCategory)) {
    byCategory[cat].sort((a, b) => {
      const aName = a.name?.es || ''
      const bName = b.name?.es || ''
      return aName.localeCompare(bName, 'es')
    })
  }

  const totalCount = finalList.length
  const withImages = finalList.filter(e => e.images?.length > 0).length
  // [014] Split video stat: curated = real hosted files; youtube_query = search fallback only
  const withCuratedVideo = finalList.filter(e => e.videos?.length > 0 || e.media?.video).length
  const withYoutubeQuery = finalList.filter(e => !!(e.youtube_query || e.youtube_search)).length
  // [015] Structured media counters
  const withSequence = finalList.filter(e => !!e.media?.sequence).length
  const withMuscleMap = finalList.filter(e => !!e.media?.muscles).length

  return {
    generated_at: new Date().toISOString(),
    total_count: totalCount,
    local_count: finalList.filter(e => e.source === 'local').length,
    wger_count: finalList.filter(e => e.source === 'wger').length,
    exercisedb_count: finalList.filter(e => e.source === 'exercisedb').length,
    with_muscle_groups: finalList.filter(e => e.muscle_groups?.length > 0).length,
    with_family: finalList.filter(e => !!e.family).length,
    with_images: withImages,
    with_curated_video: withCuratedVideo,
    with_youtube_query: withYoutubeQuery,
    with_sequence: withSequence,
    with_muscle_map: withMuscleMap,
    categories: Object.keys(byCategory).sort().reduce((obj, key) => {
      obj[key] = { count: byCategory[key].length, exercises: byCategory[key] }
      return obj
    }, {}),
  }
}

// ── wger es overrides ─────────────────────────────────────────────────────────
// Applied to the base list in BOTH modes (after --refresh-wger rebuilds the
// snapshot too), so curated translations survive future wger refreshes.
function applyWgerEsOverrides(baseList) {
  let overrides
  try {
    overrides = JSON.parse(readFileSync(WGER_ES_OVERRIDES_PATH, 'utf8'))
  } catch {
    console.log('  seeds/wger-es-overrides.json not found — skipping es overrides')
    return 0
  }
  const byId = new Map(baseList.map(e => [e.id, e]))
  let applied = 0
  for (const [id, esDesc] of Object.entries(overrides)) {
    if (id.startsWith('_')) continue
    const entry = byId.get(id)
    if (!entry) {
      console.warn(`  WARN: es override for unknown id "${id}" — skipping`)
      continue
    }
    entry.description = { ...(entry.description || {}), es: esDesc }
    applied++
  }
  return applied
}

// Surface future leaks: wger entries whose es description is still the
// untranslated English text (upstream had no es translation). Runs on the
// FINAL merged list — seeds/exercisedb enrichments may fix an entry later.
function warnRemainingEnglishEsDescriptions(finalList) {
  const leaks = finalList.filter(e =>
    e.source === 'wger' &&
    e.description?.es && e.description?.en &&
    e.description.es.trim() === e.description.en.trim() &&
    e.description.en.trim().length > 40
  )
  for (const e of leaks) {
    console.warn(`  WARN: wger entry "${e.id}" still has English text in description.es — add it to seeds/wger-es-overrides.json`)
  }
  return leaks.length
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2)
  const refreshWger = args.includes('--refresh-wger')

  console.log(`Building exercise catalog... [mode: ${refreshWger ? 'ONLINE (wger)' : 'OFFLINE (merge seeds)'}]\n`)

  let baseList

  if (refreshWger) {
    console.log('=== ONLINE MODE: fetching from wger ===\n')
    baseList = await buildBaseListFromWger()
    // Freeze the refreshed base so future OFFLINE runs are reproducible.
    const baseSnapshot = rebuildCatalog(baseList)
    writeFileSync(BASE_PATH, JSON.stringify(baseSnapshot, null, 2))
    console.log(`Refreshed frozen base snapshot: ${BASE_PATH} (${baseList.length} exercises)\n`)
  } else {
    console.log('=== OFFLINE MODE: reading frozen base snapshot ===\n')
    baseList = loadBaseListFromCatalog()
    console.log(`Base list loaded: ${baseList.length} exercises from frozen base\n`)
  }

  // Curated es translations for wger entries without upstream es
  console.log('Applying wger es description overrides...')
  const esOverridesApplied = applyWgerEsOverrides(baseList)
  console.log(`  Applied: ${esOverridesApplied}\n`)

  // Capture original id set for invariant check
  const originalIds = new Set(baseList.map(e => e.id))
  console.log(`Original id set: ${originalIds.size} exercises`)

  // Load seeds and id map
  console.log('Loading seeds and id map...')
  const { idMap, allSeeds } = loadSeeds()
  console.log(`Seeds loaded: ${allSeeds.length} exercises`)
  console.log(`ID map: ${Object.keys(idMap).length} entries\n`)

  // Merge
  console.log('Merging seeds into catalog...')
  const { enrichedCount, newCount } = mergeSeeds(baseList, idMap, allSeeds)
  console.log(`  Enriched: ${enrichedCount} existing entries`)
  console.log(`  New entries added: ${newCount}`)

  // ExerciseDB layer (after seeds so seed enrichments are already in place)
  console.log('\nMerging ExerciseDB layer...')
  const { exdbEnriched, exdbNew } = mergeExercisedb(baseList)
  console.log(`  Enriched with ExerciseDB data: ${exdbEnriched}`)
  console.log(`  New ExerciseDB entries: ${exdbNew}`)

  // Muscle-group taxonomy (last: needs merged muscles/target fields)
  console.log('\nStamping muscle groups...')
  const { covered, unmapped } = stampMuscleGroups(baseList)
  console.log(`  Covered: ${covered}/${baseList.length}`)
  const topUnmapped = [...unmapped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  if (topUnmapped.length > 0) {
    console.log(`  Unmapped muscle tokens (top): ${topUnmapped.map(([t, n]) => `${t}(${n})`).join(', ')}`)
  }

  // Variation families (name-pattern based)
  console.log('\nStamping variation families...')
  const { withFamily } = stampFamilies(baseList)
  console.log(`  With family: ${withFamily}/${baseList.length}`)

  console.log(`\nHidden duplicates: ${stampDuplicates(baseList)}`)

  // i18n leak check (last: seeds/exercisedb may have fixed entries above)
  console.log('\nChecking for English text in es descriptions...')
  const leakCount = warnRemainingEnglishEsDescriptions(baseList)
  console.log(`  Leaks: ${leakCount}`)

  // Log lossy equipment mappings
  if (LOSSY_MAP_LOG.length > 0) {
    console.log('\nLossy equipment mappings:')
    for (const msg of LOSSY_MAP_LOG) console.log(`  WARN: ${msg}`)
  }

  // HARD INVARIANT check (throws on violation — do NOT write)
  console.log('\nChecking invariants...')
  assertInvariant(originalIds, baseList)
  console.log('  Invariant OK: all original ids present, no duplicates')

  // Rebuild catalog structure
  const output = rebuildCatalog(baseList)
  const jsonStr = JSON.stringify(output, null, 2)

  // Write all 3 copies
  console.log('\nWriting catalog copies...')
  for (const outPath of OUTPUT_PATHS) {
    writeFileSync(outPath, jsonStr)
    console.log(`  Written: ${outPath}`)
  }

  // Summary
  const missingDesc = baseList.filter(e => !e.description?.es && !e.description?.en).length
  console.log('\n=== Summary ===')
  console.log(`  Total exercises: ${output.total_count}`)
  console.log(`  Enriched: ${enrichedCount}`)
  console.log(`  New entries: ${newCount}`)
  console.log(`  Missing description: ${missingDesc}/${output.total_count} (${Math.round((output.total_count - missingDesc) / output.total_count * 100)}% covered)`)
  console.log(`  with_sequence: ${output.with_sequence}`)
  console.log(`  with_muscle_map: ${output.with_muscle_map}`)
  console.log('\nCategory breakdown:')
  for (const [cat, data] of Object.entries(output.categories)) {
    console.log(`  ${cat}: ${data.count}`)
  }
}

main().catch(err => {
  console.error('\nFATAL ERROR:', err.message)
  process.exit(1)
})
