<script setup>
import { ref, computed, onMounted } from 'vue'
import { Search, Plus, Check } from 'lucide-vue-next'
import { useCurriculum } from '../composables/useCurriculum'
import { useProgress } from '../composables/useProgress'
import { useTheme } from '../composables/useTheme'
import AudioButtons from '../components/AudioButtons.vue'

const { loadCurriculum, loadUnit } = useCurriculum()
const { addToFsrs, isInFsrs } = useProgress()
const { showPhonetics } = useTheme()

const loading = ref(true)
const entries = ref([])
const query = ref('')
const levelFilter = ref('ALL')

onMounted(async () => {
  try {
    const curr = await loadCurriculum()
    const list = []
    for (const lvl of curr.levels || []) {
      const units = await Promise.all(lvl.units.map((u) => loadUnit(u.id).catch(() => null)))
      for (const u of units) {
        if (!u?.theory?.vocabulary) continue
        u.theory.vocabulary.forEach((v, idx) => {
          list.push({
            id: `${u.id}-voc-${idx}`,
            unitId: u.id,
            level: lvl.id,
            unitTitle: u.title,
            ...v,
          })
        })
      }
    }
    entries.value = list
  } finally {
    loading.value = false
  }
})

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return entries.value.filter((e) => {
    if (levelFilter.value !== 'ALL' && e.level !== levelFilter.value) return false
    if (!q) return true
    return (
      e.term.toLowerCase().includes(q) ||
      e.translation.toLowerCase().includes(q) ||
      (e.example || '').toLowerCase().includes(q)
    )
  })
})

function sendToFsrs(e) {
  addToFsrs({
    itemId: e.id,
    unitId: e.unitId,
    category: 'vocab',
    prompt: `${e.translation}${e.pos ? ` (${e.pos})` : ''}`,
    answer: e.term,
    accepted: [e.term],
    hint: e.example || '',
    speak: e.speak || e.term,
    pron: e.pron || '',
  })
}
</script>

<template>
  <div class="space-y-5">
    <header class="editorial-card p-5 space-y-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-widest" style="color: var(--accent);">
          Léxico consolidado del curso
        </p>
        <h1 class="font-editorial text-2xl font-semibold" style="color: var(--text-primary);">
          Glosario Completo ({{ entries.length }} términos)
        </h1>
      </div>

      <div class="flex flex-col sm:flex-row gap-2">
        <div class="relative flex-1">
          <Search class="w-4 h-4 absolute left-3 top-3.5" style="color: var(--text-secondary);" />
          <input
            v-model="query"
            type="search"
            placeholder="Buscar en catalán, español o ejemplo..."
            class="editorial-input !pl-9"
          />
        </div>

        <div class="flex items-center gap-1 p-1 rounded-md border self-start" style="background-color: var(--bg-subtle); border-color: var(--border);">
          <button
            v-for="lvl in ['ALL', 'M0', 'A1', 'A2', 'B1']"
            :key="lvl"
            type="button"
            @click="levelFilter = lvl"
            class="px-3 py-1.5 rounded text-xs font-semibold transition"
            :style="
              levelFilter === lvl
                ? 'background-color: var(--accent); color: #FFFFFF;'
                : 'color: var(--text-secondary);'
            "
          >
            {{ lvl === 'ALL' ? 'Todos' : lvl }}
          </button>
        </div>
      </div>
    </header>

    <div v-if="loading" class="py-10 text-center text-sm" style="color: var(--text-secondary);">
      Indexando vocabulario de todas las unidades...
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <article v-for="e in filtered" :key="e.id" class="editorial-card p-4 flex flex-col justify-between gap-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="space-y-0.5 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-sm font-semibold" style="color: var(--text-primary);">{{ e.term }}</span>
              <span class="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded" style="background-color: var(--bg-subtle); color: var(--accent);">
                {{ e.level }}
              </span>
            </div>
            <p v-if="showPhonetics && e.pron" class="font-phonetic text-[11px]" style="color: var(--gold);">
              {{ e.pron }}
            </p>
            <p class="text-xs font-medium" style="color: var(--accent);">{{ e.translation }}</p>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <AudioButtons :text="e.speak || e.term" :id-prefix="`gl-${e.id}`" compact />
            <button
              type="button"
              @click="sendToFsrs(e)"
              class="min-h-9 px-2 rounded-md border text-xs"
              :style="
                isInFsrs(e.id)
                  ? 'border-color: var(--success); color: var(--success); background-color: var(--success-soft);'
                  : 'border-color: var(--border); color: var(--text-secondary); background-color: var(--bg-surface);'
              "
            >
              <Check v-if="isInFsrs(e.id)" class="w-3.5 h-3.5" />
              <Plus v-else class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <p v-if="e.example" class="text-xs pt-2 border-t leading-relaxed" style="border-color: var(--border); color: var(--text-secondary);">
          {{ e.example }}
        </p>
      </article>
    </div>
  </div>
</template>
