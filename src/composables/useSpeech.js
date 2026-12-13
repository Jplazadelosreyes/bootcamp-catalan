import { ref, onUnmounted } from 'vue'

const RATE_KEY = 'bootcamp-catalan-audio-rate'
const SLOW_RATE_KEY = 'bootcamp-catalan-slow-rate'
const VOICE_KEY = 'bootcamp-catalan-voice'
const SHADOW_MULT_KEY = 'bootcamp-catalan-shadow-mult'

export const SPEED_PRESETS = [0.4, 0.5, 0.65, 0.8, 1.0, 1.15]
export const MIN_SPEED = 0.35
export const MAX_SPEED = 1.25
// Las pistas lentas neuronales pregeneradas usan --rate=-40% (velocidad efectiva ~0.60x)
const NATIVE_SLOW_BASE = 0.6

function readNum(key, fallback, min, max) {
  if (typeof localStorage === 'undefined') return fallback
  const raw = localStorage.getItem(key)
  if (raw === null || raw === '') return fallback
  const n = Number(raw)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

const defaultRate = ref(readNum(RATE_KEY, 0.9, MIN_SPEED, MAX_SPEED))
const slowRate = ref(readNum(SLOW_RATE_KEY, 0.5, MIN_SPEED, 0.75))
const preferredVoice = ref(
  typeof localStorage !== 'undefined' && localStorage.getItem(VOICE_KEY) === 'm' ? 'm' : 'f'
)
const shadowPauseMultiplier = ref(readNum(SHADOW_MULT_KEY, 1.35, 0.8, 2.5))

const isSpeaking = ref(false)
const activeId = ref(null)
const activeDialogueIndex = ref(-1)
const shadowingState = ref(null) // { phase: 'listen' | 'repeat', remainingMs, totalMs, index }
const loopActive = ref(false)
const manifestLoaded = ref(false)
const manifestCount = ref(0)

const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
let manifestMap = null
let manifestPromise = null
let currentAudio = null
let cancelToken = 0
let shadowTimer = null

export function normalizeAudioKey(text) {
  return String(text || '')
    .trim()
    .replace(/\s+/g, ' ')
}

async function ensureManifest() {
  if (manifestMap) return manifestMap
  if (!manifestPromise) {
    manifestPromise = fetch(`${import.meta.env.BASE_URL}audio/manifest.json`)
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => {
        manifestMap = data && typeof data === 'object' ? data : {}
        manifestCount.value = Object.keys(manifestMap).length
        manifestLoaded.value = true
        return manifestMap
      })
      .catch(() => {
        manifestMap = {}
        manifestLoaded.value = true
        return manifestMap
      })
  }
  return manifestPromise
}

function clampRate(rate) {
  const n = Number(rate)
  if (!Number.isFinite(n)) return defaultRate.value
  return Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.round(n * 100) / 100))
}

function pickCatalanWebVoice() {
  if (!speechSupported) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  return (
    voices.find((v) => v.lang.toLowerCase() === 'ca-es' && v.localService) ||
    voices.find((v) => v.lang.toLowerCase() === 'ca-es') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('ca')) ||
    null
  )
}

function clearShadowTimer() {
  if (shadowTimer) {
    clearInterval(shadowTimer)
    shadowTimer = null
  }
  shadowingState.value = null
}

function stopPlaybackInternal() {
  cancelToken += 1
  clearShadowTimer()
  loopActive.value = false
  if (currentAudio) {
    try {
      currentAudio.pause()
      currentAudio.src = ''
    } catch {
      // ignorar
    }
    currentAudio = null
  }
  if (speechSupported) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // ignorar
    }
  }
  isSpeaking.value = false
  activeId.value = null
  activeDialogueIndex.value = -1
}

