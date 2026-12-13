<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { RotateCw, CheckCircle2, Trash2, Eye } from 'lucide-vue-next'
import {
  useProgress,
  evaluateCatalanAnswer,
  Rating,
  formatIntervalHuman,
} from '../composables/useProgress'
import AudioButtons from '../components/AudioButtons.vue'
import CatalanKeypad from '../components/CatalanKeypad.vue'

const {
  dueSrsCards,
  upcomingSrsCards,
  previewFsrsRatings,
  reviewFsrsCard,
  removeFromFsrs,
} = useProgress()

const userInput = ref('')
const revealed = ref(false)
const evalStatus = ref(null)

const currentCard = computed(() => dueSrsCards.value[0] || null)
const previews = computed(() => (currentCard.value ? previewFsrsRatings(currentCard.value.itemId) : null))

const ratingButtons = [
  { key: '1', rating: Rating.Again, label: 'Otra vez', color: 'var(--error)', bg: 'var(--error-soft)' },
  { key: '2', rating: Rating.Hard, label: 'Difícil', color: 'var(--gold)', bg: 'var(--gold-soft)' },
  { key: '3', rating: Rating.Good, label: 'Bien', color: 'var(--success)', bg: 'var(--success-soft)' },
  { key: '4', rating: Rating.Easy, label: 'Fácil', color: 'var(--accent)', bg: 'var(--accent-soft)' },
]

function insertChar(ch) {
  userInput.value += ch
}

function checkInput() {
  if (!currentCard.value) return
  if (userInput.value.trim()) {
    const res = evaluateCatalanAnswer(userInput.value, currentCard.value.accepted || [currentCard.value.answer])
    evalStatus.value = res.status
  }
  revealed.value = true
}

function rate(r) {
  if (!currentCard.value) return
  reviewFsrsCard(currentCard.value.itemId, r)
  userInput.value = ''
  revealed.value = false
  evalStatus.value = null
}

