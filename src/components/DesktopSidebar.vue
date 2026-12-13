<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import {
  BookOpen,
  RotateCw,
  BookMarked,
  Library,
  Award,
  Settings,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronRight,
} from 'lucide-vue-next'
import { useCurriculum } from '../composables/useCurriculum'
import { useProgress } from '../composables/useProgress'

const route = useRoute()
const { curriculum, loadCurriculum } = useCurriculum()
const { dueSrsCards, isUnitComplete } = useProgress()

const dueCount = computed(() => dueSrsCards.value.length)
const expandedLevels = ref({ M0: true, A1: true, A2: false, B1: false })

onMounted(() => {
  loadCurriculum().catch(() => {})
})

watch(
  () => route.params.unitId,
  (unitId) => {
    if (!unitId) return
    const prefix = String(unitId).split('-')[0].toUpperCase()
    if (prefix in expandedLevels.value) {
      expandedLevels.value[prefix] = true
    }
  },
  { immediate: true }
)

function toggleLevel(id) {
  expandedLevels.value[id] = !expandedLevels.value[id]
}

const toolLinks = [
  { name: 'home', to: '/', label: 'Portada del curso', icon: BookOpen },
  { name: 'review', to: '/review', label: 'Repaso FSRS', icon: RotateCw, badge: true },
  { name: 'reference', to: '/reference', label: 'Verbos, Pronoms y Falsos Amics', icon: BookMarked },
  { name: 'glossary', to: '/glossary', label: 'Glosario completo', icon: Library },
  { name: 'exam', to: '/exam', label: 'Test de nivel y Exámenes', icon: Award },
  { name: 'settings', to: '/settings', label: 'Audio y Ajustes', icon: Settings },
]
</script>

<template>
  <aside
    class="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 lg:left-0 border-r z-30"
    style="background-color: var(--bg-surface); border-color: var(--border);"
  >
    <!-- Marca -->
    <div class="h-14 px-5 flex items-center justify-between border-b shrink-0" style="border-color: var(--border);">
      <RouterLink to="/" class="flex items-baseline gap-2">
        <span class="font-editorial text-lg font-semibold" style="color: var(--text-primary);">
          Curs de Català
        </span>
        <span class="text-[11px] font-semibold uppercase tracking-wider" style="color: var(--accent);">
          M0–B1
        </span>
      </RouterLink>
    </div>

    <!-- Navegación principal -->
    <div class="p-3 space-y-1 border-b shrink-0" style="border-color: var(--border);">
      <RouterLink
        v-for="item in toolLinks"
        :key="item.name"
        :to="item.to"
        class="px-3 py-2 rounded-md text-xs font-medium flex items-center justify-between gap-2 transition"
        :style="
          route.name === item.name
            ? 'background-color: var(--accent-soft); color: var(--accent);'
            : 'color: var(--text-secondary);'
        "
      >
        <span class="inline-flex items-center gap-2.5 min-w-0">
          <component :is="item.icon" class="w-4 h-4 shrink-0" :stroke-width="1.5" />
          <span class="truncate">{{ item.label }}</span>
        </span>
        <span
          v-if="item.badge && dueCount > 0"
          class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold text-white"
          style="background-color: var(--error);"
        >
          {{ dueCount }}
        </span>
      </RouterLink>
    </div>

    <!-- Árbol de niveles y unidades -->
    <div class="flex-1 overflow-y-auto p-3 space-y-2">
      <p class="px-2 text-[10px] font-semibold uppercase tracking-widest" style="color: var(--text-secondary);">
        Temario CPNL / MCER
      </p>

      <div v-for="level in curriculum?.levels || []" :key="level.id" class="space-y-1">
        <button
          type="button"
          @click="toggleLevel(level.id)"
          class="w-full px-2.5 py-2 rounded-md flex items-center justify-between text-left text-xs font-semibold transition"
          style="background-color: var(--bg-subtle); color: var(--text-primary);"
        >
          <span class="truncate">{{ level.code }} · {{ level.shortTitle || level.title }}</span>
          <ChevronDown v-if="expandedLevels[level.id]" class="w-3.5 h-3.5 shrink-0" />
          <ChevronRight v-else class="w-3.5 h-3.5 shrink-0" />
        </button>

        <div v-if="expandedLevels[level.id]" class="pl-1 space-y-0.5">
          <RouterLink
            v-for="u in level.units"
            :key="u.id"
            :to="{ name: 'unit', params: { unitId: u.id } }"
            class="px-2.5 py-1.5 rounded-md text-xs flex items-center gap-2 transition"
            :style="
              route.params.unitId === u.id
                ? 'background-color: var(--accent); color: #FFFFFF;'
                : 'color: var(--text-secondary);'
            "
          >
            <CheckCircle2
              v-if="isUnitComplete(u.id)"
              class="w-3.5 h-3.5 shrink-0"
              :style="route.params.unitId === u.id ? 'color: #FFFFFF;' : 'color: var(--success);'"
            />
            <Circle v-else class="w-3.5 h-3.5 shrink-0 opacity-45" />
            <span class="tabular-nums opacity-70">{{ String(u.number).padStart(2, '0') }}</span>
            <span class="truncate">{{ u.title }}</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </aside>
</template>
