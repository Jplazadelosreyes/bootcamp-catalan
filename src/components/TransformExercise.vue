<script setup>
import { ref } from 'vue'
import { CheckCircle2, HelpCircle, ArrowRight } from 'lucide-vue-next'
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
const diffs = ref({})
const activeId = ref(null)

function insertChar(ch) {
  if (!activeId.value) return
  inputs.value[activeId.value] = (inputs.value[activeId.value] || '') + ch
}

function check(item) {
  const accepted = item.accepted?.length ? item.accepted : [item.target]
  const res = evaluateCatalanAnswer(inputs.value[item.id], accepted)
  status.value[item.id] = res.status

  if (res.status === 'exact' || res.status === 'almost') {
    markItemSolved(item.id, props.unitId)
    diffs.value[item.id] = null
  } else {
    diffs.value[item.id] = computeWordDiff(inputs.value[item.id], item.target)
    addToFsrs({
      itemId: item.id,
      unitId: props.unitId,
      category: 'transform',
      prompt: `${item.instruction}: «${item.source}»`,
      answer: item.target,
      accepted,
      hint: item.hint || '',
      speak: item.speak || item.target,
    })
  }
}

function reveal(item) {
  inputs.value[item.id] = item.target
  status.value[item.id] = 'exact'
  diffs.value[item.id] = null
  addToFsrs({
    itemId: item.id,
    unitId: props.unitId,
    category: 'transform',
    prompt: `${item.instruction}: «${item.source}»`,
    answer: item.target,
    accepted: item.accepted?.length ? item.accepted : [item.target],
    hint: item.hint || '',
    speak: item.speak || item.target,
  })
}
</script>

<template>
  <div class="space-y-4">
    <CatalanKeypad @insert="insertChar" />

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      <div v-for="item in items" :key="item.id" class="editorial-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div class="space-y-1">
            <span class="text-[11px] font-semibold uppercase tracking-wider" style="color: var(--accent);">
              {{ item.instruction }}
            </span>
            <p class="text-sm font-medium flex items-center gap-1.5" style="color: var(--text-primary);">
              <ArrowRight class="w-3.5 h-3.5 shrink-0" style="color: var(--text-secondary);" />
              <span>{{ item.source }}</span>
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
            placeholder="Escribe la transformación..."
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

        <div v-if="status[item.id]" class="space-y-1.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <p v-if="status[item.id] === 'exact'" style="color: var(--success);">
              Exacto: <strong>{{ item.target }}</strong>
            </p>
            <p v-else-if="status[item.id] === 'almost'" style="color: var(--gold);">
              Casi exacto (detalle de tilde/apóstrofe): <strong>{{ item.target }}</strong>
            </p>
            <div v-else class="space-y-1" style="color: var(--error);">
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
              :text="item.speak || item.target"
              :id-prefix="`tr-${item.id}`"
              compact
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
