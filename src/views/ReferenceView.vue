<script setup>
import { ref, computed, onMounted } from 'vue'
import { Search, Plus, Check } from 'lucide-vue-next'
import { useCurriculum } from '../composables/useCurriculum'
import { useProgress } from '../composables/useProgress'
import AudioButtons from '../components/AudioButtons.vue'

const { loadReference } = useCurriculum()
const { addToFsrs, isInFsrs } = useProgress()

const activeTab = ref('verbs')
const loading = ref(true)
const verbsData = ref([])
const pronomsData = ref(null)
const falsosData = ref([])

const verbQuery = ref('')
const selectedVerbInf = ref('')
const falsoQuery = ref('')

onMounted(async () => {
  try {
    const [v, p, f] = await Promise.all([
      loadReference('verbs'),
      loadReference('pronoms-febles'),
      loadReference('falsos-amics'),
    ])
    verbsData.value = v.verbs || []
    pronomsData.value = p
    falsosData.value = f.items || []
    if (verbsData.value.length) selectedVerbInf.value = verbsData.value[0].infinitive
  } finally {
    loading.value = false
  }
})

const filteredVerbs = computed(() => {
  const q = verbQuery.value.trim().toLowerCase()
  if (!q) return verbsData.value
  return verbsData.value.filter(
    (v) => v.infinitive.toLowerCase().includes(q) || v.es.toLowerCase().includes(q)
  )
})

const activeVerb = computed(
  () => verbsData.value.find((v) => v.infinitive === selectedVerbInf.value) || filteredVerbs.value[0] || null
)

const filteredFalsos = computed(() => {
  const q = falsoQuery.value.trim().toLowerCase()
  if (!q) return falsosData.value
  return falsosData.value.filter(
    (item) =>
      item.ca.toLowerCase().includes(q) ||
      item.looksLike.toLowerCase().includes(q) ||
      item.realMeaning.toLowerCase().includes(q) ||
      item.sayInstead.toLowerCase().includes(q)
  )
})

function saveFalso(item, idx) {
  addToFsrs({
    itemId: `falso-${idx}`,
    unitId: 'reference',
    category: 'falso_amic',
    prompt: `Falso amigo: ¿qué significa realmente «${item.ca}» en catalán?`,
    answer: `${item.realMeaning} (para decir "${item.looksLike}" se usa: ${item.sayInstead})`,
    accepted: [item.realMeaning, item.sayInstead],
    hint: item.example,
    speak: item.example,
  })
}
</script>

