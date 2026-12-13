<script setup>
import { ref } from 'vue'
import { Eye, EyeOff, Plus, Check } from 'lucide-vue-next'
import { useProgress } from '../composables/useProgress'
import AudioButtons from './AudioButtons.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  traps: { type: Array, default: () => [] },
})

const quizMode = ref(false)
const revealed = ref({})
const { addToFsrs, isInFsrs } = useProgress()

function toggleReveal(idx) {
  revealed.value[idx] = !revealed.value[idx]
}

function cardId(idx) {
  return `${props.unitId}-trap-${idx}`
}

function saveTrap(trap, idx) {
  addToFsrs({
    itemId: cardId(idx),
    unitId: props.unitId,
    category: 'trap',
    prompt: `Corrige el castellanismo: «${trap.wrong}»`,
    answer: trap.correct,
    accepted: [trap.correct],
    hint: trap.explanation,
    speak: trap.speak || trap.correct,
  })
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex items-center justify-between gap-2">
      <p class="text-xs" style="color: var(--text-secondary);">
        Interferencias típicas desde el español. Activa el modo autoevaluación para tapar la forma catalana.
      </p>
      <button
        type="button"
        @click="quizMode = !quizMode; revealed = {}"
        class="shrink-0 min-h-9 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition"
        :style="
          quizMode
            ? 'border-color: var(--accent); background-color: var(--accent-soft); color: var(--accent);'
            : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);'
        "
      >
        <EyeOff v-if="quizMode" class="w-3.5 h-3.5" :stroke-width="1.5" />
        <Eye v-else class="w-3.5 h-3.5" :stroke-width="1.5" />
        <span>{{ quizMode ? 'Mostrar todo' : 'Autoevaluar' }}</span>
      </button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div v-for="(trap, idx) in traps" :key="idx" class="editorial-card p-4 space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="space-y-0.5">
            <span class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--error);">
              Interferencia del español
            </span>
            <p class="text-sm line-through opacity-80" style="color: var(--error);">
              {{ trap.wrong }}
            </p>
          </div>
          <button
            type="button"
            @click="saveTrap(trap, idx)"
            class="min-h-7 px-2 rounded border text-[11px] font-medium inline-flex items-center gap-1"
            :style="
              isInFsrs(cardId(idx))
                ? 'border-color: var(--success); color: var(--success); background-color: var(--success-soft);'
                : 'border-color: var(--border); color: var(--text-secondary); background-color: var(--bg-surface);'
            "
          >
            <Check v-if="isInFsrs(cardId(idx))" class="w-3 h-3" :stroke-width="2" />
            <Plus v-else class="w-3 h-3" :stroke-width="1.5" />
            <span>{{ isInFsrs(cardId(idx)) ? 'En FSRS' : 'FSRS' }}</span>
          </button>
        </div>

        <div
          v-if="!quizMode || revealed[idx]"
          class="pt-2 border-t space-y-2"
          style="border-color: var(--border);"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--success);">
                Catalán natural
              </span>
              <p class="text-sm font-semibold" style="color: var(--text-primary);">
                {{ trap.correct }}
              </p>
            </div>
            <AudioButtons
              v-if="trap.speak || trap.correct"
              :text="trap.speak || trap.correct"
              :id-prefix="`trap-${unitId}-${idx}`"
              compact
            />
          </div>
          <p class="text-xs leading-relaxed" style="color: var(--text-secondary);">
            {{ trap.explanation }}
          </p>
        </div>

        <button
          v-else
          type="button"
          @click="toggleReveal(idx)"
          class="w-full min-h-10 rounded-md border text-xs font-medium transition"
          style="border-color: var(--border); background-color: var(--bg-subtle); color: var(--accent);"
        >
          Revelar forma correcta
        </button>
      </div>
    </div>
  </div>
</template>