function playHtmlAudio(url, playbackRate, token) {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url)
    audio.preload = 'auto'
    audio.preservesPitch = true
    audio.mozPreservesPitch = true
    audio.webkitPreservesPitch = true
    audio.playbackRate = Math.min(2.0, Math.max(0.25, playbackRate))
    currentAudio = audio

    let durationMs = 2400
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        durationMs = Math.round((audio.duration / audio.playbackRate) * 1000)
      }
    }
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null
      resolve({ ok: true, durationMs })
    }
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null
      reject(new Error('Audio load error'))
    }

    if (token !== cancelToken) {
      resolve({ ok: false, durationMs: 0 })
      return
    }

    const p = audio.play()
    if (p && typeof p.catch === 'function') {
      p.catch((err) => {
        if (currentAudio === audio) currentAudio = null
        reject(err)
      })
    }
  })
}

function playWebSpeechFallback(text, rate, token) {
  return new Promise((resolve) => {
    if (!speechSupported || !text || token !== cancelToken) {
      resolve({ ok: false, durationMs: 0 })
      return
    }
    const start = Date.now()
    const utterance = new SpeechSynthesisUtterance(text)
    const voice = pickCatalanWebVoice()
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang || 'ca-ES'
    utterance.rate = clampRate(rate)
    utterance.onend = () => resolve({ ok: true, durationMs: Math.max(1200, Date.now() - start) })
    utterance.onerror = () => resolve({ ok: false, durationMs: 0 })
    window.speechSynthesis.speak(utterance)
  })
}

async function playSingleClip(text, { rate = defaultRate.value, voice = preferredVoice.value, token }) {
  if (!text || token !== cancelToken) return { ok: false, durationMs: 0 }
  const targetRate = clampRate(rate)
  const manifest = await ensureManifest()
  if (token !== cancelToken) return { ok: false, durationMs: 0 }

  const key = normalizeAudioKey(text)
  const entry = manifest[key]
  const v = voice === 'm' ? 'm' : 'f'
  const alt = v === 'm' ? 'f' : 'm'

  if (entry) {
    // Si piden velocidad <= 0.65x y hay pista neuronal lenta nativa, usarla para cero artefactos metálicos
    const slowFile = entry[`slow_${v}`] || entry[`slow_${alt}`]
    const normalFile = entry[v] || entry[alt]

    let chosenFile = normalFile
    let effectiveRate = targetRate

    if (targetRate <= 0.68 && slowFile) {
      chosenFile = slowFile
      effectiveRate = targetRate / NATIVE_SLOW_BASE
    }

    if (chosenFile) {
      try {
        const url = `${import.meta.env.BASE_URL}audio/${chosenFile}`
        return await playHtmlAudio(url, effectiveRate, token)
      } catch {
        // Si falla el MP3 (ej. offline sin caché), caer a Web Speech API
      }
    }
  }

  return await playWebSpeechFallback(text, targetRate, token)
}

function waitPauseWithProgress(durationMs, index, token) {
  return new Promise((resolve) => {
    const totalMs = Math.max(1500, Math.min(9000, Math.round(durationMs)))
    const startedAt = Date.now()
    shadowingState.value = { phase: 'repeat', remainingMs: totalMs, totalMs, index }

    shadowTimer = setInterval(() => {
      if (token !== cancelToken) {
        clearShadowTimer()
        resolve(false)
        return
      }
      const elapsed = Date.now() - startedAt
      const remaining = Math.max(0, totalMs - elapsed)
      shadowingState.value = { phase: 'repeat', remainingMs: remaining, totalMs, index }
      if (remaining <= 0) {
        clearShadowTimer()
        resolve(true)
      }
    }, 60)
  })
}

