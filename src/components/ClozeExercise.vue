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
const status = ref({}) // 'exact' | 'almost' | 'wrong'
const matchedAns = ref({})
const activeKey = ref(null)

function keyOf(itemId, lineIdx) {
  return `${itemId}-l${lineIdx}`
}

function insertChar(ch) {
  if (!activeKey.value) return
  inputs.value[activeKey.value] = (inputs.value[activeKey.value] || '') + ch
}

function checkLine(item, line, lineIdx) {
  const k = keyOf(item.id, lineIdx)
  const accepted = line.accepted?.length ? line.accepted : [line.answer]
  const res = evaluateCatalanAnswer(inputs.value[k], accepted)
  status.value[k] = res.status
  matchedAns.value[k] = res.matched || line.answer

  if (res.status === 'exact' || res.status === 'almost') {
    markItemSolved(k, props.unitId)
  } else {
    addToFsrs({
      itemId: k,
      unitId: props.unitId,
      category: 'cloze',
      prompt: `Completa: ${line.text}`,
      answer: line.answer,
      accepted,
      hint: line.hint || item.context,
      speak: line.text.replace('___', line.answer),
    })
  }
}

function revealLine(item, line, lineIdx) {
  const k = keyOf(item.id, lineIdx)
  inputs.value[k] = line.answer
  status.value[k] = 'exact'
  matchedAns.value[k] = line.answer
  addToFsrs({
    itemId: k,
    unitId: props.unitId,
    category: 'cloze',
    prompt: `Completa: ${line.text}`,
    answer: line.answer,
    accepted: line.accepted?.length ? line.accepted : [line.answer],
    hint: line.hint || item.context,
    speak: line.text.replace('___', line.answer),
  })
}
</script>

<template>
  <div class="space-y-4">
    <CatalanKeypad @insert="insertChar" />

    <div v-for="item in items" :key="item.id" class="editorial-card p-4 space-y-3.5">
      <div class="text-xs font-medium pb-2 border-b" style="border-color: var(--border); color: var(--text-secondary);">
        Contexto: {{ item.context }}
      </div>

      <div class="space-y-3">
        <div
          v-for="(line, lIdx) in item.lines"
          :key="lIdx"
          class="editorial-subtle p-3.5 space-y-2.5"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="text-[11px] font-semibold uppercase tracking-wider" style="color: var(--accent);">
                {{ line.speaker }}
              </span>
              <p class="text-sm leading-relaxed mt-0.5" style="color: var(--text-primary);">
                {{ line.text }}
              </p>
            </div>
            <CheckCircle2
              v-if="isItemSolved(keyOf(item.id, lIdx))"
              class="w-4 h-4 shrink-0"
              style="color: var(--success);"
            />
          </div>

          <div class="flex flex-col sm:flex-row gap-2">
            <input
              v-model="inputs[keyOf(item.id, lIdx)]"
              type="text"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              placeholder="Escribe el hueco en catalán..."
              @focus="activeKey = keyOf(item.id, lIdx)"
              @keyup.enter="checkLine(item, line, lIdx)"
              class="editorial-input flex-1"
              :class="{
                'is-success': status[keyOf(item.id, lIdx)] === 'exact',
                'is-warning': status[keyOf(item.id, lIdx)] === 'almost',
                'is-error': status[keyOf(item.id, lIdx)] === 'wrong',
              }"
            />
            <div class="flex gap-1.5 shrink-0">
              <button
                type="button"
                @click="checkLine(item, line, lIdx)"
                class="min-h-11 px-4 rounded-md text-xs font-medium text-white"
                style="background-color: var(--accent);"
              >
                Comprobar
              </button>
              <button
                type="button"
                @click="revealLine(item, line, lIdx)"
                class="min-h-11 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1"
                style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);"
                title="Ver solución"
              >
                <HelpCircle class="w-3.5 h-3.5" :stroke-width="1.5" />
                <span>Solución</span>
              </button>
            </div>
          </div>

          <div v-if="status[keyOf(item.id, lIdx)]" class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p v-if="status[keyOf(item.id, lIdx)] === 'exact'" style="color: var(--success);">
              Exacto: <strong>{{ line.text.replace('___', line.answer) }}</strong>
            </p>
            <p v-else-if="status[keyOf(item.id, lIdx)] === 'almost'" style="color: var(--gold);">
              Casi exacto (revisa tilde/apóstrofe/l·l): <strong>{{ matchedAns[keyOf(item.id, lIdx)] }}</strong>
            </p>
            <p v-else style="color: var(--error);">
              No encaja todavía. {{ line.hint ? `Pista: ${line.hint}` : 'Inténtalo de nuevo o pulsa Solución.' }}
            </p>

            <AudioButtons
              v-if="status[keyOf(item.id, lIdx)] === 'exact' || status[keyOf(item.id, lIdx)] === 'almost'"
              :text="line.text.replace('___', line.answer)"
              :id-prefix="`cloze-${item.id}-${lIdx}`"
              :voice="line.gender || ''"
              compact
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
