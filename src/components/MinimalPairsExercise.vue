<script setup>
import { ref } from 'vue'
import { Volume2, Turtle, CheckCircle2, XCircle } from 'lucide-vue-next'
import { useSpeech } from '../composables/useSpeech'
import { useProgress } from '../composables/useProgress'

const props = defineProps({
  unitId: { type: String, required: true },
  items: { type: Array, default: () => [] },
})

const { speak, speakSlow, isSpeaking, activeId, slowRate } = useSpeech()
const { markItemSolved, isItemSolved, addToFsrs } = useProgress()

const selected = ref({})

function playTarget(item, slow = false) {
  const target = item.pair[item.targetIndex]
  const id = `mp-target-${item.id}-${slow ? 's' : 'n'}`
  if (slow) {
    speakSlow(target.speak || target.text, id)
  } else {
    speak(target.speak || target.text, { id })
  }
}

function choose(item, idx) {
  selected.value[item.id] = idx
  const target = item.pair[item.targetIndex]
  if (idx === item.targetIndex) {
    markItemSolved(item.id, props.unitId)
  } else {
    addToFsrs({
      itemId: item.id,
      unitId: props.unitId,
      category: 'phonetics',
      prompt: `Par mínimo (${item.pair[0].text} vs ${item.pair[1].text}): ¿qué significa «${target.text}»?`,
      answer: `${target.text} — ${target.meaning}`,
      accepted: [target.text],
      hint: item.explanation,
      speak: target.speak || target.text,
      pron: target.pron || '',
    })
  }
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
    <div v-for="item in items" :key="item.id" class="editorial-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <p class="text-xs font-medium" style="color: var(--text-secondary);">
          {{ item.instruction || 'Escucha y elige qué palabra catalana has oído' }}
        </p>
        <CheckCircle2
          v-if="isItemSolved(item.id)"
          class="w-4 h-4 shrink-0"
          :stroke-width="1.5"
          style="color: var(--success);"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="playTarget(item, false)"
          class="min-h-11 px-3.5 rounded-md text-xs font-medium text-white inline-flex items-center gap-1.5"
          :class="{ 'audio-playing': isSpeaking && activeId === `mp-target-${item.id}-n` }"
          style="background-color: var(--accent);"
        >
          <Volume2 class="w-4 h-4" :stroke-width="1.5" />
          <span>Escuchar sonido</span>
        </button>

        <button
          type="button"
          @click="playTarget(item, true)"
          class="min-h-11 px-3 rounded-md border text-xs font-semibold tabular-nums inline-flex items-center gap-1.5"
          :class="{ 'audio-playing': isSpeaking && activeId === `mp-target-${item.id}-s` }"
          style="border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-primary);"
        >
          <Turtle class="w-4 h-4" :stroke-width="1.5" />
          <span>Lento {{ Math.round(slowRate * 100) }}%</span>
        </button>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="(opt, oIdx) in item.pair"
          :key="oIdx"
          type="button"
          @click="choose(item, oIdx)"
          class="p-3 rounded-md border text-left transition space-y-1"
          :style="
            selected[item.id] === oIdx
              ? oIdx === item.targetIndex
                ? 'border-color: var(--success); background-color: var(--success-soft);'
                : 'border-color: var(--error); background-color: var(--error-soft);'
              : 'border-color: var(--border); background-color: var(--bg-surface);'
          "
        >
          <div class="flex items-center justify-between gap-1">
            <span class="text-base font-semibold" style="color: var(--text-primary);">
              {{ opt.text }}
            </span>
            <CheckCircle2
              v-if="selected[item.id] !== undefined && oIdx === item.targetIndex"
              class="w-4 h-4 shrink-0"
              style="color: var(--success);"
            />
            <XCircle
              v-else-if="selected[item.id] === oIdx && oIdx !== item.targetIndex"
              class="w-4 h-4 shrink-0"
              style="color: var(--error);"
            />
          </div>
          <p class="font-phonetic text-[11px]" style="color: var(--gold);">
            {{ opt.pron }}
          </p>
          <p class="text-xs" style="color: var(--text-secondary);">
            {{ opt.meaning }}
          </p>
        </button>
      </div>

      <!-- Tras responder, permite comparar ambos audios lado a lado -->
      <div
        v-if="selected[item.id] !== undefined"
        class="pt-2 border-t space-y-2"
        style="border-color: var(--border);"
      >
        <p class="text-xs leading-relaxed" style="color: var(--text-secondary);">
          {{ item.explanation }}
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="(opt, oIdx) in item.pair"
            :key="`cmp-${oIdx}`"
            type="button"
            @click="speakSlow(opt.speak || opt.text, `mp-cmp-${item.id}-${oIdx}`)"
            class="min-h-9 px-2.5 rounded border text-xs inline-flex items-center gap-1"
            style="border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-primary);"
          >
            <Volume2 class="w-3.5 h-3.5" :stroke-width="1.5" style="color: var(--accent);" />
            <span>Comparar «{{ opt.text }}»</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
