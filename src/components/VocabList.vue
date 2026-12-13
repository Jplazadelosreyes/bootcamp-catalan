<script setup>
import { Plus, Check } from 'lucide-vue-next'
import { useTheme } from '../composables/useTheme'
import { useProgress } from '../composables/useProgress'
import AudioButtons from './AudioButtons.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  vocabulary: { type: Array, default: () => [] },
})

const { showPhonetics, showTranslations } = useTheme()
const { addToFsrs, isInFsrs } = useProgress()

function cardId(idx) {
  return `${props.unitId}-voc-${idx}`
}

function saveVocab(item, idx) {
  addToFsrs({
    itemId: cardId(idx),
    unitId: props.unitId,
    category: 'vocab',
    prompt: `${item.translation}${item.pos ? ` (${item.pos})` : ''}`,
    answer: item.term,
    accepted: [item.term],
    hint: item.example ? `Ej.: ${item.example}` : '',
    speak: item.speak || item.term,
    pron: item.pron || '',
  })
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
    <div
      v-for="(item, idx) in vocabulary"
      :key="idx"
      class="editorial-card p-3.5 flex flex-col justify-between gap-2.5"
    >
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 space-y-0.5">
          <div class="flex flex-wrap items-baseline gap-2">
            <span class="text-sm font-semibold" style="color: var(--text-primary);">
              {{ item.term }}
            </span>
            <span
              v-if="item.pos"
              class="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded"
              style="background-color: var(--bg-subtle); color: var(--text-secondary);"
            >
              {{ item.pos }}
            </span>
          </div>
          <p v-if="showPhonetics && item.pron" class="font-phonetic text-[11px]" style="color: var(--gold);">
            {{ item.pron }}
          </p>
          <p v-if="showTranslations" class="text-xs font-medium" style="color: var(--accent);">
            {{ item.translation }}
          </p>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <AudioButtons
            :text="item.speak || item.term"
            :id-prefix="`voc-${unitId}-${idx}`"
            compact
          />
          <button
            type="button"
            @click="saveVocab(item, idx)"
            class="min-h-9 px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1"
            :style="
              isInFsrs(cardId(idx))
                ? 'border-color: var(--success); color: var(--success); background-color: var(--success-soft);'
                : 'border-color: var(--border); color: var(--text-secondary); background-color: var(--bg-surface);'
            "
            title="Enviar palabra a repaso FSRS"
          >
            <Check v-if="isInFsrs(cardId(idx))" class="w-3.5 h-3.5" :stroke-width="2" />
            <Plus v-else class="w-3.5 h-3.5" :stroke-width="1.5" />
          </button>
        </div>
      </div>

      <div
        v-if="item.example"
        class="pt-2 border-t flex items-start justify-between gap-2"
        style="border-color: var(--border);"
      >
        <div class="space-y-0.5 min-w-0">
          <p class="text-xs leading-relaxed" style="color: var(--text-primary);">
            {{ item.example }}
          </p>
          <p v-if="showTranslations && item.exampleEs" class="text-[11px]" style="color: var(--text-secondary);">
            {{ item.exampleEs }}
          </p>
        </div>
        <AudioButtons
          :text="item.speakExample || item.example"
          :id-prefix="`vocex-${unitId}-${idx}`"
          compact
        />
      </div>
    </div>
  </div>
</template>
