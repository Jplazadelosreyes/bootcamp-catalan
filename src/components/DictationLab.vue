<script setup>
import { ref } from 'vue'
import { Volume2, Turtle, CheckCircle2, HelpCircle } from 'lucide-vue-next'
import { useSpeech } from '../composables/useSpeech'
import { evaluateCatalanAnswer, computeWordDiff, useProgress } from '../composables/useProgress'
import CatalanKeypad from './CatalanKeypad.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  items: { type: Array, default: () => [] },
})

const { speak, isSpeaking, activeId } = useSpeech()
const { markItemSolved, isItemSolved, addToFsrs } = useProgress()

const inputs = ref({})
const status = ref({})
const diffs = ref({})
const activeInputId = ref(null)

const dictationSpeeds = [0.4, 0.5, 0.7, 1.0]

function insertChar(ch) {
  if (!activeInputId.value) return
  inputs.value[activeInputId.value] = (inputs.value[activeInputId.value] || '') + ch
}

function playAt(item, rate) {
  speak(item.audioText, { rate, id: `dict-${item.id}-${rate}` })
}

function check(item) {
  const accepted = item.accepted?.length ? item.accepted : [item.audioText]
  const res = evaluateCatalanAnswer(inputs.value[item.id], [...accepted, item.audioText])
  status.value[item.id] = res.status

  if (res.status === 'exact' || res.status === 'almost') {
    markItemSolved(item.id, props.unitId)
    diffs.value[item.id] = null
  } else {
    diffs.value[item.id] = computeWordDiff(inputs.value[item.id], item.audioText)
    addToFsrs({
      itemId: item.id,
      unitId: props.unitId,
      category: 'dictation',
      prompt: `Dictado (${item.es || item.hint || 'escucha y escribe'})`,
      answer: item.audioText,
      accepted,
      hint: item.hint || item.es || '',
      speak: item.audioText,
    })
  }
}

function reveal(item) {
  inputs.value[item.id] = item.audioText
  status.value[item.id] = 'exact'
  diffs.value[item.id] = null
  addToFsrs({
    itemId: item.id,
    unitId: props.unitId,
    category: 'dictation',
    prompt: `Dictado (${item.es || item.hint || 'escucha y escribe'})`,
    answer: item.audioText,
    accepted: item.accepted?.length ? item.accepted : [item.audioText],
    hint: item.hint || item.es || '',
    speak: item.audioText,
  })
}
</script>

<template>
  <div class="space-y-4">
    <CatalanKeypad @insert="insertChar" />

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      <div v-for="item in items" :key="item.id" class="editorial-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="spd in dictationSpeeds"
              :key="spd"
              type="button"
              @click="playAt(item, spd)"
              class="min-h-10 px-2.5 rounded-md border text-xs font-semibold tabular-nums inline-flex items-center gap-1 transition"
              :class="{ 'audio-playing': isSpeaking && activeId === `dict-${item.id}-${spd}` }"
              :style="
                spd === 1.0
                  ? 'background-color: var(--accent); border-color: var(--accent); color: #FFFFFF;'
                  : spd <= 0.5
                    ? 'background-color: var(--gold-soft); border-color: var(--gold); color: var(--text-primary);'
                    : 'background-color: var(--bg-subtle); border-color: var(--border); color: var(--text-primary);'
              "
            >
              <Turtle v-if="spd <= 0.5" class="w-3.5 h-3.5" :stroke-width="1.5" />
              <Volume2 v-else class="w-3.5 h-3.5" :stroke-width="1.5" />
              <span>{{ Math.round(spd * 100) }}%</span>
            </button>
          </div>

          <CheckCircle2 v-if="isItemSolved(item.id)" class="w-4 h-4 shrink-0" style="color: var(--success);" />
        </div>

        <p v-if="item.hint" class="text-xs" style="color: var(--text-secondary);">
          Contexto: {{ item.hint }}
        </p>

        <div class="flex flex-col sm:flex-row gap-2">
          <input
            v-model="inputs[item.id]"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="Escribe exactamente lo que oyes..."
            @focus="activeInputId = item.id"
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

        <div v-if="status[item.id]" class="text-xs space-y-1">
          <p v-if="status[item.id] === 'exact'" style="color: var(--success);">
            Perfecto: <strong>{{ item.audioText }}</strong>
            <span v-if="item.es" style="color: var(--text-secondary);"> — {{ item.es }}</span>
          </p>
          <p v-else-if="status[item.id] === 'almost'" style="color: var(--gold);">
            Muy bien de oído (revisa acento/apóstrofe): <strong>{{ item.audioText }}</strong>
          </p>
          <div v-else style="color: var(--error);" class="space-y-1">
            <p>Prueba escucharlo al 50% o 40% para distinguir cada sílaba.</p>
            <p v-if="diffs[item.id]?.missing?.length">
              Faltan: <strong>{{ diffs[item.id].missing.join(', ') }}</strong>
            </p>
            <p v-if="diffs[item.id]?.extra?.length">
              Sobran: <strong>{{ diffs[item.id].extra.join(', ') }}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
