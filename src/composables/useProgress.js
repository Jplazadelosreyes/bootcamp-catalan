import { ref, computed } from 'vue'
import { createEmptyCard, fsrs, generatorParameters, Rating } from 'ts-fsrs'

const STORAGE_KEY = 'bootcamp-catalan-progress-v1'
const scheduler = fsrs(
  generatorParameters({
    request_retention: 0.9,
    enable_fuzz: true,
    enable_short_term: true,
  })
)

export { Rating }

export const CATALAN_CHARS = ['à', 'è', 'é', 'í', 'ï', 'ò', 'ó', 'ú', 'ü', 'ç', 'l·l', "'"]

export function normalizeStrict(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/l[.\-·•]l/g, 'l·l')
    .replace(/^[¡¿]+/g, '')
    .replace(/[.?!,;:]+$/g, '')
    .replace(/\s+/g, ' ')
}

export function stripDiacriticsCatalan(str) {
  return normalizeStrict(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/l·l/g, 'll')
    .replace(/ç/g, 'c')
    .replace(/'/g, '')
}

/**
 * Evalua una respuesta en catalán en 2 niveles:
 * - status: 'exact' | 'almost' | 'wrong'
 * 'almost' indica que las palabras son correctas pero falta/sobra un acento, apóstrofe, ç o l·l.
 */
export function evaluateCatalanAnswer(userInput, acceptedList) {
  const normUser = normalizeStrict(userInput)
  if (!normUser) return { status: 'wrong', matched: null }

  const list = Array.isArray(acceptedList) ? acceptedList : [acceptedList]
  const exact = list.find((ans) => normalizeStrict(ans) === normUser)
  if (exact) return { status: 'exact', matched: exact }

  const looseUser = stripDiacriticsCatalan(userInput)
  const almost = list.find((ans) => stripDiacriticsCatalan(ans) === looseUser)
  if (almost) {
    return {
      status: 'almost',
      matched: almost,
    }
  }

  return { status: 'wrong', matched: list[0] || '' }
}

export function computeWordDiff(userInput, target) {
  const uWords = normalizeStrict(userInput).split(' ').filter(Boolean)
  const tWords = normalizeStrict(target).split(' ').filter(Boolean)
  const missing = tWords.filter((w) => !uWords.includes(w))
  const extra = uWords.filter((w) => !tWords.includes(w))
  return { missing, extra }
}

function hydrateCard(rawCard) {
  if (!rawCard) return createEmptyCard(new Date())
  return {
    ...rawCard,
    due: new Date(rawCard.due),
    last_review: rawCard.last_review ? new Date(rawCard.last_review) : undefined,
  }
}

function serializeCard(card) {
  return {
    ...card,
    due: card.due instanceof Date ? card.due.toISOString() : card.due,
    last_review: card.last_review instanceof Date ? card.last_review.toISOString() : card.last_review || null,
  }
}

export function formatIntervalHuman(dueDate, now = new Date()) {
  const diffMs = Math.max(0, new Date(dueDate).getTime() - now.getTime())
  const mins = Math.round(diffMs / 60000)
  if (mins < 60) return `${Math.max(1, mins)} min`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d`
  const months = Math.round(days / 30)
  return `${months} m`
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        completedUnits: parsed.completedUnits || {},
        solvedItems: parsed.solvedItems || {},
        srsCards: Array.isArray(parsed.srsCards) ? parsed.srsCards : [],
        examResults: parsed.examResults || {},
        placementLevel: parsed.placementLevel || null,
        studyDays: Array.isArray(parsed.studyDays) ? parsed.studyDays : [],
      }
    }
  } catch {
    // ignorar corrupto
  }
  return {
    completedUnits: {},
    solvedItems: {},
    srsCards: [],
    examResults: {},
    placementLevel: null,
    studyDays: [],
  }
}

const state = ref(loadInitialState())

function recordTodayActivity() {
  const today = new Date().toISOString().slice(0, 10)
  if (!state.value.studyDays.includes(today)) {
    state.value.studyDays.push(today)
    if (state.value.studyDays.length > 365) {
      state.value.studyDays = state.value.studyDays.slice(-365)
    }
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.value))
  } catch {
    // ignorar cuota
  }
}

export function useProgress() {
  function isUnitComplete(unitId) {
    return Boolean(state.value.completedUnits[unitId])
  }

  function toggleUnitComplete(unitId) {
    if (state.value.completedUnits[unitId]) {
      delete state.value.completedUnits[unitId]
    } else {
      state.value.completedUnits[unitId] = new Date().toISOString()
      recordTodayActivity()
    }
    persist()
  }

  function markItemSolved(itemId, unitId = null) {
    state.value.solvedItems[itemId] = unitId || true
    recordTodayActivity()
    persist()
  }

  function isItemSolved(itemId) {
    return Boolean(state.value.solvedItems[itemId])
  }

  function countSolvedForPrefix(prefix) {
    return Object.keys(state.value.solvedItems).filter((k) => k.startsWith(`${prefix}-`)).length
  }

  function addToFsrs({ itemId, unitId, category = 'exercise', prompt, answer, accepted, hint = '', speak = '', pron = '' }) {
    const existing = state.value.srsCards.find((c) => c.itemId === itemId)
    const now = new Date()
    if (existing) {
      // Si se falla de nuevo en práctica, reprogramar como "Again" para repasar pronto
      const next = scheduler.repeat(hydrateCard(existing.card), now)[Rating.Again]
      existing.card = serializeCard(next.card)
      existing.prompt = prompt
      existing.answer = answer || (Array.isArray(accepted) ? accepted[0] : '')
      existing.accepted = accepted || [existing.answer]
      existing.hint = hint
      existing.speak = speak || existing.answer
      existing.pron = pron || existing.pron || ''
    } else {
      const card = createEmptyCard(now)
      state.value.srsCards.push({
        itemId,
        unitId: unitId || 'general',
        category,
        prompt,
        answer: answer || (Array.isArray(accepted) ? accepted[0] : ''),
        accepted: accepted || [answer || ''],
        hint,
        speak: speak || answer || '',
        pron,
        card: serializeCard(card),
      })
    }
    recordTodayActivity()
    persist()
  }

  function isInFsrs(itemId) {
    return state.value.srsCards.some((c) => c.itemId === itemId)
  }

  function removeFromFsrs(itemId) {
    state.value.srsCards = state.value.srsCards.filter((c) => c.itemId !== itemId)
    persist()
  }

  function previewFsrsRatings(itemId) {
    const entry = state.value.srsCards.find((c) => c.itemId === itemId)
    if (!entry) return null
    const now = new Date()
    const res = scheduler.repeat(hydrateCard(entry.card), now)
    return {
      [Rating.Again]: formatIntervalHuman(res[Rating.Again].card.due, now),
      [Rating.Hard]: formatIntervalHuman(res[Rating.Hard].card.due, now),
      [Rating.Good]: formatIntervalHuman(res[Rating.Good].card.due, now),
      [Rating.Easy]: formatIntervalHuman(res[Rating.Easy].card.due, now),
    }
  }

  function reviewFsrsCard(itemId, rating) {
    const entry = state.value.srsCards.find((c) => c.itemId === itemId)
    if (!entry) return
    const now = new Date()
    const scheduling = scheduler.repeat(hydrateCard(entry.card), now)
    const chosen = scheduling[rating] || scheduling[Rating.Good]
    entry.card = serializeCard(chosen.card)
    recordTodayActivity()
    persist()
  }

  const dueSrsCards = computed(() => {
    const nowMs = Date.now()
    return state.value.srsCards
      .filter((c) => new Date(c.card.due).getTime() <= nowMs)
      .sort((a, b) => new Date(a.card.due).getTime() - new Date(b.card.due).getTime())
  })

  const upcomingSrsCards = computed(() => {
    const nowMs = Date.now()
    return state.value.srsCards
      .filter((c) => new Date(c.card.due).getTime() > nowMs)
      .sort((a, b) => new Date(a.card.due).getTime() - new Date(b.card.due).getTime())
  })

  function saveExamResult(examId, { score, total, recommendedLevel = null }) {
    state.value.examResults[examId] = {
      score,
      total,
      percent: total ? Math.round((score / total) * 100) : 0,
      date: new Date().toISOString(),
    }
    if (recommendedLevel) {
      state.value.placementLevel = recommendedLevel
    }
    recordTodayActivity()
    persist()
  }

  const completedCount = computed(() => Object.keys(state.value.completedUnits).length)
  const solvedCount = computed(() => Object.keys(state.value.solvedItems).length)

  function exportProgress() {
    return JSON.stringify(
      {
        app: 'bootcamp-catalan',
        version: 1,
        exportedAt: new Date().toISOString(),
        ...state.value,
      },
      null,
      2
    )
  }

  function importProgress(jsonString) {
    const parsed = JSON.parse(jsonString)
    state.value = {
      completedUnits: parsed.completedUnits || {},
      solvedItems: parsed.solvedItems || {},
      srsCards: Array.isArray(parsed.srsCards) ? parsed.srsCards : [],
      examResults: parsed.examResults || {},
      placementLevel: parsed.placementLevel || null,
      studyDays: Array.isArray(parsed.studyDays) ? parsed.studyDays : [],
    }
    persist()
  }

  function resetProgress() {
    state.value = {
      completedUnits: {},
      solvedItems: {},
      srsCards: [],
      examResults: {},
      placementLevel: null,
      studyDays: [],
    }
    persist()
  }

  return {
    state,
    completedCount,
    solvedCount,
    dueSrsCards,
    upcomingSrsCards,
    isUnitComplete,
    toggleUnitComplete,
    markItemSolved,
    isItemSolved,
    countSolvedForPrefix,
    addToFsrs,
    isInFsrs,
    removeFromFsrs,
    previewFsrsRatings,
    reviewFsrsCard,
    saveExamResult,
    exportProgress,
    importProgress,
    resetProgress,
  }
}