function onKeydown(e) {
  if (!revealed.value || !currentCard.value) return
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
  if (e.key === '1') rate(Rating.Again)
  if (e.key === '2') rate(Rating.Hard)
  if (e.key === '3') rate(Rating.Good)
  if (e.key === '4') rate(Rating.Easy)
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="space-y-6">
    <header class="editorial-card p-5 space-y-1.5">
      <p class="text-xs font-semibold uppercase tracking-widest" style="color: var(--accent);">
        Algoritmo FSRS (90% retención objetivo)
      </p>
      <h1 class="font-editorial text-2xl font-semibold" style="color: var(--text-primary);">
        Repaso Espaciado
      </h1>
      <p class="text-xs leading-relaxed" style="color: var(--text-secondary);">
        Incluye los ejercicios que fallaste y las frases, vocabulario o falsos amigos que enviaste con «+ FSRS». En escritorio puedes calificar con teclas 1–4.
      </p>
    </header>

    <!-- Tarjeta activa -->
    <section v-if="currentCard" class="editorial-card p-5 space-y-4">
      <div class="flex items-center justify-between gap-2 text-xs" style="color: var(--text-secondary);">
        <span class="font-semibold uppercase tracking-wider" style="color: var(--accent);">
          {{ currentCard.unitId }} · {{ currentCard.category }} · Quedan {{ dueSrsCards.length }}
        </span>
        <button
          type="button"
          @click="removeFromFsrs(currentCard.itemId)"
          class="inline-flex items-center gap-1 hover:underline"
          style="color: var(--text-secondary);"
          title="Quitar tarjeta del mazo FSRS"
        >
          <Trash2 class="w-3.5 h-3.5" /> Quitar
        </button>
      </div>

      <div class="editorial-subtle p-4 space-y-2">
        <p class="text-base font-semibold leading-snug" style="color: var(--text-primary);">
          {{ currentCard.prompt }}
        </p>
        <p v-if="currentCard.hint && !revealed" class="text-xs" style="color: var(--text-secondary);">
          Pista: {{ currentCard.hint }}
        </p>
      </div>

      <div v-if="!revealed" class="space-y-3">
        <CatalanKeypad @insert="insertChar" />
        <div class="flex flex-col sm:flex-row gap-2">
          <input
            v-model="userInput"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="Escribe tu respuesta (o pulsa Revelar para repaso mental)..."
            @keyup.enter="checkInput"
            class="editorial-input flex-1"
          />
          <button
            type="button"
            @click="checkInput"
            class="min-h-11 px-4 rounded-md text-xs font-medium text-white inline-flex items-center justify-center gap-1.5"
            style="background-color: var(--accent);"
          >
            <Eye class="w-4 h-4" />
            <span>{{ userInput.trim() ? 'Comprobar' : 'Revelar respuesta' }}</span>
          </button>
        </div>
      </div>

      <div v-else class="space-y-4">
        <div
          class="p-4 rounded-lg border space-y-2"
          :style="
            evalStatus === 'exact'
              ? 'border-color: var(--success); background-color: var(--success-soft);'
              : evalStatus === 'almost'
                ? 'border-color: var(--gold); background-color: var(--gold-soft);'
                : 'border-color: var(--border); background-color: var(--bg-page);'
          "
        >
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1">
              <p v-if="evalStatus === 'exact'" class="text-xs font-semibold" style="color: var(--success);">
                Respuesta exacta
              </p>
              <p v-else-if="evalStatus === 'almost'" class="text-xs font-semibold" style="color: var(--gold);">
                Casi exacto (fíjate en acento/apóstrofe)
              </p>
              <p class="text-lg font-semibold" style="color: var(--text-primary);">
                {{ currentCard.answer }}
              </p>
              <p v-if="currentCard.pron" class="font-phonetic text-xs" style="color: var(--gold);">
                {{ currentCard.pron }}
              </p>
              <p v-if="currentCard.hint" class="text-xs" style="color: var(--text-secondary);">
                {{ currentCard.hint }}
              </p>
            </div>
            <AudioButtons
              v-if="currentCard.speak || currentCard.answer"
              :text="currentCard.speak || currentCard.answer"
              :id-prefix="`fsrs-${currentCard.itemId}`"
              show-loop
            />
          </div>
        </div>

        <div class="space-y-2">
          <p class="text-xs font-medium" style="color: var(--text-secondary);">
            ¿Cómo de fácil fue recordarlo? (FSRS ajustará tu próximo intervalo):
          </p>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              v-for="btn in ratingButtons"
              :key="btn.key"
              type="button"
              @click="rate(btn.rating)"
              class="min-h-14 p-2.5 rounded-md border flex flex-col items-center justify-center gap-0.5 transition"
              :style="`border-color: ${btn.color}; background-color: ${btn.bg}; color: var(--text-primary);`"
            >
              <span class="text-xs font-semibold">{{ btn.key }}. {{ btn.label }}</span>
              <span v-if="previews" class="text-[11px] tabular-nums" style="color: var(--text-secondary);">
                {{ previews[btn.rating] }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Estado al día -->
    <section v-else class="editorial-card p-8 text-center space-y-2">
      <CheckCircle2 class="w-8 h-8 mx-auto" :stroke-width="1.5" style="color: var(--success);" />
      <h2 class="font-editorial text-xl font-semibold" style="color: var(--text-primary);">
        Sin tarjetas vencidas por ahora
      </h2>
      <p class="text-xs max-w-md mx-auto leading-relaxed" style="color: var(--text-secondary);">
        Cada vez que falles un ejercicio o pulses «+ FSRS» en un ejemplo, palabra o falso amigo, aparecerá aquí con intervalos calculados por FSRS.
      </p>
    </section>

    <!-- Próximas tarjetas programadas -->
    <section v-if="upcomingSrsCards.length" class="editorial-card p-5 space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="font-editorial text-lg font-semibold flex items-center gap-2" style="color: var(--text-primary);">
          <RotateCw class="w-4 h-4" style="color: var(--accent);" />
          Próximos repasos programados ({{ upcomingSrsCards.length }})
        </h2>
      </div>

      <div class="divide-y" style="border-color: var(--border);">
        <div
          v-for="c in upcomingSrsCards.slice(0, 15)"
          :key="c.itemId"
          class="py-2.5 flex items-center justify-between gap-3 text-xs"
          style="border-color: var(--border);"
        >
          <div class="min-w-0">
            <p class="font-semibold truncate" style="color: var(--text-primary);">{{ c.answer }}</p>
            <p class="truncate" style="color: var(--text-secondary);">{{ c.prompt }}</p>
          </div>
          <span
            class="shrink-0 px-2 py-1 rounded border text-[11px] font-medium tabular-nums"
            style="border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-secondary);"
          >
            en {{ formatIntervalHuman(c.card.due) }}
          </span>
        </div>
      </div>
    </section>
  </div>
</template>
