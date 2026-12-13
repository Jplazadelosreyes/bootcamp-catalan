<script setup>
import { ref } from 'vue'
import { RotateCcw, CheckCircle2, HelpCircle } from 'lucide-vue-next'
import { evaluateCatalanAnswer, useProgress } from '../composables/useProgress'
import AudioButtons from './AudioButtons.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  items: { type: Array, default: () => [] },
})

const { markItemSolved, isItemSolved, addToFsrs } = useProgress()

const selectedIndices = ref({})
const status = ref({})

function getSelected(id) {
  return selectedIndices.value[id] || []
}

function builtSentence(item) {
  const idxs = getSelected(item.id)
  return idxs
    .map((i) => item.tiles[i])
    .join(' ')
    .replace(/\s+([.,?!])/g, '$1')
    .replace(/(l'|d'|m'|t'|s'|n')\s+/gi, '$1')
}

function toggleTile(item, tileIdx) {
  const cur = [...getSelected(item.id)]
  const pos = cur.indexOf(tileIdx)
  if (pos === -1) cur.push(tileIdx)
  else cur.splice(pos, 1)
  selectedIndices.value[item.id] = cur
  status.value[item.id] = null
}

function clear(item) {
  selectedIndices.value[item.id] = []
  status.value[item.id] = null
}

function check(item) {
  const sentence = builtSentence(item)
  const accepted = item.accepted?.length ? item.accepted : [item.answer]
  const res = evaluateCatalanAnswer(sentence, accepted)
  status.value[item.id] = res.status

  if (res.status === 'exact' || res.status === 'almost') {
    markItemSolved(item.id, props.unitId)
  } else {
    addToFsrs({
      itemId: item.id,
      unitId: props.unitId,
      category: 'word_tiles',
      prompt: `Construye en catalán: ${item.prompt}`,
      answer: item.answer,
      accepted,
      hint: 'Repasa el orden natural de la frase catalana.',
      speak: item.speak || item.answer,
    })
  }
}

function reveal(item) {
  status.value[item.id] = 'revealed'
  addToFsrs({
    itemId: item.id,
    unitId: props.unitId,
    category: 'word_tiles',
    prompt: `Construye en catalán: ${item.prompt}`,
    answer: item.answer,
    accepted: [item.answer],
    speak: item.speak || item.answer,
  })
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
    <div v-for="item in items" :key="item.id" class="editorial-card p-4 space-y-3">
      <div class="flex items-start justify-between gap-2">
        <p class="text-sm font-medium" style="color: var(--text-primary);">
          {{ item.prompt }}
        </p>
        <CheckCircle2 v-if="isItemSolved(item.id)" class="w-4 h-4 shrink-0" style="color: var(--success);" />
      </div>

      <!-- Zona de construcción -->
      <div
        class="min-h-14 p-2.5 rounded-md border flex flex-wrap items-center gap-1.5"
        :style="
          status[item.id] === 'exact' || status[item.id] === 'almost'
            ? 'border-color: var(--success); background-color: var(--success-soft);'
            : status[item.id] === 'wrong'
              ? 'border-color: var(--error); background-color: var(--error-soft);'
              : 'border-color: var(--border); background-color: var(--bg-page);'
        "
      >
        <span v-if="!getSelected(item.id).length" class="text-xs px-1" style="color: var(--text-secondary);">
          Toca las fichas en orden para formar la frase...
        </span>
        <button
          v-for="idx in getSelected(item.id)"
          :key="`sel-${idx}`"
          type="button"
          @click="toggleTile(item, idx)"
          class="min-h-10 px-3 rounded-md border text-sm font-medium"
          style="border-color: var(--accent); background-color: var(--bg-surface); color: var(--text-primary);"
        >
          {{ item.tiles[idx] }}
        </button>
      </div>

      <!-- Banco de fichas -->
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="(tile, tIdx) in item.tiles"
          :key="tIdx"
          type="button"
          :disabled="getSelected(item.id).includes(tIdx)"
          @click="toggleTile(item, tIdx)"
          class="min-h-11 px-3 rounded-md border text-sm font-medium transition"
          style="border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-primary);"
        >
          {{ tile }}
        </button>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            @click="check(item)"
            :disabled="!getSelected(item.id).length"
            class="min-h-10 px-3.5 rounded-md text-xs font-medium text-white"
            style="background-color: var(--accent);"
          >
            Comprobar
          </button>
          <button
            type="button"
            @click="clear(item)"
            class="min-h-10 px-2.5 rounded-md border text-xs inline-flex items-center gap-1"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);"
          >
            <RotateCcw class="w-3.5 h-3.5" :stroke-width="1.5" />
          </button>
          <button
            type="button"
            @click="reveal(item)"
            class="min-h-10 px-2.5 rounded-md border text-xs inline-flex items-center gap-1"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);"
          >
            <HelpCircle class="w-3.5 h-3.5" :stroke-width="1.5" />
            <span>Solución</span>
          </button>
        </div>

        <AudioButtons
          v-if="status[item.id] === 'exact' || status[item.id] === 'almost' || status[item.id] === 'revealed'"
          :text="item.speak || item.answer"
          :id-prefix="`wt-${item.id}`"
          compact
        />
      </div>

      <p v-if="status[item.id] === 'exact' || status[item.id] === 'almost'" class="text-xs font-medium" style="color: var(--success);">
        Correcto: {{ item.answer }}
      </p>
      <p v-else-if="status[item.id] === 'revealed'" class="text-xs" style="color: var(--text-secondary);">
        Solución: <strong style="color: var(--text-primary);">{{ item.answer }}</strong>
      </p>
      <p v-else-if="status[item.id] === 'wrong'" class="text-xs" style="color: var(--error);">
        El orden no encaja todavía. Revisa la posición del verbo o pronombre.
      </p>
    </div>
  </div>
</template>
