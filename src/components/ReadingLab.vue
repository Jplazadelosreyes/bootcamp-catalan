<script setup>
import { ref, computed } from 'vue'
import { Play, Square, Turtle, Eye, EyeOff, BookOpen, CheckCircle2, XCircle } from 'lucide-vue-next'
import { useSpeech } from '../composables/useSpeech'
import { useProgress } from '../composables/useProgress'
import AudioButtons from './AudioButtons.vue'

const props = defineProps({
  unitId: { type: String, required: true },
  reading: { type: Object, required: true },
})

const { speakDialogue, stop, isSpeaking, activeId, activeDialogueIndex, defaultRate, slowRate } = useSpeech()
const { markItemSolved, isItemSolved } = useProgress()

const showEs = ref(false)
const selectedGloss = ref(props.reading?.glossary?.[0] || null)
const answers = ref({})

const paragraphsAsLines = computed(() =>
  (props.reading?.paragraphs || []).map((p) => ({
    text: p.ca,
    speak: p.speak || p.ca,
    gender: 'f',
  }))
)

function playAll(rate) {
  const id = `reading-${props.unitId}-${rate}`
  if (isSpeaking.value && activeId.value === id) {
    stop()
    return
  }
  speakDialogue(paragraphsAsLines.value, { rate, id })
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Segmenta cada párrafo para hacer clicables las palabras del glosario
function segmentParagraph(text) {
  const glossary = props.reading?.glossary || []
  if (!glossary.length) return [{ text, gloss: null }]
  const sorted = [...glossary].sort((a, b) => b.word.length - a.word.length)
  const pattern = new RegExp(`(${sorted.map((g) => escapeRegExp(g.word)).join('|')})`, 'gi')
  const parts = String(text || '').split(pattern)
  return parts
    .filter((p) => p !== '')
    .map((part) => {
      const found = sorted.find((g) => g.word.toLowerCase() === part.toLowerCase())
      return { text: part, gloss: found || null }
    })
}

function selectOption(q, idx) {
  answers.value[q.id] = idx
  if (idx === q.correctIndex) {
    markItemSolved(q.id, props.unitId)
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Cabecera y controles de lectura -->
    <section class="editorial-card p-5 space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="space-y-1">
          <span
            class="text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1"
            style="color: var(--accent);"
          >
            <BookOpen class="w-3.5 h-3.5" :stroke-width="1.5" />
            Input comprensible · {{ reading.context }}
          </span>
          <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
            {{ reading.title }}
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            @click="playAll(defaultRate)"
            class="min-h-10 px-3 rounded-md text-xs font-medium text-white inline-flex items-center gap-1.5"
            style="background-color: var(--accent);"
          >
            <Square v-if="activeId === `reading-${unitId}-${defaultRate}`" class="w-3.5 h-3.5" :stroke-width="1.5" />
            <Play v-else class="w-3.5 h-3.5" :stroke-width="1.5" />
            <span>{{ activeId === `reading-${unitId}-${defaultRate}` ? 'Detener' : `Escuchar (${Math.round(defaultRate * 100)}%)` }}</span>
          </button>

          <button
            type="button"
            @click="playAll(slowRate)"
            class="min-h-10 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5"
            style="border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-primary);"
          >
            <Square v-if="activeId === `reading-${unitId}-${slowRate}`" class="w-3.5 h-3.5" :stroke-width="1.5" />
            <Turtle v-else class="w-3.5 h-3.5" :stroke-width="1.5" />
            <span>Lento ({{ Math.round(slowRate * 100) }}%)</span>
          </button>

          <button
            type="button"
            @click="showEs = !showEs"
            class="min-h-10 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);"
          >
            <EyeOff v-if="showEs" class="w-3.5 h-3.5" :stroke-width="1.5" />
            <Eye v-else class="w-3.5 h-3.5" :stroke-width="1.5" />
            <span>{{ showEs ? 'Ocultar español' : 'Ver traducción' }}</span>
          </button>
        </div>
      </div>

      <!-- Vista dividida en desktop: lectura izquierda + glosario contextual derecha -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2">
        <div class="lg:col-span-2 space-y-4">
          <div
            v-for="(para, pIdx) in reading.paragraphs"
            :key="pIdx"
            class="p-4 rounded-lg border transition space-y-2"
            :style="
              activeDialogueIndex === pIdx && String(activeId || '').startsWith(`reading-${unitId}`)
                ? 'border-color: var(--accent); background-color: var(--accent-soft);'
                : 'border-color: var(--border); background-color: var(--bg-page);'
            "
          >
            <div class="flex items-start justify-between gap-3">
              <p class="font-editorial text-[17px] leading-relaxed" style="color: var(--text-primary);">
                <template v-for="(seg, sIdx) in segmentParagraph(para.ca)" :key="sIdx">
                  <button
                    v-if="seg.gloss"
                    type="button"
                    @click="selectedGloss = seg.gloss"
                    class="inline font-editorial underline decoration-dotted underline-offset-4 px-0.5 rounded transition"
                    :style="
                      selectedGloss?.word === seg.gloss.word
                        ? 'background-color: var(--gold-soft); color: var(--accent);'
                        : 'color: var(--accent);'
                    "
                  >
                    {{ seg.text }}
                  </button>
                  <span v-else>{{ seg.text }}</span>
                </template>
              </p>
              <AudioButtons
                :text="para.speak || para.ca"
                :id-prefix="`readp-${unitId}-${pIdx}`"
                compact
              />
            </div>

            <p v-if="showEs" class="text-xs leading-relaxed pt-2 border-t" style="border-color: var(--border); color: var(--text-secondary);">
              {{ para.es }}
            </p>
          </div>
        </div>

        <!-- Panel de glosario interactivo -->
        <aside class="space-y-3">
          <div class="editorial-subtle p-4 space-y-2.5 lg:sticky lg:top-20">
            <p class="text-[11px] font-semibold uppercase tracking-wider" style="color: var(--text-secondary);">
              Toca cualquier palabra subrayada
            </p>

            <div
              v-if="selectedGloss"
              class="editorial-card p-3.5 space-y-2"
            >
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h3 class="text-base font-semibold" style="color: var(--accent);">
                    {{ selectedGloss.word }}
                  </h3>
                  <p class="text-sm font-medium" style="color: var(--text-primary);">
                    {{ selectedGloss.meaning }}
                  </p>
                </div>
                <AudioButtons
                  :text="selectedGloss.word"
                  :id-prefix="`gloss-${unitId}-${selectedGloss.word}`"
                  compact
                />
              </div>
              <p v-if="selectedGloss.note" class="text-xs leading-relaxed" style="color: var(--text-secondary);">
                {{ selectedGloss.note }}
              </p>
            </div>

            <div class="flex flex-wrap gap-1.5 pt-1">
              <button
                v-for="(g, gIdx) in reading.glossary"
                :key="gIdx"
                type="button"
                @click="selectedGloss = g"
                class="px-2.5 py-1 rounded-md border text-xs transition"
                :style="
                  selectedGloss?.word === g.word
                    ? 'border-color: var(--accent); background-color: var(--accent); color: #FFFFFF;'
                    : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);'
                "
              >
                {{ g.word }}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <!-- Comprensión lectora -->
    <section v-if="reading.comprehension?.length" class="space-y-3">
      <h3 class="font-editorial text-lg font-semibold" style="color: var(--text-primary);">
        Comprobación de lectura
      </h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          v-for="q in reading.comprehension"
          :key="q.id"
          class="editorial-card p-4 space-y-3"
        >
          <p class="text-sm font-semibold" style="color: var(--text-primary);">
            {{ q.question }}
          </p>
          <div class="space-y-2">
            <button
              v-for="(opt, oIdx) in q.options"
              :key="oIdx"
              type="button"
              @click="selectOption(q, oIdx)"
              class="w-full min-h-10 px-3 py-2 rounded-md border text-left text-xs font-medium flex items-center justify-between gap-2 transition"
              :style="
                answers[q.id] === oIdx
                  ? oIdx === q.correctIndex
                    ? 'border-color: var(--success); background-color: var(--success-soft); color: var(--success);'
                    : 'border-color: var(--error); background-color: var(--error-soft); color: var(--error);'
                  : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);'
              "
            >
              <span>{{ opt }}</span>
              <CheckCircle2 v-if="answers[q.id] === oIdx && oIdx === q.correctIndex" class="w-4 h-4 shrink-0" />
              <XCircle v-else-if="answers[q.id] === oIdx && oIdx !== q.correctIndex" class="w-4 h-4 shrink-0" />
            </button>
          </div>
          <p
            v-if="answers[q.id] !== undefined || isItemSolved(q.id)"
            class="text-xs leading-relaxed pt-1"
            style="color: var(--text-secondary);"
          >
            {{ q.explanation }}
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
