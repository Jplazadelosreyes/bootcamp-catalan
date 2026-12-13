<script setup>
import { ref, computed, onMounted } from 'vue'
import { Award, CheckCircle2, XCircle, RotateCcw } from 'lucide-vue-next'
import { useCurriculum } from '../composables/useCurriculum'
import { useProgress } from '../composables/useProgress'
import AudioButtons from '../components/AudioButtons.vue'

const { loadReference } = useCurriculum()
const { saveExamResult, state } = useProgress()

const exams = ref([])
const loading = ref(true)
const selectedExamId = ref('placement')
const answers = ref({})
const submitted = ref(false)

onMounted(async () => {
  try {
    const data = await loadReference('exams')
    exams.value = data.exams || []
    if (exams.value.length) selectedExamId.value = exams.value[0].id
  } finally {
    loading.value = false
  }
})

const currentExam = computed(() => exams.value.find((e) => e.id === selectedExamId.value) || null)

const score = computed(() => {
  if (!currentExam.value) return 0
  return currentExam.value.questions.reduce(
    (acc, q) => acc + (answers.value[q.id] === q.correctIndex ? 1 : 0),
    0
  )
})

const recommendation = computed(() => {
  if (!currentExam.value || currentExam.value.id !== 'placement') return null
  const pct = Math.round((score.value / currentExam.value.questions.length) * 100)
  if (pct < 35) return { level: 'M0', text: 'Empieza por Módulo 0 (Fonética) y A1 Inicial para construir base sólida sin interferencias.' }
  if (pct < 60) return { level: 'A1', text: 'Tienes intuición pasiva; haz Módulo 0 rápido y arranca en A1 (o repasa las unidades clave de A1).' }
  if (pct < 82) return { level: 'A2', text: 'Buen nivel inicial: te recomendamos arrancar en Nivel A2 (Bàsic: pasado perifrástico y pronoms febles I–II).' }
  return { level: 'B1', text: 'Dominas bien la base: salta a Nivel B1 (Elemental: subjuntivo, pronoms febles avanzados y registros).' }
})

function switchExam(id) {
  selectedExamId.value = id
  answers.value = {}
  submitted.value = false
}

function submitExam() {
  if (!currentExam.value) return
  submitted.value = true
  saveExamResult(currentExam.value.id, {
    score: score.value,
    total: currentExam.value.questions.length,
    recommendedLevel: recommendation.value?.level || null,
  })
}
</script>

<template>
  <div class="space-y-6">
    <header class="editorial-card p-5 space-y-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-widest" style="color: var(--accent);">
          Evaluación estilo CPNL / DGPL
        </p>
        <h1 class="font-editorial text-2xl font-semibold" style="color: var(--text-primary);">
          Test Diagnóstico y Exámenes de Nivel
        </h1>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          v-for="ex in exams"
          :key="ex.id"
          type="button"
          @click="switchExam(ex.id)"
          class="min-h-10 px-3.5 rounded-md border text-xs font-semibold transition inline-flex items-center gap-2"
          :style="
            selectedExamId === ex.id
              ? 'border-color: var(--accent); background-color: var(--accent); color: #FFFFFF;'
              : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);'
          "
        >
          <span>{{ ex.shortTitle }}</span>
          <span v-if="state.examResults[ex.id]" class="text-[10px] opacity-85 tabular-nums">
            ({{ state.examResults[ex.id].percent }}%)
          </span>
        </button>
      </div>
    </header>

    <div v-if="loading" class="py-10 text-center text-sm" style="color: var(--text-secondary);">
      Cargando evaluación...
    </div>

    <template v-else-if="currentExam">
      <div class="editorial-subtle p-4 text-xs leading-relaxed" style="color: var(--text-primary);">
        <strong>{{ currentExam.title }}:</strong> {{ currentExam.description }}
      </div>

      <!-- Resultado tras corregir -->
      <section
        v-if="submitted"
        class="editorial-card p-5 space-y-2"
        style="border-color: var(--accent);"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Award class="w-5 h-5" style="color: var(--gold);" />
            <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
              Resultado: {{ score }} / {{ currentExam.questions.length }} ({{ Math.round((score / currentExam.questions.length) * 100) }}%)
            </h2>
          </div>
          <button
            type="button"
            @click="switchExam(currentExam.id)"
            class="min-h-9 px-3 rounded-md border text-xs font-medium inline-flex items-center gap-1"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);"
          >
            <RotateCcw class="w-3.5 h-3.5" /> Repetir
          </button>
        </div>
        <p v-if="recommendation" class="text-sm leading-relaxed" style="color: var(--text-primary);">
          <strong>Nivel recomendado ({{ recommendation.level }}):</strong> {{ recommendation.text }}
        </p>
        <p v-else class="text-xs" style="color: var(--text-secondary);">
          {{ score / currentExam.questions.length >= 0.7 ? 'Superado (criterio CPNL >= 70%). Puedes avanzar al siguiente nivel.' : 'Te conviene repasar las unidades donde fallaste y volver a intentarlo.' }}
        </p>
      </section>

      <!-- Preguntas -->
      <div class="space-y-3.5">
        <article v-for="(q, idx) in currentExam.questions" :key="q.id" class="editorial-card p-4 space-y-3">
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1">
              <span class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--accent);">
                Pregunta {{ String(idx + 1).padStart(2, '0') }} · {{ q.skill }}
              </span>
              <p class="text-sm font-semibold leading-snug" style="color: var(--text-primary);">
                {{ q.question }}
              </p>
            </div>
            <AudioButtons v-if="q.audioText" :text="q.audioText" :id-prefix="`exam-${q.id}`" compact />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              v-for="(opt, oIdx) in q.options"
              :key="oIdx"
              type="button"
              :disabled="submitted"
              @click="answers[q.id] = oIdx"
              class="min-h-10 px-3 py-2 rounded-md border text-left text-xs font-medium flex items-center justify-between gap-2 transition"
              :style="
                submitted
                  ? oIdx === q.correctIndex
                    ? 'border-color: var(--success); background-color: var(--success-soft); color: var(--success);'
                    : answers[q.id] === oIdx
                      ? 'border-color: var(--error); background-color: var(--error-soft); color: var(--error);'
                      : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);'
                  : answers[q.id] === oIdx
                    ? 'border-color: var(--accent); background-color: var(--accent-soft); color: var(--accent);'
                    : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);'
              "
            >
              <span>{{ opt }}</span>
              <CheckCircle2 v-if="submitted && oIdx === q.correctIndex" class="w-4 h-4 shrink-0" />
              <XCircle v-else-if="submitted && answers[q.id] === oIdx && oIdx !== q.correctIndex" class="w-4 h-4 shrink-0" />
            </button>
          </div>

          <p v-if="submitted && q.explanation" class="text-xs pt-1" style="color: var(--text-secondary);">
            {{ q.explanation }}
          </p>
        </article>
      </div>

      <div v-if="!submitted" class="flex justify-end">
        <button
          type="button"
          @click="submitExam"
          class="min-h-11 px-6 rounded-md text-xs font-semibold text-white"
          style="background-color: var(--accent);"
        >
          Corregir evaluación
        </button>
      </div>
    </template>
  </div>
</template>
