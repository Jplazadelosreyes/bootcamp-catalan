<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Volume2,
  BookOpen,
} from 'lucide-vue-next'
import { useCurriculum } from '../composables/useCurriculum'
import { useProgress } from '../composables/useProgress'
import { useSpeech } from '../composables/useSpeech'
import { useTheme } from '../composables/useTheme'

import AudioButtons from '../components/AudioButtons.vue'
import FormulaTable from '../components/FormulaTable.vue'
import ExampleGallery from '../components/ExampleGallery.vue'
import TrapCard from '../components/TrapCard.vue'
import VocabList from '../components/VocabList.vue'
import ReadingLab from '../components/ReadingLab.vue'
import MinimalPairsExercise from '../components/MinimalPairsExercise.vue'
import ClozeExercise from '../components/ClozeExercise.vue'
import WordTiles from '../components/WordTiles.vue'
import ErrorSpotter from '../components/ErrorSpotter.vue'
import TransformExercise from '../components/TransformExercise.vue'
import DictationLab from '../components/DictationLab.vue'
import ReverseTranslation from '../components/ReverseTranslation.vue'
import ShadowingLab from '../components/ShadowingLab.vue'
import AiPromptDrawer from '../components/AiPromptDrawer.vue'

const route = useRoute()
const router = useRouter()
const { loadUnit, getAdjacentUnits } = useCurriculum()
const { isUnitComplete, toggleUnitComplete, countSolvedForPrefix } = useProgress()
const { stop } = useSpeech()
const { showPhonetics } = useTheme()

const unit = ref(null)
const loading = ref(true)
const error = ref(null)
const activeTab = ref('theory')

const tabs = [
  { id: 'theory', label: '1. Teoría' },
  { id: 'reading', label: '2. Lectura' },
  { id: 'practice', label: '3. Práctica' },
  { id: 'speaking', label: '4. Habla e IA' },
]

