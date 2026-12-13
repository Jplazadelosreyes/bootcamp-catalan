<script setup>
import { Gauge, Volume2, Square } from 'lucide-vue-next'
import { useSpeech, SPEED_PRESETS, MIN_SPEED, MAX_SPEED } from '../composables/useSpeech'

defineProps({
  compact: { type: Boolean, default: false },
  showSlider: { type: Boolean, default: false },
})

const {
  defaultRate,
  slowRate,
  preferredVoice,
  isSpeaking,
  setDefaultRate,
  setSlowRate,
  setPreferredVoice,
  stop,
} = useSpeech()

function formatSpeed(val) {
  return `${Math.round(val * 100)}%`
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <div
      class="inline-flex items-center gap-1 p-1 rounded-md border"
      style="background-color: var(--bg-subtle); border-color: var(--border);"
      role="group"
      aria-label="Velocidad de audio"
    >
      <span
        v-if="!compact"
        class="px-1.5 text-[11px] font-medium inline-flex items-center gap-1"
        style="color: var(--text-secondary);"
      >
        <Gauge class="w-3.5 h-3.5" :stroke-width="1.5" />
        Vel.
      </span>
      <button
        v-for="preset in SPEED_PRESETS"
        :key="preset"
        type="button"
        @click="setDefaultRate(preset)"
        class="px-2 py-1 rounded text-[11px] font-semibold tabular-nums transition min-h-8"
        :style="
          Math.abs(defaultRate - preset) < 0.03
            ? 'background-color: var(--accent); color: #FFFFFF;'
            : 'color: var(--text-secondary);'
        "
        :title="`Reproducir al ${formatSpeed(preset)}`"
      >
        {{ preset.toFixed(preset === 0.65 || preset === 1.15 ? 2 : 1) }}x
      </button>
    </div>

    <div
      v-if="!compact"
      class="inline-flex items-center p-1 rounded-md border"
      style="background-color: var(--bg-subtle); border-color: var(--border);"
      role="group"
      aria-label="Voz catalana"
    >
      <button
        type="button"
        @click="setPreferredVoice('f')"
        class="px-2 py-1 rounded text-[11px] font-medium transition min-h-8"
        :style="
          preferredVoice === 'f'
            ? 'background-color: var(--bg-surface); color: var(--text-primary); border: 1px solid var(--border);'
            : 'color: var(--text-secondary);'
        "
        title="Voz femenina catalán central (Joana)"
      >
        Joana
      </button>
      <button
        type="button"
        @click="setPreferredVoice('m')"
        class="px-2 py-1 rounded text-[11px] font-medium transition min-h-8"
        :style="
          preferredVoice === 'm'
            ? 'background-color: var(--bg-surface); color: var(--text-primary); border: 1px solid var(--border);'
            : 'color: var(--text-secondary);'
        "
        title="Voz masculina catalán central (Enric)"
      >
        Enric
      </button>
    </div>

    <button
      v-if="isSpeaking"
      type="button"
      @click="stop"
      class="min-h-9 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 transition"
      style="border-color: var(--error); color: var(--error); background-color: var(--bg-surface);"
      title="Detener audio"
    >
      <Square class="w-3.5 h-3.5" :stroke-width="1.5" />
      <span>Parar</span>
    </button>

    <div v-if="showSlider" class="w-full pt-2 space-y-2">
      <div class="flex items-center justify-between text-xs">
        <span style="color: var(--text-secondary);">
          Velocidad principal (hasta 35% para escuchar cada fonema)
        </span>
        <span class="font-semibold tabular-nums" style="color: var(--accent);">
          {{ defaultRate.toFixed(2) }}x ({{ formatSpeed(defaultRate) }})
        </span>
      </div>
      <input
        type="range"
        class="speed-slider w-full"
        :min="MIN_SPEED"
        :max="MAX_SPEED"
        step="0.05"
        :value="defaultRate"
        @input="setDefaultRate(Number($event.target.value))"
      />

      <div class="flex items-center justify-between text-xs pt-1">
        <span style="color: var(--text-secondary);">
          Velocidad del botón «Lento» (tortuga)
        </span>
        <span class="font-semibold tabular-nums" style="color: var(--gold);">
          {{ slowRate.toFixed(2) }}x ({{ formatSpeed(slowRate) }})
        </span>
      </div>
      <input
        type="range"
        class="speed-slider w-full"
        :min="MIN_SPEED"
        max="0.75"
        step="0.05"
        :value="slowRate"
        @input="setSlowRate(Number($event.target.value))"
      />
    </div>
  </div>
</template>
