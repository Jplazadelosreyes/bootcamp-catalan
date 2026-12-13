<script setup>
import { ref } from 'vue'
import { Download, Upload, Trash2, Volume2, Turtle } from 'lucide-vue-next'
import { useTheme } from '../composables/useTheme'
import { useSpeech } from '../composables/useSpeech'
import { useProgress } from '../composables/useProgress'
import AudioSpeedBar from '../components/AudioSpeedBar.vue'

const { theme, showPhonetics, showTranslations, setTheme, togglePhonetics, toggleTranslations } = useTheme()
const {
  shadowPauseMultiplier,
  setShadowPauseMultiplier,
  speak,
  speakSlow,
  defaultRate,
  slowRate,
  manifestCount,
} = useSpeech()
const { exportProgress, importProgress, resetProgress } = useProgress()

const statusMsg = ref('')
const confirmReset = ref(false)
const sampleSentence = 'Bon dia! Em podries posar un cafè amb llet i un croissant, si us plau?'

function doExport() {
  const blob = new Blob([exportProgress()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `bootcamp-catalan-progreso-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  statusMsg.value = 'Progreso exportado en JSON.'
}

function doImport(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      importProgress(String(reader.result || ''))
      statusMsg.value = 'Progreso importado correctamente.'
    } catch {
      statusMsg.value = 'El archivo JSON no es válido.'
    }
  }
  reader.readAsText(file)
}

function doReset() {
  resetProgress()
  confirmReset.value = false
  statusMsg.value = 'Progreso reiniciado.'
}
</script>

<template>
  <div class="space-y-6">
    <header class="editorial-card p-5 space-y-1">
      <p class="text-xs font-semibold uppercase tracking-widest" style="color: var(--accent);">
        Preferencias locales
      </p>
      <h1 class="font-editorial text-2xl font-semibold" style="color: var(--text-primary);">
        Audio, Velocidad y Ajustes
      </h1>
    </header>

    <!-- Motor de Audio y Velocidad -->
    <section class="editorial-card p-5 space-y-4">
      <div class="space-y-1">
        <h2 class="font-editorial text-lg font-semibold" style="color: var(--text-primary);">
          Audio neuronal catalán (0.35x a 1.25x)
        </h2>
        <p class="text-xs" style="color: var(--text-secondary);">
          Clips neuronales nativos cargados: <strong>{{ manifestCount }}</strong> (voces Joana y Enric · catalán central). Las velocidades lentas mantienen el tono natural y usan articulación lenta nativa en fonética y dictados.
        </p>
      </div>

      <AudioSpeedBar show-slider />

      <div class="pt-3 border-t space-y-2" style="border-color: var(--border);">
        <div class="flex items-center justify-between text-xs">
          <span style="color: var(--text-secondary);">Pausa automática en Modo Shadowing (multiplicador)</span>
          <strong class="tabular-nums" style="color: var(--accent);">{{ shadowPauseMultiplier.toFixed(2) }}x</strong>
        </div>
        <input
          type="range"
          class="speed-slider w-full"
          min="0.8"
          max="2.5"
          step="0.05"
          :value="shadowPauseMultiplier"
          @input="setShadowPauseMultiplier(Number($event.target.value))"
        />
      </div>

      <div class="editorial-subtle p-3.5 flex flex-wrap items-center justify-between gap-3">
        <p class="text-xs font-medium" style="color: var(--text-primary);">
          Prueba de oído: «{{ sampleSentence }}»
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="speak(sampleSentence, { id: 'test-n' })"
            class="min-h-10 px-3 rounded-md text-xs font-medium text-white inline-flex items-center gap-1.5"
            style="background-color: var(--accent);"
          >
            <Volume2 class="w-4 h-4" /> Normal ({{ Math.round(defaultRate * 100) }}%)
          </button>
          <button
            type="button"
            @click="speakSlow(sampleSentence, 'test-s')"
            class="min-h-10 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);"
          >
            <Turtle class="w-4 h-4" /> Lento ({{ Math.round(slowRate * 100) }}%)
          </button>
        </div>
      </div>
    </section>

    <!-- Lectura y tema -->
    <section class="editorial-card p-5 space-y-4">
      <h2 class="font-editorial text-lg font-semibold" style="color: var(--text-primary);">
        Estética y ayudas visuales
      </h2>

      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          @click="setTheme('paper')"
          class="min-h-11 rounded-md border text-xs font-semibold"
          :style="theme === 'paper' ? 'border-color: var(--accent); background-color: var(--accent-soft); color: var(--accent);' : 'border-color: var(--border); color: var(--text-primary);'"
        >
          Modo Papel (Día)
        </button>
        <button
          type="button"
          @click="setTheme('night')"
          class="min-h-11 rounded-md border text-xs font-semibold"
          :style="theme === 'night' ? 'border-color: var(--accent); background-color: var(--accent-soft); color: var(--accent);' : 'border-color: var(--border); color: var(--text-primary);'"
        >
          Modo Noche Cálido
        </button>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          @click="togglePhonetics"
          class="min-h-10 px-3.5 rounded-md border text-xs font-medium"
          :style="showPhonetics ? 'border-color: var(--gold); background-color: var(--gold-soft); color: var(--text-primary);' : 'border-color: var(--border); color: var(--text-secondary);'"
        >
          Guía fonética [ə / è / ò]: {{ showPhonetics ? 'Visible' : 'Oculta' }}
        </button>
        <button
          type="button"
          @click="toggleTranslations"
          class="min-h-10 px-3.5 rounded-md border text-xs font-medium"
          :style="showTranslations ? 'border-color: var(--accent); background-color: var(--accent-soft); color: var(--accent);' : 'border-color: var(--border); color: var(--text-secondary);'"
        >
          Traducciones al español: {{ showTranslations ? 'Visibles' : 'Ocultas (Inmersión)' }}
        </button>
      </div>
    </section>

    <!-- Backup JSON -->
    <section class="editorial-card p-5 space-y-3">
      <h2 class="font-editorial text-lg font-semibold" style="color: var(--text-primary);">
        Respaldo de progreso (100% offline)
      </h2>
      <p class="text-xs" style="color: var(--text-secondary);">
        Exporta tu progreso y tarjetas FSRS en JSON para sincronizarlo entre tu portátil y tu móvil.
      </p>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          @click="doExport"
          class="min-h-10 px-4 rounded-md border text-xs font-medium inline-flex items-center gap-1.5"
          style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);"
        >
          <Download class="w-4 h-4" /> Exportar JSON
        </button>

        <label
          class="min-h-10 px-4 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);"
        >
          <Upload class="w-4 h-4" /> Importar JSON
          <input type="file" accept="application/json" class="hidden" @change="doImport" />
        </label>

        <button
          v-if="!confirmReset"
          type="button"
          @click="confirmReset = true"
          class="min-h-10 px-4 rounded-md border text-xs font-medium inline-flex items-center gap-1.5"
          style="border-color: var(--error); color: var(--error); background-color: var(--bg-surface);"
        >
          <Trash2 class="w-4 h-4" /> Reiniciar progreso
        </button>
        <button
          v-else
          type="button"
          @click="doReset"
          class="min-h-10 px-4 rounded-md text-xs font-semibold text-white inline-flex items-center gap-1.5"
          style="background-color: var(--error);"
        >
          Confirmar reinicio total
        </button>
      </div>

      <p v-if="statusMsg" class="text-xs font-medium" style="color: var(--success);">
        {{ statusMsg }}
      </p>
    </section>
  </div>
</template>
