<script setup>
import { ref } from 'vue'
import { CheckCircle2, HelpCircle } from 'lucide-vue-next'
import { evaluateCatalanAnswer, computeWordDiff, useProgress } from '../composables/useProgress'
import CatalanKeypad from './CatalanKeypad.vue'
import AudioButtons from './AudioButtons.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  items: { type: Array, default: () => [] },
})

const { markItemSolved, isItemSolved, addToFsrs } = useProgress()

const inputs = ref({})
const status = ref({})
const matched = ref({})
const diffs = ref({})
const activeId = ref(null)

function insertChar(ch) {
  if (!activeId.value) return
  inputs.value[activeId.value] = (inputs.value[activeId.value] || '') + ch
}

function check(item) {
  const res = evaluateCatalanAnswer(inputs.value[item.id], item.accepted)
  status.value[item.id] = res.status
  matched.value[item.id] = res.matched || item.accepted[0]

  if (res.status === 'exact' || res.status === 'almost') {
    markItemSolved(item.id, props.unitId)
    diffs.value[item.id] = null
  } else {
    diffs.value[item.id] = computeWordDiff(inputs.value[item.id], item.accepted[0])
    addToFsrs({
      itemId: item.id,
      unitId: props.unitId,
      category: 'translation',
      prompt: item.es,
      answer: item.accepted[0],
      accepted: item.accepted,
      hint: item.hint || '',
      speak: item.speak || item.accepted[0],
    })
  }
}

function reveal(item) {
  inputs.value[item.id] = item.accepted[0]
  status.value[item.id] = 'exact'
  matched.value[item.id] = item.accepted[0]
  diffs.value[item.id] = null
  addToFsrs({
    itemId: item.id,
    unitId: props.unitId,
    category: 'translation',
    prompt: item.es,
    answer: item.accepted[0],
    accepted: item.accepted,
    hint: item.hint || '',
    speak: item.speak || item.accepted[0],
  })
}
</script>

<template>
  <div class="space-y-4">
    <CatalanKeypad @insert="insertChar" />

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      <div v-for="item in items" :key="item.id" class="editorial-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--text-secondary);">
              Español → Català
            </span>
            <p class="text-sm font-semibold mt-0.5" style="color: var(--text-primary);">
              {{ item.es }}
            </p>
          </div>
          <CheckCircle2 v-if="isItemSolved(item.id)" class="w-4 h-4 shrink-0" style="color: var(--success);" />
        </div>

        <div class="flex flex-col sm:flex-row gap-2">
          <input
            v-model="inputs[item.id]"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="Traduce al catalán..."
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

        <div v-if="status[item.id]" class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p v-if="status[item.id] === 'exact'" style="color: var(--success);">
            Excelente: <strong>{{ matched[item.id] }}</strong>
          </p>
          <p v-else-if="status[item.id] === 'almost'" style="color: var(--gold);">
            Casi exacto (fíjate en acentos/apóstrofes): <strong>{{ matched[item.id] }}</strong>
          </p>
          <div v-else style="color: var(--error);" class="space-y-0.5">
            <p v-if="item.hint">Pista: {{ item.hint }}</p>
            <p v-if="diffs[item.id]?.missing?.length">
              Faltan: <strong>{{ diffs[item.id].missing.join(', ') }}</strong>
            </p>
            <p v-if="diffs[item.id]?.extra?.length">
              Sobran: <strong>{{ diffs[item.id].extra.join(', ') }}</strong>
            </p>
          </div>

          <AudioButtons
            v-if="status[item.id] === 'exact' || status[item.id] === 'almost'"
            :text="item.speak || matched[item.id]"
            :id-prefix="`rt-${item.id}`"
            compact
          />
        </div>
      </div>
    </div>
  </div>
</template>