<template>
  <div class="space-y-6">
    <header class="editorial-card p-5 space-y-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-widest" style="color: var(--accent);">
          Herramientas transversales
        </p>
        <h1 class="font-editorial text-2xl font-semibold" style="color: var(--text-primary);">
          Guía Rápida de Catalán
        </h1>
      </div>

      <nav class="grid grid-cols-3 gap-1.5 p-1 rounded-md border" style="background-color: var(--bg-subtle); border-color: var(--border);">
        <button
          type="button"
          @click="activeTab = 'verbs'"
          class="min-h-10 rounded text-xs font-semibold transition"
          :style="activeTab === 'verbs' ? 'background-color: var(--accent); color: #FFFFFF;' : 'color: var(--text-secondary);'"
        >
          Verbos ({{ verbsData.length }})
        </button>
        <button
          type="button"
          @click="activeTab = 'pronoms'"
          class="min-h-10 rounded text-xs font-semibold transition"
          :style="activeTab === 'pronoms' ? 'background-color: var(--accent); color: #FFFFFF;' : 'color: var(--text-secondary);'"
        >
          Pronoms Febles
        </button>
        <button
          type="button"
          @click="activeTab = 'falsos'"
          class="min-h-10 rounded text-xs font-semibold transition"
          :style="activeTab === 'falsos' ? 'background-color: var(--accent); color: #FFFFFF;' : 'color: var(--text-secondary);'"
        >
          Falsos Amics ({{ falsosData.length }})
        </button>
      </nav>
    </header>

    <div v-if="loading" class="py-10 text-center text-sm" style="color: var(--text-secondary);">
      Cargando referencia rápida...
    </div>

    <!-- 1. CONJUGADOR DE VERBOS -->
    <section v-else-if="activeTab === 'verbs'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="editorial-card p-4 space-y-3">
        <div class="relative">
          <Search class="w-4 h-4 absolute left-3 top-3.5" style="color: var(--text-secondary);" />
          <input v-model="verbQuery" type="search" placeholder="Filtrar verbo..." class="editorial-input !pl-9" />
        </div>
        <div class="space-y-1 max-h-[28rem] overflow-y-auto">
          <button
            v-for="v in filteredVerbs"
            :key="v.infinitive"
            type="button"
            @click="selectedVerbInf = v.infinitive"
            class="w-full px-3 py-2 rounded-md text-left text-xs flex items-center justify-between gap-2 transition"
            :style="
              activeVerb?.infinitive === v.infinitive
                ? 'background-color: var(--accent); color: #FFFFFF;'
                : 'color: var(--text-primary); background-color: var(--bg-page);'
            "
          >
            <span class="font-semibold">{{ v.infinitive }}</span>
            <span class="opacity-80 truncate">{{ v.es }}</span>
          </button>
        </div>
      </div>

      <div v-if="activeVerb" class="lg:col-span-2 editorial-card p-5 space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-3 border-b pb-3" style="border-color: var(--border);">
          <div>
            <span class="text-[11px] font-semibold uppercase tracking-wider" style="color: var(--accent);">
              {{ activeVerb.group }} · Participi: {{ activeVerb.participle }} · Gerundi: {{ activeVerb.gerund }}
            </span>
            <h2 class="font-editorial text-2xl font-semibold" style="color: var(--text-primary);">
              {{ activeVerb.infinitive }} <span class="text-base font-normal" style="color: var(--text-secondary);">— {{ activeVerb.es }}</span>
            </h2>
            <p v-if="activeVerb.note" class="text-xs mt-1" style="color: var(--text-secondary);">
              {{ activeVerb.note }}
            </p>
          </div>
          <AudioButtons :text="activeVerb.example" :id-prefix="`verb-${activeVerb.infinitive}`" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            v-for="(forms, tenseName) in activeVerb.tenses"
            :key="tenseName"
            class="editorial-subtle p-3.5 space-y-1.5"
          >
            <h3 class="text-xs font-semibold uppercase tracking-wider" style="color: var(--accent);">
              {{ tenseName }}
            </h3>
            <ul class="space-y-0.5 text-xs" style="color: var(--text-primary);">
              <li v-for="(f, idx) in forms" :key="idx" class="flex justify-between gap-2">
                <span style="color: var(--text-secondary);">{{ ['jo', 'tu', 'ell/ella', 'nosaltres', 'vosaltres', 'ells/elles'][idx] }}</span>
                <span class="font-medium">{{ f }}</span>
              </li>
            </ul>
          </div>
        </div>

        <div class="editorial-subtle p-3.5 flex items-center justify-between gap-2 text-xs">
          <div>
            <p class="font-semibold" style="color: var(--text-primary);">{{ activeVerb.example }}</p>
            <p style="color: var(--text-secondary);">{{ activeVerb.exampleEs }}</p>
          </div>
          <AudioButtons :text="activeVerb.example" :id-prefix="`verbex-${activeVerb.infinitive}`" compact />
        </div>
      </div>
    </section>

    <!-- 2. MAPA DE PRONOMS FEBLES -->
    <section v-else-if="activeTab === 'pronoms' && pronomsData" class="space-y-5">
      <div class="editorial-subtle p-4 text-xs leading-relaxed" style="color: var(--text-primary);">
        {{ pronomsData.intro }}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <article v-for="(layer, idx) in pronomsData.layers" :key="idx" class="editorial-card p-4 space-y-3">
          <div>
            <span class="text-[11px] font-semibold uppercase tracking-wider" style="color: var(--accent);">
              Capa {{ idx + 1 }} · {{ layer.level }}
            </span>
            <h2 class="font-editorial text-lg font-semibold" style="color: var(--text-primary);">
              {{ layer.title }}
            </h2>
            <p class="text-xs mt-0.5" style="color: var(--text-secondary);">{{ layer.rule }}</p>
          </div>

          <div class="space-y-2">
            <div
              v-for="(ex, eIdx) in layer.examples"
              :key="eIdx"
              class="editorial-subtle p-3 flex items-start justify-between gap-2 text-xs"
            >
              <div class="space-y-0.5">
                <p class="font-semibold" style="color: var(--text-primary);">{{ ex.ca }}</p>
                <p style="color: var(--text-secondary);">{{ ex.es }}</p>
                <p v-if="ex.why" class="text-[11px]" style="color: var(--accent);">{{ ex.why }}</p>
              </div>
              <AudioButtons :text="ex.ca" :id-prefix="`pf-${idx}-${eIdx}`" compact />
            </div>
          </div>
        </article>
      </div>

      <!-- Combinaciones frecuentes -->
      <div class="editorial-card p-5 space-y-3">
        <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
          Combinaciones binarias imprescindibles (Orden fijo: se + CI + CD + en + hi)
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div
            v-for="(cmb, cIdx) in pronomsData.combinations"
            :key="cIdx"
            class="editorial-subtle p-3 flex items-start justify-between gap-2 text-xs"
          >
            <div class="space-y-0.5">
              <span class="font-phonetic font-semibold" style="color: var(--accent);">{{ cmb.formula }}</span>
              <p class="font-semibold" style="color: var(--text-primary);">{{ cmb.ca }}</p>
              <p style="color: var(--text-secondary);">{{ cmb.es }}</p>
            </div>
            <AudioButtons :text="cmb.ca" :id-prefix="`pfc-${cIdx}`" compact />
          </div>
        </div>
      </div>
    </section>

    <!-- 3. FALSOS AMICS -->
    <section v-else-if="activeTab === 'falsos'" class="space-y-4">
      <div class="relative">
        <Search class="w-4 h-4 absolute left-3 top-3.5" style="color: var(--text-secondary);" />
        <input v-model="falsoQuery" type="search" placeholder="Buscar falso amigo (ej. adreça, amanida, cama, taronja)..." class="editorial-input !pl-9" />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <article v-for="(item, idx) in filteredFalsos" :key="idx" class="editorial-card p-4 space-y-2.5">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="text-base font-semibold" style="color: var(--accent);">{{ item.ca }}</span>
              <p class="text-xs mt-0.5" style="color: var(--error);">
                Parece: «{{ item.looksLike }}»
              </p>
              <p class="text-xs font-semibold" style="color: var(--success);">
                Significa realmente: {{ item.realMeaning }}
              </p>
              <p class="text-xs" style="color: var(--text-secondary);">
                Para decir «{{ item.looksLike }}» di: <strong style="color: var(--text-primary);">{{ item.sayInstead }}</strong>
              </p>
            </div>

            <div class="flex items-center gap-1 shrink-0">
              <AudioButtons :text="item.example" :id-prefix="`fa-${idx}`" compact />
              <button
                type="button"
                @click="saveFalso(item, idx)"
                class="min-h-9 px-2 rounded-md border text-xs"
                :style="
                  isInFsrs(`falso-${idx}`)
                    ? 'border-color: var(--success); color: var(--success); background-color: var(--success-soft);'
                    : 'border-color: var(--border); color: var(--text-secondary); background-color: var(--bg-surface);'
                "
              >
                <Check v-if="isInFsrs(`falso-${idx}`)" class="w-3.5 h-3.5" />
                <Plus v-else class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <p class="text-xs pt-2 border-t" style="border-color: var(--border); color: var(--text-primary);">
            {{ item.example }}
          </p>
        </article>
      </div>
    </section>
  </div>
</template>
