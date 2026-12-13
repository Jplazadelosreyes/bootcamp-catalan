<script setup>
import { Plus, Check } from 'lucide-vue-next'
import { useTheme } from '../composables/useTheme'
import { useProgress } from '../composables/useProgress'
import AudioButtons from './AudioButtons.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  examples: { type: Array, default: () => [] },
})

const { showPhonetics, showTranslations } = useTheme()
const { addToFsrs, isInFsrs } = useProgress()

function cardId(idx) {
  return `${props.unitId}-ex-${idx}`
}

function saveToFsrs(ex, idx) {
  addToFsrs({
    itemId: cardId(idx),
    unitId: props.unitId,
    category: 'example',
    prompt: ex.es,
    answer: ex.ca,
    accepted: [ex.ca],
    hint: ex.note || ex.context || '',
    speak: ex.speak || ex.ca,
    pron: ex.pron || '',
  })
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
    <article
      v-for="(ex, idx) in examples"
      :key="idx"
      class="editorial-card p-4 flex flex-col justify-between gap-3"
    >
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span
            v-if="ex.context"
            class="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider"
            style="background-color: var(--bg-subtle); color: var(--accent);"
          >
            {{ ex.context }}
          </span>
          <button
            type="button"
            @click="saveToFsrs(ex, idx)"
            class="min-h-7 px-2 rounded border text-[11px] font-medium inline-flex items-center gap-1 transition"
            :style="
              isInFsrs(cardId(idx))
                ? 'border-color: var(--success); color: var(--success); background-color: var(--success-soft);'
                : 'border-color: var(--border); color: var(--text-secondary); background-color: var(--bg-surface);'
            "
            title="Añadir esta frase a tu mazo de repaso FSRS"
          >
            <Check v-if="isInFsrs(cardId(idx))" class="w-3 h-3" :stroke-width="2" />
            <Plus v-else class="w-3 h-3" :stroke-width="1.5" />
            <span>{{ isInFsrs(cardId(idx)) ? 'En FSRS' : 'FSRS' }}</span>
          </button>
        </div>

        <p class="text-[15px] font-semibold leading-snug" style="color: var(--text-primary);">
          {{ ex.ca }}
        </p>
        <p v-if="showPhonetics && ex.pron" class="font-phonetic text-xs" style="color: var(--gold);">
          {{ ex.pron }}
        </p>
        <p v-if="showTranslations && ex.es" class="text-xs leading-relaxed" style="color: var(--text-secondary);">
          {{ ex.es }}
        </p>
        <p
          v-if="ex.note"
          class="text-[11px] pt-1 border-t leading-relaxed"
          style="border-color: var(--border); color: var(--text-secondary);"
        >
          {{ ex.note }}
        </p>
      </div>

      <div class="flex justify-end">
        <AudioButtons
          :text="ex.speak || ex.ca"
          :id-prefix="`ex-${unitId}-${idx}`"
          compact
          show-loop
        />
      </div>
    </article>
  </div>
</template>