async function fetchUnit(unitId) {
  stop()
  loading.value = true
  error.value = null
  unit.value = null
  try {
    unit.value = await loadUnit(unitId)
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(() => fetchUnit(route.params.unitId))
onUnmounted(() => stop())

watch(
  () => route.params.unitId,
  (newId) => {
    if (newId) {
      activeTab.value = 'theory'
      fetchUnit(newId)
    }
  }
)

const completed = computed(() => (unit.value ? isUnitComplete(unit.value.id) : false))
const adjacent = computed(() => (unit.value ? getAdjacentUnits(unit.value.id) : { prev: null, next: null }))

const totalPracticeCount = computed(() => {
  if (!unit.value) return 0
  const p = unit.value.practice || {}
  const clozeLines = (p.cloze || []).reduce((acc, c) => acc + (c.lines?.length || 0), 0)
  const readingQ = unit.value.reading?.comprehension?.length || 0
  return (
    (p.minimal_pairs?.length || 0) +
    clozeLines +
    (p.word_tiles?.length || 0) +
    (p.error_spotter?.length || 0) +
    (p.transform?.length || 0) +
    (p.dictation?.length || 0) +
    (p.reverse_translation?.length || 0) +
    readingQ
  )
})

const solvedInUnit = computed(() => (unit.value ? countSolvedForPrefix(unit.value.id) : 0))
</script>

<template>
  <div class="space-y-5">
    <!-- Barra superior de la unidad -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        @click="router.push({ name: 'home' })"
        class="min-h-10 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1.5"
        style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);"
      >
        <ArrowLeft class="w-4 h-4" :stroke-width="1.5" />
        <span>Índice</span>
      </button>

      <div v-if="unit" class="flex items-center gap-2">
        <span
          class="text-xs font-medium px-2.5 py-1.5 rounded-md border tabular-nums"
          style="border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-secondary);"
        >
          {{ solvedInUnit }} / {{ totalPracticeCount }} ejercicios
        </span>

        <button
          type="button"
          @click="toggleUnitComplete(unit.id)"
          class="min-h-10 px-3.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition"
          :style="
            completed
              ? 'border-color: var(--success); background-color: var(--success-soft); color: var(--success);'
              : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);'
          "
        >
          <CheckCircle2 v-if="completed" class="w-4 h-4" :stroke-width="1.5" />
          <Circle v-else class="w-4 h-4" :stroke-width="1.5" />
          <span>{{ completed ? 'Completada' : 'Marcar completada' }}</span>
        </button>
      </div>
    </div>

    <div v-if="loading" class="py-12 text-center text-sm" style="color: var(--text-secondary);">
      Cargando unidad...
    </div>

    <div
      v-else-if="error || !unit"
      class="editorial-card p-4 text-sm"
      style="border-color: var(--error); color: var(--error);"
    >
      {{ error || 'Unidad no encontrada.' }}
    </div>

    <template v-else>
      <!-- Cabecera editorial -->
      <header class="editorial-card p-5 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs" style="color: var(--text-secondary);">
          <span class="font-semibold uppercase tracking-wider" style="color: var(--accent);">
            {{ unit.level }} · Unidad {{ String(unit.unitNumber).padStart(2, '0') }} · {{ unit.cpnlEquivalence }}
          </span>
          <span class="inline-flex items-center gap-1">
            <Clock class="w-3.5 h-3.5" :stroke-width="1.5" />
            {{ unit.estimatedMinutes }} min
          </span>
        </div>

        <h1 class="font-editorial text-2xl md:text-3xl font-semibold leading-snug" style="color: var(--text-primary);">
          {{ unit.title }}
        </h1>
        <p class="text-sm" style="color: var(--text-secondary);">
          {{ unit.subtitle }}
        </p>

        <div class="editorial-subtle p-3.5 text-xs leading-relaxed" style="color: var(--text-primary);">
          <strong>Objetivo comunicativo:</strong> {{ unit.objective }}
        </div>
      </header>

      <!-- 4 Pestañas principales -->
      <nav
        class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-lg border sticky top-14 z-10"
        style="background-color: var(--bg-surface); border-color: var(--border);"
      >
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          @click="activeTab = tab.id"
          class="min-h-10 rounded-md text-xs font-semibold transition"
          :style="
            activeTab === tab.id
              ? 'background-color: var(--accent); color: #FFFFFF;'
              : 'color: var(--text-secondary);'
          "
        >
          {{ tab.label }}
        </button>
      </nav>

      <Transition name="fade" mode="out-in">
        <!-- 1. TEORÍA Y EJEMPLOS -->
        <div v-if="activeTab === 'theory'" key="theory" class="space-y-7">
          <div class="editorial-subtle p-4 text-sm leading-relaxed" style="color: var(--text-primary);">
            {{ unit.theory.summary }}
          </div>

          <!-- Foco Fonético del Catalán Central -->
          <section
            v-if="unit.theory.phoneticFocus"
            class="editorial-card p-5 space-y-3"
            style="border-color: var(--gold);"
          >
            <div class="space-y-1">
              <span class="text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5" style="color: var(--gold);">
                <Volume2 class="w-3.5 h-3.5" /> Foco fonético (Catalán central)
              </span>
              <h2 class="font-editorial text-lg font-semibold" style="color: var(--text-primary);">
                {{ unit.theory.phoneticFocus.title }}
              </h2>
              <p class="text-xs leading-relaxed" style="color: var(--text-secondary);">
                {{ unit.theory.phoneticFocus.rule }}
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <div
                v-for="(ph, pIdx) in unit.theory.phoneticFocus.examples"
                :key="pIdx"
                class="editorial-subtle p-3 flex items-start justify-between gap-2"
              >
                <div class="space-y-0.5 min-w-0">
                  <p class="text-sm font-semibold" style="color: var(--text-primary);">{{ ph.ca }}</p>
                  <p v-if="showPhonetics && ph.pron" class="font-phonetic text-xs" style="color: var(--gold);">
                    {{ ph.pron }}
                  </p>
                  <p class="text-xs" style="color: var(--text-secondary);">{{ ph.es }}</p>
                  <p v-if="ph.note" class="text-[11px]" style="color: var(--text-secondary);">{{ ph.note }}</p>
                </div>
                <AudioButtons :text="ph.speak || ph.ca" :id-prefix="`ph-${unit.id}-${pIdx}`" compact />
              </div>
            </div>
          </section>

          <!-- Tablas de estructuras -->
          <section v-if="unit.theory.tables?.length" class="space-y-3">
            <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
              Estructuras Clave
            </h2>
            <FormulaTable :tables="unit.theory.tables" />
          </section>

          <!-- Banco amplio de ejemplos reales -->
          <section v-if="unit.theory.examples?.length" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                Ejemplos en Contexto Real ({{ unit.theory.examples.length }})
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Escúchalos a velocidad normal o al 50% (tortuga) y manda al repaso FSRS las frases que quieras automatizar.
              </p>
            </div>
            <ExampleGallery :unit-id="unit.id" :examples="unit.theory.examples" />
          </section>

          <!-- Trampas ES -> CA -->
          <section v-if="unit.theory.traps?.length" class="space-y-3">
            <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
              Trampas del Español (Enfoque Contrastivo)
            </h2>
            <TrapCard :unit-id="unit.id" :traps="unit.theory.traps" />
          </section>

          <!-- Vocabulario -->
          <section v-if="unit.theory.vocabulary?.length" class="space-y-3">
            <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
              Vocabulario en Frase ({{ unit.theory.vocabulary.length }})
            </h2>
            <VocabList :unit-id="unit.id" :vocabulary="unit.theory.vocabulary" />
          </section>
        </div>

        <!-- 2. LECTURA COMPRENSIBLE -->
        <div v-else-if="activeTab === 'reading'" key="reading">
          <ReadingLab v-if="unit.reading" :unit-id="unit.id" :reading="unit.reading" />
        </div>

        <!-- 3. PRÁCTICA (7 MECÁNICAS) -->
        <div v-else-if="activeTab === 'practice'" key="practice" class="space-y-8">
          <section v-if="unit.practice.minimal_pairs?.length" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                01 · Pares Mínimos (Entrenamiento de Oído)
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Distingue vocales abiertas/cerradas, neutras y sibilantes a velocidad normal o al 50%.
              </p>
            </div>
            <MinimalPairsExercise :unit-id="unit.id" :items="unit.practice.minimal_pairs" />
          </section>

          <section v-if="unit.practice.cloze?.length" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                02 · Diálogo con Huecos
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Completa la conversación cotidiana. Usa la barra Català para tildes, apóstrofes y l·l.
              </p>
            </div>
            <ClozeExercise :unit-id="unit.id" :items="unit.practice.cloze" />
          </section>

          <section v-if="unit.practice.word_tiles?.length" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                03 · Constructor de Frases
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Ordena las fichas tocándolas en secuencia natural.
              </p>
            </div>
            <WordTiles :unit-id="unit.id" :items="unit.practice.word_tiles" />
          </section>

          <section v-if="unit.practice.error_spotter?.length" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                04 · Detector de Castellanismos
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Corrige el segmento marcado afectado por interferencia del español.
              </p>
            </div>
            <ErrorSpotter :unit-id="unit.id" :items="unit.practice.error_spotter" />
          </section>

          <section v-if="unit.practice.transform?.length" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                05 · Laboratorio de Transformación
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Reescribe la frase aplicando la estructura de la unidad (tiempos, pronoms febles, apóstrofes).
              </p>
            </div>
            <TransformExercise :unit-id="unit.id" :items="unit.practice.transform" />
          </section>

          <section v-if="unit.practice.dictation?.length" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                06 · Dictado Activo (40% a 100%)
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Escucha primero al 100% y baja al 50% o 40% si necesitas aislar cada vocal neutra o contracción.
              </p>
            </div>
            <DictationLab :unit-id="unit.id" :items="unit.practice.dictation" />
          </section>

          <section v-if="unit.practice.reverse_translation?.length" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                07 · Traducción Inversa (Español → Català)
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Produce catalán natural sin calcos. Los errores menores de tilde se marcan en dorado sin bloquear.
              </p>
            </div>
            <ReverseTranslation :unit-id="unit.id" :items="unit.practice.reverse_translation" />
          </section>
        </div>

        <!-- 4. HABLA, SHADOWING E IA -->
        <div v-else-if="activeTab === 'speaking'" key="speaking" class="space-y-6">
          <ShadowingLab :unit-id="unit.id" :speaking="unit.speaking" />

          <section v-if="unit.speaking?.ai_prompts" class="space-y-3">
            <div>
              <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
                Prompts para Gemini / Gemini Live
              </h2>
              <p class="text-xs" style="color: var(--text-secondary);">
                Copia cualquier guión en un clic para practicar conversación oral real en catalán con tu IA.
              </p>
            </div>
            <AiPromptDrawer :prompts="unit.speaking.ai_prompts" />
          </section>
        </div>
      </Transition>

      <!-- Navegación anterior / siguiente unidad -->
      <footer
        class="pt-5 border-t flex flex-wrap items-center justify-between gap-3"
        style="border-color: var(--border);"
      >
        <button
          v-if="adjacent.prev"
          type="button"
          @click="router.push({ name: 'unit', params: { unitId: adjacent.prev.id } })"
          class="min-h-11 px-4 rounded-md border text-xs font-medium inline-flex items-center gap-2"
          style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);"
        >
          <ArrowLeft class="w-4 h-4" />
          <span>Anterior: {{ adjacent.prev.title }}</span>
        </button>
        <div v-else />

        <button
          v-if="adjacent.next"
          type="button"
          @click="router.push({ name: 'unit', params: { unitId: adjacent.next.id } })"
          class="min-h-11 px-4 rounded-md text-xs font-medium text-white inline-flex items-center gap-2"
          style="background-color: var(--accent);"
        >
          <span>Siguiente: {{ adjacent.next.title }}</span>
          <ArrowRight class="w-4 h-4" />
        </button>
      </footer>
    </template>
  </div>
</template>
