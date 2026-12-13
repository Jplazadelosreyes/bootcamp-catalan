import { ref } from 'vue'

const THEME_KEY = 'bootcamp-catalan-theme'
const PHONETIC_KEY = 'bootcamp-catalan-show-phonetic'
const TRANSLATION_KEY = 'bootcamp-catalan-show-translation'

function readBool(key, fallback) {
  if (typeof localStorage === 'undefined') return fallback
  const val = localStorage.getItem(key)
  if (val === null) return fallback
  return val === 'true'
}

const theme = ref(
  typeof localStorage !== 'undefined' && localStorage.getItem(THEME_KEY) === 'night'
    ? 'night'
    : 'paper'
)
const showPhonetics = ref(readBool(PHONETIC_KEY, true))
const showTranslations = ref(readBool(TRANSLATION_KEY, true))

function applyTheme(next) {
  if (typeof document === 'undefined') return
  if (next === 'night') {
    document.documentElement.setAttribute('data-theme', 'night')
  } else {
    document.documentElement.removeAttribute('data-theme')
  }
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', next === 'night' ? '#171614' : '#FAF8F4')
  }
}

applyTheme(theme.value)

export function useTheme() {
  function setTheme(next) {
    theme.value = next === 'night' ? 'night' : 'paper'
    applyTheme(theme.value)
    try {
      localStorage.setItem(THEME_KEY, theme.value)
    } catch {
      // ignorar
    }
  }

  function toggleTheme() {
    setTheme(theme.value === 'paper' ? 'night' : 'paper')
  }

  function togglePhonetics() {
    showPhonetics.value = !showPhonetics.value
    try {
      localStorage.setItem(PHONETIC_KEY, String(showPhonetics.value))
    } catch {
      // ignorar
    }
  }

  function toggleTranslations() {
    showTranslations.value = !showTranslations.value
    try {
      localStorage.setItem(TRANSLATION_KEY, String(showTranslations.value))
    } catch {
      // ignorar
    }
  }

  return {
    theme,
    showPhonetics,
    showTranslations,
    setTheme,
    toggleTheme,
    togglePhonetics,
    toggleTranslations,
  }
}
