import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(process.cwd())
const DATA_DIR = path.join(ROOT, 'public', 'data')

const errors = []
const warnings = []
const stats = {
  levels: 0,
  units: 0,
  examples: 0,
  traps: 0,
  vocabulary: 0,
  readings: 0,
  exercises: 0,
  dialogueTurns: 0,
}

function assert(cond, msg) {
  if (!cond) errors.push(msg)
}

function readJson(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8')
  return JSON.parse(raw)
}

const currPath = path.join(DATA_DIR, 'curriculum.json')
if (!fs.existsSync(currPath)) {
  console.error('ERROR: Falta public/data/curriculum.json')
  process.exit(1)
}

const curriculum = readJson(currPath)
assert(Array.isArray(curriculum.levels) && curriculum.levels.length > 0, 'curriculum.levels vacío')

const seenUnitIds = new Set()
const seenItemIds = new Set()

function trackItemId(id, ctx) {
  assert(Boolean(id), `Falta id en ${ctx}`)
  if (seenItemIds.has(id)) {
    errors.push(`ID duplicado "${id}" en ${ctx}`)
  }
  seenItemIds.add(id)
}

for (const lvl of curriculum.levels || []) {
  stats.levels += 1
  assert(lvl.id && lvl.title && Array.isArray(lvl.units), `Nivel mal formado: ${lvl.id}`)

  for (const meta of lvl.units || []) {
    stats.units += 1
    assert(!seenUnitIds.has(meta.id), `Unit ID duplicado: ${meta.id}`)
    seenUnitIds.add(meta.id)

    const unitPath = path.join(ROOT, 'public', meta.file)
    if (!fs.existsSync(unitPath)) {
      errors.push(`Archivo de unidad no encontrado: ${meta.file}`)
      continue
    }

    let u
    try {
      u = readJson(unitPath)
    } catch (e) {
      errors.push(`JSON inválido en ${meta.file}: ${e.message}`)
      continue
    }

    assert(u.id === meta.id, `${meta.file}: u.id (${u.id}) != meta.id (${meta.id})`)
    assert(u.theory?.summary, `${u.id}: falta theory.summary`)
    assert(u.theory?.phoneticFocus?.examples?.length >= 3, `${u.id}: phoneticFocus necesita >= 3 ejemplos`)
    assert(u.theory?.tables?.length >= 1, `${u.id}: falta al menos 1 tabla`)
    assert(u.theory?.examples?.length >= 8, `${u.id}: examples tiene ${u.theory?.examples?.length || 0} (mínimo 8)`)
    assert(u.theory?.traps?.length >= 4, `${u.id}: traps tiene ${u.theory?.traps?.length || 0} (mínimo 4)`)
    assert(u.theory?.vocabulary?.length >= 10, `${u.id}: vocabulary tiene ${u.theory?.vocabulary?.length || 0} (mínimo 10)`)

    stats.examples += u.theory?.examples?.length || 0
    stats.traps += u.theory?.traps?.length || 0
    stats.vocabulary += u.theory?.vocabulary?.length || 0

    // Reading
    assert(u.reading?.title && u.reading?.paragraphs?.length >= 2, `${u.id}: reading incompleto`)
    assert(u.reading?.glossary?.length >= 4, `${u.id}: reading.glossary necesita >= 4 entradas`)
    assert(u.reading?.comprehension?.length >= 2, `${u.id}: reading.comprehension necesita >= 2 preguntas`)
    stats.readings += 1
    for (const q of u.reading?.comprehension || []) {
      trackItemId(q.id, `${u.id}.reading.comprehension`)
      assert(Array.isArray(q.options) && q.options.length >= 3, `${q.id}: opciones insuficientes`)
      assert(typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < q.options.length, `${q.id}: correctIndex inválido`)
      stats.exercises += 1
    }

    // Practice
    const p = u.practice || {}
    for (const mp of p.minimal_pairs || []) {
      trackItemId(mp.id, `${u.id}.minimal_pairs`)
      assert(mp.pair?.length === 2, `${mp.id}: pair debe tener 2 elementos`)
      stats.exercises += 1
    }
    assert((p.cloze?.length || 0) >= 1, `${u.id}: falta cloze`)
    for (const c of p.cloze || []) {
      trackItemId(c.id, `${u.id}.cloze`)
      assert(c.lines?.length >= 3, `${c.id}: cloze necesita >= 3 líneas`)
      stats.exercises += c.lines?.length || 0
    }
    assert((p.word_tiles?.length || 0) >= 3, `${u.id}: word_tiles necesita >= 3`)
    for (const wt of p.word_tiles || []) {
      trackItemId(wt.id, `${u.id}.word_tiles`)
      assert(Array.isArray(wt.tiles) && wt.tiles.length >= 3 && wt.answer, `${wt.id}: word_tiles inválido`)
      stats.exercises += 1
    }
    assert((p.error_spotter?.length || 0) >= 3, `${u.id}: error_spotter necesita >= 3`)
    for (const es of p.error_spotter || []) {
      trackItemId(es.id, `${u.id}.error_spotter`)
      assert(es.sentence?.includes(es.wrongSegment), `${es.id}: wrongSegment "${es.wrongSegment}" no aparece en sentence`)
      stats.exercises += 1
    }
    assert((p.transform?.length || 0) >= 3, `${u.id}: transform necesita >= 3`)
    for (const tr of p.transform || []) {
      trackItemId(tr.id, `${u.id}.transform`)
      assert(tr.source && tr.target, `${tr.id}: transform incompleto`)
      stats.exercises += 1
    }
    assert((p.dictation?.length || 0) >= 3, `${u.id}: dictation necesita >= 3`)
    for (const d of p.dictation || []) {
      trackItemId(d.id, `${u.id}.dictation`)
      assert(d.audioText && d.accepted?.length >= 1, `${d.id}: dictation incompleto`)
      stats.exercises += 1
    }
    assert((p.reverse_translation?.length || 0) >= 4, `${u.id}: reverse_translation necesita >= 4`)
    for (const rt of p.reverse_translation || []) {
      trackItemId(rt.id, `${u.id}.reverse_translation`)
      assert(rt.es && rt.accepted?.length >= 1, `${rt.id}: reverse_translation incompleto`)
      stats.exercises += 1
    }

    // Speaking
    assert(u.speaking?.dialogue?.length >= 6, `${u.id}: dialogue necesita >= 6 turnos`)
    stats.dialogueTurns += u.speaking?.dialogue?.length || 0
    assert(
      u.speaking?.ai_prompts?.roleplay &&
        u.speaking?.ai_prompts?.bilingual_quiz &&
        u.speaking?.ai_prompts?.spoken_glossary,
      `${u.id}: faltan ai_prompts`
    )
  }
}

// Referencia y exámenes
for (const refFile of ['verbs.json', 'pronoms-febles.json', 'falsos-amics.json', 'exams.json']) {
  const p = path.join(DATA_DIR, 'reference', refFile)
  if (!fs.existsSync(p)) {
    errors.push(`Falta referencia: public/data/reference/${refFile}`)
  } else {
    try {
      readJson(p)
    } catch (e) {
      errors.push(`JSON inválido en reference/${refFile}: ${e.message}`)
    }
  }
}

console.log('--- Validación Curs de Català ---')
console.log(JSON.stringify(stats, null, 2))
if (warnings.length) {
  console.log(`Avisos (${warnings.length}):`)
  warnings.forEach((w) => console.log('  !', w))
}
if (errors.length) {
  console.error(`ERRORES (${errors.length}):`)
  errors.slice(0, 50).forEach((e) => console.error('  x', e))
  process.exit(1)
}
console.log('OK: Validación superada con 0 errores.')
