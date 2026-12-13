<script setup>
import { Play, Square, Turtle, Mic, MicOff, Trash2, Radio } from 'lucide-vue-next'
import { useSpeech } from '../composables/useSpeech'
import { useTheme } from '../composables/useTheme'
import { useRecorder } from '../composables/useRecorder'
import AudioButtons from './AudioButtons.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  speaking: { type: Object, required: true },
})

const {
  speakDialogue,
  stop,
  isSpeaking,
  activeId,
  activeDialogueIndex,
  shadowingState,
  defaultRate,
  slowRate,
} = useSpeech()
const { showPhonetics, showTranslations } = useTheme()
const {
  supported: recSupported,
  isRecording,
  audioUrl,
  error: recError,
  durationSec,
  startRecording,
  stopRecording,
  clearRecording,
} = useRecorder()

function playNormal() {
  speakDialogue(props.speaking.dialogue || [], {
    rate: defaultRate.value,
    id: `dlg-${props.unitId}-normal`,
  })
}

function playSlow() {
  speakDialogue(props.speaking.dialogue || [], {
    rate: slowRate.value,
    id: `dlg-${props.unitId}-slow`,
  })
}

function playShadowing() {
  speakDialogue(props.speaking.dialogue || [], {
    rate: slowRate.value,
    id: `dlg-${props.unitId}-shadow`,
    shadowing: true,
  })
}
</script>

<template>
  <div class="space-y-5">
    <section class="editorial-card p-5 space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="space-y-1">
          <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
            Diálogo a dos voces y Shadowing
          </h2>
          <p v-if="speaking.shadowingTips" class="text-xs leading-relaxed" style="color: var(--text-secondary);">
            {{ speaking.shadowingTips }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            @click="playNormal"
            class="min-h-10 px-3 rounded-md text-xs font-medium text-white inline-flex items-center gap-1.5"
            style="background-color: var(--accent);"
          >
            <Square v-if="activeId === `dlg-${unitId}-normal`" class="w-3.5 h-3.5" />
            <Play v-else class="w-3.5 h-3.5" />
            <span>{{ activeId === `dlg-${unitId}-normal` ? 'Parar' : `Escuchar (${Math.round(defaultRate * 100)}%)` }}</span>
          </button>

          <button
            type="button"
            @click="playSlow"
            class="min-h-10 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5"
            style="border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-primary);"
          >
            <Square v-if="activeId === `dlg-${unitId}-slow`" class="w-3.5 h-3.5" />
            <Turtle v-else class="w-3.5 h-3.5" />
            <span>Lento {{ Math.round(slowRate * 100) }}%</span>
          </button>

          <button
            type="button"
            @click="playShadowing"
            class="min-h-10 px-3 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5"
            :style="
              activeId === `dlg-${unitId}-shadow`
                ? 'border-color: var(--gold); background-color: var(--gold); color: #FFFFFF;'
                : 'border-color: var(--gold); background-color: var(--gold-soft); color: var(--text-primary);'
            "
          >
            <Square v-if="activeId === `dlg-${unitId}-shadow`" class="w-3.5 h-3.5" />
            <Radio v-else class="w-3.5 h-3.5" />
            <span>{{ activeId === `dlg-${unitId}-shadow` ? 'Detener Shadowing' : 'Modo Shadowing (con pausas)' }}</span>
          </button>
        </div>
      </div>

      <!-- Indicador activo de Shadowing -->
      <div
        v-if="shadowingState"
        class="p-3 rounded-md border flex items-center justify-between gap-3 text-xs"
        :style="
          shadowingState.phase === 'repeat'
            ? 'border-color: var(--gold); background-color: var(--gold-soft); color: var(--text-primary);'
            : 'border-color: var(--accent); background-color: var(--accent-soft); color: var(--text-primary);'
        "
      >
        <span class="font-semibold">
          {{
            shadowingState.phase === 'repeat'
              ? `Tu turno: repite en voz alta (${(shadowingState.remainingMs / 1000).toFixed(1)} s)`
              : 'Escucha con atención la entonación y las vocales neutras...'
          }}
        </span>
        <button type="button" @click="stop" class="underline font-medium">
          Parar
        </button>
      </div>

      <!-- Turnos del diálogo -->
      <div class="space-y-2.5">
        <div
          v-for="(turn, idx) in speaking.dialogue"
          :key="idx"
          class="p-3.5 rounded-lg border flex items-start justify-between gap-3 transition"
          :style="
            activeDialogueIndex === idx && String(activeId || '').startsWith(`dlg-${unitId}`)
              ? 'border-color: var(--accent); background-color: var(--accent-soft);'
              : 'border-color: var(--border); background-color: var(--bg-page);'
          "
        >
          <div class="space-y-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-[11px] font-semibold uppercase tracking-wider" style="color: var(--accent);">
                {{ turn.speaker }}
              </span>
              <span class="text-[10px]" style="color: var(--text-secondary);">
                {{ turn.gender === 'm' ? 'Enric' : 'Joana' }}
              </span>
            </div>
            <p class="text-[15px] font-medium leading-relaxed" style="color: var(--text-primary);">
              {{ turn.text }}
            </p>
            <p v-if="showPhonetics && turn.pron" class="font-phonetic text-xs" style="color: var(--gold);">
              {{ turn.pron }}
            </p>
            <p v-if="showTranslations && turn.es" class="text-xs" style="color: var(--text-secondary);">
              {{ turn.es }}
            </p>
          </div>

          <AudioButtons
            :text="turn.text"
            :id-prefix="`turn-${unitId}-${idx}`"
            :voice="turn.gender || ''"
            compact
            show-loop
          />
        </div>
      </div>

      <!-- Grabadora local de auto-comparación -->
      <div
        v-if="recSupported"
        class="pt-3 border-t flex flex-wrap items-center justify-between gap-3"
        style="border-color: var(--border);"
      >
        <div class="space-y-0.5">
          <p class="text-xs font-semibold" style="color: var(--text-primary);">
            Grabadora local de pronunciación (100% privada en tu navegador)
          </p>
          <p class="text-[11px]" style="color: var(--text-secondary);">
            Grábate leyendo una frase o turno y compárate enseguida con la voz nativa.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="!isRecording"
            type="button"
            @click="startRecording"
            class="min-h-10 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);"
          >
            <Mic class="w-4 h-4" :stroke-width="1.5" style="color: var(--accent);" />
            <span>Grabar mi voz</span>
          </button>
          <button
            v-else
            type="button"
            @click="stopRecording"
            class="min-h-10 px-3 rounded-md text-xs font-medium text-white inline-flex items-center gap-1.5"
            style="background-color: var(--error);"
          >
            <MicOff class="w-4 h-4" :stroke-width="1.5" />
            <span>Detener ({{ durationSec.toFixed(1) }} s)</span>
          </button>

          <audio v-if="audioUrl" :src="audioUrl" controls class="h-10 max-w-full" />

          <button
            v-if="audioUrl"
            type="button"
            @click="clearRecording"
            class="min-h-10 min-w-10 rounded-md border inline-flex items-center justify-center"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);"
            title="Borrar grabación"
          >
            <Trash2 class="w-4 h-4" :stroke-width="1.5" />
          </button>
        </div>

        <p v-if="recError" class="w-full text-xs" style="color: var(--error);">
          {{ recError }}
        </p>
      </div>
    </section>
  </div>
</template>
