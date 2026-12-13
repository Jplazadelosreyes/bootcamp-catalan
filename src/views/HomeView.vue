<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  CheckCircle2,
  Circle,
  ChevronRight,
  RotateCw,
  Award,
  BookMarked,
  Clock,
  Volume2,
} from 'lucide-vue-next'
import { useCurriculum } from '../composables/useCurriculum'
import { useProgress } from '../composables/useProgress'
import { useSpeech } from '../composables/useSpeech'

const router = useRouter()
const { curriculum, loadingCurriculum, curriculumError, loadCurriculum } = useCurriculum()
const { isUnitComplete, completedCount, solvedCount, dueSrsCards, state, countSolvedForPrefix } = useProgress()
const { manifestCount } = useSpeech()

const selectedLevelId = ref('M0')

onMounted(async () => {
  try {
    const curr = await loadCurriculum()
    if (state.value.placementLevel) {
      selectedLevelId.value = state.value.placementLevel
    } else if (curr?.levels?.length) {
      // Seleccionar el primer nivel con unidades pendientes
      const firstIncomplete = curr.levels.find((l) => l.units.some((u) => !isUnitComplete(u.id)))
      selectedLevelId.value = firstIncomplete ? firstIncomplete.id : curr.levels[0].id
    }
  } catch {
    // manejado por curriculumError
  }
})

const levels = computed(() => curriculum.value?.levels || [])
const allUnits = computed(() => levels.value.flatMap((l) => l.units || []))
const activeLevel = computed(() => levels.value.find((l) => l.id === selectedLevelId.value) || levels.value[0] || null)

const globalPercent = computed(() => {
  if (!allUnits.value.length) return 0
  return Math.round((completedCount.value / allUnits.value.length) * 100)
})

function levelCompletedCount(level) {
  return (level.units || []).filter((u) => isUnitComplete(u.id)).length
}

function openUnit(unit) {
  router.push({ name: 'unit', params: { unitId: unit.id } })
}
</script>

