<script setup>
import { ref } from 'vue'
import { Copy, Check } from 'lucide-vue-next'

defineProps({
  prompts: { type: Object, required: true },
})

const copiedKey = ref(null)

const cards = [
  { key: 'roleplay', label: '01 · Roleplay Hablado (Gemini Live)', desc: 'Escenario real en Barcelona a ritmo pausado con corrección breve.' },
  { key: 'bilingual_quiz', label: '02 · Cuestionario Interactivo (ES ↔ CA)', desc: 'Evaluación progresiva turno por turno sin spoilers.' },
  { key: 'spoken_glossary', label: '03 · Glosario Hablado en Contexto', desc: 'Práctica en voz alta construyendo frases completas.' },
]

async function copyPrompt(key, text) {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 2000)
  } catch {
    // fallback silencioso
  }
}
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
    <article
      v-for="card in cards"
      :key="card.key"
      class="editorial-card p-4 flex flex-col justify-between gap-3"
    >
      <div class="space-y-1.5">
        <h3 class="text-sm font-semibold" style="color: var(--text-primary);">
          {{ card.label }}
        </h3>
        <p class="text-xs" style="color: var(--text-secondary);">
          {{ card.desc }}
        </p>
        <pre
          class="editorial-subtle p-3 text-xs whitespace-pre-wrap font-sans leading-relaxed max-h-44 overflow-y-auto"
          style="color: var(--text-primary);"
        >{{ prompts[card.key] }}</pre>
      </div>

      <button
        type="button"
        @click="copyPrompt(card.key, prompts[card.key])"
        class="w-full min-h-10 rounded-md border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition"
        :style="
          copiedKey === card.key
            ? 'border-color: var(--success); background-color: var(--success-soft); color: var(--success);'
            : 'border-color: var(--accent); background-color: var(--accent); color: #FFFFFF;'
        "
      >
        <Check v-if="copiedKey === card.key" class="w-4 h-4" :stroke-width="1.5" />
        <Copy v-else class="w-4 h-4" :stroke-width="1.5" />
        <span>{{ copiedKey === card.key ? 'Copiado para pegar en Gemini' : 'Copiar prompt' }}</span>
      </button>
    </article>
  </div>
</template>