export function useSpeech() {
  ensureManifest()

  function setDefaultRate(rate) {
    defaultRate.value = clampRate(rate)
    if (currentAudio && !loopActive.value) {
      // Actualiza en vivo si se está escuchando en pista normal
      try {
        currentAudio.playbackRate = defaultRate.value
      } catch {
        // ignorar
      }
    }
    try {
      localStorage.setItem(RATE_KEY, String(defaultRate.value))
    } catch {
      // ignorar
    }
  }

  function setSlowRate(rate) {
    slowRate.value = Math.min(0.75, Math.max(MIN_SPEED, clampRate(rate)))
    try {
      localStorage.setItem(SLOW_RATE_KEY, String(slowRate.value))
    } catch {
      // ignorar
    }
  }

  function setPreferredVoice(v) {
    preferredVoice.value = v === 'm' ? 'm' : 'f'
    try {
      localStorage.setItem(VOICE_KEY, preferredVoice.value)
    } catch {
      // ignorar
    }
  }

  function setShadowPauseMultiplier(mult) {
    shadowPauseMultiplier.value = Math.min(2.5, Math.max(0.8, Number(mult) || 1.35))
    try {
      localStorage.setItem(SHADOW_MULT_KEY, String(shadowPauseMultiplier.value))
    } catch {
      // ignorar
    }
  }

  function stop() {
    stopPlaybackInternal()
  }

  async function speak(text, options = {}) {
    // Soporta firma legacy speak(text, rate, id) y moderna speak(text, { rate, id, voice, loop })
    const opts =
      typeof options === 'number'
        ? { rate: options, id: arguments[2] || null }
        : options || {}

    const id = opts.id || null
    if (id && isSpeaking.value && activeId.value === id) {
      stopPlaybackInternal()
      return
    }

    stopPlaybackInternal()
    const token = cancelToken
    const rate = opts.rate ?? defaultRate.value
    const voice = opts.voice || preferredVoice.value
    const shouldLoop = Boolean(opts.loop)

    isSpeaking.value = true
    activeId.value = id
    loopActive.value = shouldLoop

    try {
      do {
        await playSingleClip(text, { rate, voice, token })
        if (!shouldLoop || token !== cancelToken) break
        await new Promise((r) => setTimeout(r, 650))
      } while (shouldLoop && token === cancelToken)
    } finally {
      if (token === cancelToken) {
        isSpeaking.value = false
        activeId.value = null
        loopActive.value = false
      }
    }
  }

  async function speakSlow(text, id = null, voice = preferredVoice.value) {
    return speak(text, { rate: slowRate.value, id, voice })
  }

  async function speakDialogue(lines, options = {}) {
    const opts =
      typeof options === 'number'
        ? { rate: options, id: arguments[2] || 'dialogue' }
        : options || {}

    const id = opts.id || 'dialogue'
    if (isSpeaking.value && activeId.value === id) {
      stopPlaybackInternal()
      return
    }
    if (!lines?.length) return

    stopPlaybackInternal()
    const token = cancelToken
    const rate = opts.rate ?? defaultRate.value
    const shadowing = Boolean(opts.shadowing)

    isSpeaking.value = true
    activeId.value = id

    try {
      for (let i = 0; i < lines.length; i++) {
        if (token !== cancelToken) break
        activeDialogueIndex.value = i
        const turn = lines[i]
        const spokenText = turn.speak || turn.text || turn.ca || ''
        if (!spokenText) continue

        if (shadowing) {
          shadowingState.value = { phase: 'listen', remainingMs: 0, totalMs: 0, index: i }
        }

        const voice = turn.gender === 'm' || turn.gender === 'f' ? turn.gender : i % 2 === 0 ? 'f' : 'm'
        const res = await playSingleClip(spokenText, { rate, voice, token })
        if (token !== cancelToken) break

        if (shadowing) {
          const pauseMs = Math.max(1800, (res.durationMs || 2400) * shadowPauseMultiplier.value)
          const ok = await waitPauseWithProgress(pauseMs, i, token)
          if (!ok) break
        } else {
          await new Promise((r) => setTimeout(r, 380))
        }
      }
    } finally {
      if (token === cancelToken) {
        clearShadowTimer()
        isSpeaking.value = false
        activeId.value = null
        activeDialogueIndex.value = -1
      }
    }
  }

  onUnmounted(() => {
    // No detenemos audio global al cambiar solo un componente hijo si no es necesario;
    // cada vista principal llama stop() al navegar si corresponde.
  })

  return {
    speechSupported,
    manifestLoaded,
    manifestCount,
    defaultRate,
    slowRate,
    preferredVoice,
    shadowPauseMultiplier,
    isSpeaking,
    activeId,
    activeDialogueIndex,
    shadowingState,
    loopActive,
    setDefaultRate,
    setSlowRate,
    setPreferredVoice,
    setShadowPauseMultiplier,
    speak,
    speakSlow,
    speakDialogue,
    stop,
  }
}
