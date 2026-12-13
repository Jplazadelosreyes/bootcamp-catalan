<script setup>
import { ref } from 'vue'
import { CheckCircle2, HelpCircle } from 'lucide-vue-next'
import { evaluateCatalanAnswer, useProgress } from '../composables/useProgress'
import CatalanKeypad from './CatalanKeypad.vue'
import AudioButtons from './AudioButtons.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  items: { type: Array, default: () => [] },
})

const { markItemSolved, isItemSolved, addToFsrs } = useProgress()

const inputs = ref({})
const status = ref({})
const activeId = ref(null)

function insertChar(ch) {
  if (!activeId.value) return
  inputs.value[activeId.value] = (inputs.value[activeId.value] || '') + ch
}

function correctedSentence(item) {
  return item.sentence.replace(item.wrongSegment, item.correction)
}

function check(item) {
  const accepted = item.accepted?.length ? item.accepted : [item.correction]
  const res = evaluateCatalanAnswer(inputs.value[item.id], [...accepted, correctedSentence(item)])
  status.value[item.id] = res.status

  if (res.status === 'exact' || res.status === 'almost') {
    markItemSolved(item.id, props.unitId)
  } else {
    addToFsrs({
      itemId: item.id,
      unitId: props.unitId,
      category: 'error_spotter',
      prompt: `Corrige el error en: «${item.sentence}»`,
      answer: correctedSentence(item),
      accepted: [item.correction, correctedSentence(item)],
      hint: item.explanation,
      speak: correctedSentence(item),
    })
  }
}

function reveal(item) {
  inputs.value[item.id] = item.correction
  status.value[item.id] = 'exact'
  addToFsrs({
    itemId: item.id,
    unitId: props.unitId,
    category: 'error_spotter',
    prompt: `Corrige el error en: «${item.sentence}»`,
    answer: correctedSentence(item),
    accepted: [item.correction, correctedSentence(item)],
    hint: item.explanation,
    speak: correctedSentence(item),
  })
}
</script>

<template>
  <div class="space-y-4">
    <CatalanKeypad @insert="insertChar" />

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      <div v-for="item in items" :key="item.id" class="editorial-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <p class="text-sm leading-relaxed" style="color: var(--text-primary);">
            <template v-for="(part, idx) in item.sentence.split(item.wrongSegment)" :key="idx">
              <span>{{ part }}</span>
              <mark
                v-if="idx === 0"
                class="px-1.5 py-0.5 rounded font-semibold"
                style="background-color: var(--error-soft); color: var(--error);"
              >
                {{ item.wrongSegment }}
              </mark>
            </template>
          </p>
          <CheckCircle2 v-if="isItemSolved(item.id)" class="w-4 h-4 shrink-0" style="color: var(--success);" />
        </div>

        <div class="flex flex-col sm:flex-row gap-2">
          <input
            v-model="inputs[item.id]"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="Escribe el segmento corregido..."
            @focus="activeId = item.id"
            @keyup.enter="check(item)"
            class="editorial-input flex-1"
            :class="{
              'is-success': status[item.id] === 'exact',
              'is-warning': status[item.id] === 'almost',
              'is-error': status[item.id] === 'wrong',
            }"
          />
          <div class="flex gap-1.5 shrink-0">
            <button
              type="button"
              @click="check(item)"
              class="min-h-11 px-3.5 rounded-md text-xs font-medium text-white"
              style="background-color: var(--accent);"
            >
              Comprobar
            </button>
            <button
              type="button"
              @click="reveal(item)"
              class="min-h-11 px-2.5 rounded-md border text-xs inline-flex items-center gap-1"
              style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);"
            >
              <HelpCircle class="w-3.5 h-3.5" :stroke-width="1.5" />
            </button>
          </div>
        </div>

        <div v-if="status[item.id]" class="space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <p v-if="status[item.id] === 'exact'" style="color: var(--success);">
              Bien corregido: <strong>{{ correctedSentence(item) }}</strong>
            </p>
            <p v-else-if="status[item.id] === 'almost'" style="color: var(--gold);">
              Casi exacto (cuida tilde/apóstrofe): <strong>{{ item.correction }}</strong>
            </p>
            <p v-else style="color: var(--error);">
              Todavía hay interferencia. Pista: {{ item.explanation }}
            </p>

            <AudioButtons
              v-if="status[item.id] === 'exact' || status[item.id] === 'almost'"
              :text="correctedSentence(item)"
              :id-prefix="`es-${item.id}`"
              compact
            />
          </div>
          <p v-if="status[item.id] !== 'wrong'" style="color: var(--text-secondary);">
            {{ item.explanation }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
