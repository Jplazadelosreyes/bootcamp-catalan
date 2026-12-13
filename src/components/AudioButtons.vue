<script setup>
import { computed } from 'vue'
import { Volume2, Turtle, Repeat, Square } from 'lucide-vue-next'
import { useSpeech } from '../composables/useSpeech'

const props = defineProps({
  text: { type: String, required: true },
  idPrefix: { type: String, required: true },
  voice: { type: String, default: '' },
  showLoop: { type: Boolean, default: false },
  compact: { type: Boolean, default: false },
})

const { speak, speakSlow, stop, isSpeaking, activeId, slowRate } = useSpeech()

const normalId = computed(() => `${props.idPrefix}-n`)
const slowId = computed(() => `${props.idPrefix}-s`)
const loopId = computed(() => `${props.idPrefix}-l`)

const isNormalActive = computed(() => isSpeaking.value && activeId.value === normalId.value)
const isSlowActive = computed(() => isSpeaking.value && activeId.value === slowId.value)
const isLoopActive = computed(() => isSpeaking.value && activeId.value === loopId.value)

function playNormal() {
  if (isNormalActive.value) return stop()
  speak(props.text, { id: normalId.value, voice: props.voice || undefined })
}

function playSlow() {
  if (isSlowActive.value) return stop()
  speakSlow(props.text, slowId.value, props.voice || undefined)
}

function playLoop() {
  if (isLoopActive.value) return stop()
  speak(props.text, { id: loopId.value, voice: props.voice || undefined, loop: true })
}
</script>

<template>
  <div class="inline-flex items-center gap-1 shrink-0">
    <button
      type="button"
      @click.stop="playNormal"
      :class="[compact ? 'min-h-9 min-w-9 px-2' : 'min-h-10 min-w-10 px-2.5', { 'audio-playing': isNormalActive }]"
      class="inline-flex items-center justify-center gap-1 rounded-md border text-xs font-medium transition"
      :style="
        isNormalActive
          ? 'border-color: var(--accent); background-color: var(--accent); color: #FFFFFF;'
          : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--accent);'
      "
      title="Escuchar a tu velocidad principal"
    >
      <Square v-if="isNormalActive" class="w-3.5 h-3.5" :stroke-width="1.5" />
      <Volume2 v-else class="w-4 h-4" :stroke-width="1.5" />
    </button>

    <button
      type="button"
      @click.stop="playSlow"
      :class="[compact ? 'min-h-9 px-2' : 'min-h-10 px-2.5', { 'audio-playing': isSlowActive }]"
      class="inline-flex items-center justify-center gap-1 rounded-md border text-[11px] font-semibold tabular-nums transition"
      :style="
        isSlowActive
          ? 'border-color: var(--gold); background-color: var(--gold); color: #FFFFFF;'
          : 'border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-primary);'
      "
      :title="`Escuchar muy lento (${slowRate.toFixed(2)}x)`"
    >
      <Square v-if="isSlowActive" class="w-3 h-3" :stroke-width="1.5" />
      <Turtle v-else class="w-3.5 h-3.5" :stroke-width="1.5" />
      <span>{{ Math.round(slowRate * 100) }}%</span>
    </button>

    <button
      v-if="showLoop"
      type="button"
      @click.stop="playLoop"
      :class="compact ? 'min-h-9 min-w-9 px-2' : 'min-h-10 min-w-10 px-2'"
      class="inline-flex items-center justify-center rounded-md border text-xs transition"
      :style="
        isLoopActive
          ? 'border-color: var(--accent); background-color: var(--accent-soft); color: var(--accent);'
          : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);'
      "
      title="Repetir en bucle hasta parar"
    >
      <Repeat class="w-3.5 h-3.5" :stroke-width="1.5" />
    </button>
  </div>
</template>