<template>
  <div class="space-y-6">
    <!-- Hero editorial -->
    <section class="editorial-card p-6 space-y-5">
      <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div class="space-y-1.5 max-w-2xl">
          <p class="text-xs font-semibold uppercase tracking-widest" style="color: var(--accent);">
            {{ curriculum?.subtitle || 'Estándar CPNL / MCER · Catalán Central (Barcelona)' }}
          </p>
          <h1 class="font-editorial text-2xl md:text-3xl font-semibold leading-tight" style="color: var(--text-primary);">
            {{ curriculum?.title || 'Curs Complet de Català' }}
          </h1>
          <p class="text-sm leading-relaxed" style="color: var(--text-secondary);">
            Curso contrastivo diseñado para hispanohablantes: fonética del catalán central, lecturas graduadas, 7 mecánicas activas, audio neuronal nativo regulable desde 35% de velocidad y repaso espaciado FSRS.
          </p>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 gap-2 shrink-0 md:min-w-48">
          <div class="editorial-subtle px-3 py-2 text-xs flex items-center justify-between gap-2">
            <span style="color: var(--text-secondary);">Unidades</span>
            <strong class="tabular-nums" style="color: var(--text-primary);">{{ completedCount }}/{{ allUnits.length }}</strong>
          </div>
          <div class="editorial-subtle px-3 py-2 text-xs flex items-center justify-between gap-2">
            <span style="color: var(--text-secondary);">Ejercicios</span>
            <strong class="tabular-nums" style="color: var(--success);">{{ solvedCount }}</strong>
          </div>
          <div class="editorial-subtle px-3 py-2 text-xs flex items-center justify-between gap-2 col-span-2 sm:col-span-1">
            <span class="inline-flex items-center gap-1" style="color: var(--text-secondary);">
              <Volume2 class="w-3.5 h-3.5" /> Audios nativos
            </span>
            <strong class="tabular-nums" style="color: var(--accent);">{{ manifestCount || 'TTS' }}</strong>
          </div>
        </div>
      </div>

      <!-- Barra progreso global -->
      <div class="space-y-1.5 pt-3 border-t" style="border-color: var(--border);">
        <div class="flex items-center justify-between text-xs">
          <span style="color: var(--text-secondary);">Progreso total (M0 → B1)</span>
          <span class="font-semibold tabular-nums" style="color: var(--text-primary);">{{ globalPercent }}%</span>
        </div>
        <div class="h-2 w-full rounded-full overflow-hidden" style="background-color: var(--bg-subtle);">
          <div
            class="h-full transition-all duration-300"
            style="background-color: var(--success);"
            :style="{ width: `${globalPercent}%` }"
          />
        </div>
      </div>
    </section>

    <!-- Accesos rápidos en 3 columnas (desktop) / apilados (móvil) -->
    <section class="grid grid-cols-1 md:grid-cols-3 gap-3">
      <button
        type="button"
        @click="router.push({ name: 'review' })"
        class="editorial-card p-4 text-left flex items-center justify-between gap-3 transition hover:opacity-90"
      >
        <div class="flex items-center gap-3 min-w-0">
          <RotateCw class="w-5 h-5 shrink-0" :stroke-width="1.5" style="color: var(--accent);" />
          <div class="min-w-0">
            <h2 class="text-sm font-semibold" style="color: var(--text-primary);">Repaso FSRS</h2>
            <p class="text-xs truncate" style="color: var(--text-secondary);">
              {{ dueSrsCards.length ? `${dueSrsCards.length} tarjeta(s) listas hoy` : 'Al día · añade tarjetas al estudiar' }}
            </p>
          </div>
        </div>
        <span
          v-if="dueSrsCards.length"
          class="px-2 py-0.5 rounded-full text-xs font-semibold text-white shrink-0"
          style="background-color: var(--accent);"
        >
          {{ dueSrsCards.length }}
        </span>
        <ChevronRight v-else class="w-4 h-4 shrink-0" style="color: var(--text-secondary);" />
      </button>

      <button
        type="button"
        @click="router.push({ name: 'exam' })"
        class="editorial-card p-4 text-left flex items-center justify-between gap-3 transition hover:opacity-90"
      >
        <div class="flex items-center gap-3 min-w-0">
          <Award class="w-5 h-5 shrink-0" :stroke-width="1.5" style="color: var(--gold);" />
          <div class="min-w-0">
            <h2 class="text-sm font-semibold" style="color: var(--text-primary);">Test de nivel y Exámenes</h2>
            <p class="text-xs truncate" style="color: var(--text-secondary);">
              Diagnóstico rápido + simulacros CPNL
            </p>
          </div>
        </div>
        <ChevronRight class="w-4 h-4 shrink-0" style="color: var(--text-secondary);" />
      </button>

      <button
        type="button"
        @click="router.push({ name: 'reference' })"
        class="editorial-card p-4 text-left flex items-center justify-between gap-3 transition hover:opacity-90"
      >
        <div class="flex items-center gap-3 min-w-0">
          <BookMarked class="w-5 h-5 shrink-0" :stroke-width="1.5" style="color: var(--success);" />
          <div class="min-w-0">
            <h2 class="text-sm font-semibold" style="color: var(--text-primary);">Guía rápida de Catalán</h2>
            <p class="text-xs truncate" style="color: var(--text-secondary);">
              Verbos, Pronoms Febles y Falsos Amics
            </p>
          </div>
        </div>
        <ChevronRight class="w-4 h-4 shrink-0" style="color: var(--text-secondary);" />
      </button>
    </section>

    <div v-if="loadingCurriculum" class="py-12 text-center text-sm" style="color: var(--text-secondary);">
      Cargando programa del curso...
    </div>
    <div
      v-else-if="curriculumError"
      class="editorial-card p-4 text-sm"
      style="border-color: var(--error); color: var(--error);"
    >
      {{ curriculumError }}
    </div>

    <!-- Selector de niveles -->
    <template v-else-if="levels.length">
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          v-for="lvl in levels"
          :key="lvl.id"
          type="button"
          @click="selectedLevelId = lvl.id"
          class="p-3.5 rounded-lg border text-left transition space-y-1"
          :style="
            selectedLevelId === lvl.id
              ? 'border-color: var(--accent); background-color: var(--accent-soft);'
              : 'border-color: var(--border); background-color: var(--bg-surface);'
          "
        >
          <div class="flex items-center justify-between">
            <span
              class="text-xs font-bold uppercase tracking-wider"
              :style="{ color: selectedLevelId === lvl.id ? 'var(--accent)' : 'var(--text-secondary)' }"
            >
              {{ lvl.code }}
            </span>
            <span class="text-[11px] tabular-nums font-medium" style="color: var(--text-secondary);">
              {{ levelCompletedCount(lvl) }}/{{ lvl.units.length }}
            </span>
          </div>
          <p class="text-sm font-semibold truncate" style="color: var(--text-primary);">
            {{ lvl.shortTitle || lvl.title }}
          </p>
          <p class="text-[11px] truncate" style="color: var(--text-secondary);">
            {{ lvl.cpnlLabel }}
          </p>
        </button>
      </div>

      <!-- Descripción y listado de unidades del nivel activo -->
      <section v-if="activeLevel" class="space-y-3">
        <div class="editorial-subtle p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
              {{ activeLevel.title }}
            </h2>
            <p class="text-xs leading-relaxed mt-0.5" style="color: var(--text-secondary);">
              {{ activeLevel.description }}
            </p>
          </div>
          <span
            class="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-md border self-start sm:self-center"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--accent);"
          >
            {{ activeLevel.cpnlLabel }}
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            v-for="u in activeLevel.units"
            :key="u.id"
            type="button"
            @click="openUnit(u)"
            class="editorial-card p-4 text-left flex items-start justify-between gap-3 transition hover:opacity-90"
          >
            <div class="flex items-start gap-3 min-w-0">
              <div class="flex flex-col items-center gap-1 pt-0.5 shrink-0">
                <span class="text-xs font-bold tabular-nums" style="color: var(--accent);">
                  {{ String(u.number).padStart(2, '0') }}
                </span>
                <CheckCircle2 v-if="isUnitComplete(u.id)" class="w-4 h-4" style="color: var(--success);" />
                <Circle v-else class="w-4 h-4 opacity-40" style="color: var(--text-secondary);" />
              </div>

              <div class="min-w-0 space-y-1">
                <h3 class="text-sm font-semibold leading-snug" style="color: var(--text-primary);">
                  {{ u.title }}
                </h3>
                <p class="text-xs line-clamp-2" style="color: var(--text-secondary);">
                  {{ u.subtitle }}
                </p>
                <div class="flex items-center gap-3 text-[11px] pt-0.5" style="color: var(--text-secondary);">
                  <span class="inline-flex items-center gap-1">
                    <Clock class="w-3 h-3" /> {{ u.estimatedMinutes || 30 }} min
                  </span>
                  <span v-if="countSolvedForPrefix(u.id) > 0" style="color: var(--success);" class="font-medium">
                    {{ countSolvedForPrefix(u.id) }} resueltos
                  </span>
                </div>
              </div>
            </div>
            <ChevronRight class="w-4 h-4 shrink-0 mt-1" style="color: var(--text-secondary);" />
          </button>
        </div>
      </section>
    </template>
  </div>
</template>
