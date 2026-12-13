<script setup>
import { CATALAN_CHARS } from '../composables/useProgress'

const emit = defineEmits(['insert'])
</script>

<template>
  <div
    class="flex flex-wrap items-center gap-1 p-1.5 rounded-md border"
    style="background-color: var(--bg-subtle); border-color: var(--border);"
    role="toolbar"
    aria-label="Caracteres catalanes"
  >
    <span class="text-[10px] font-semibold uppercase tracking-wider px-1.5" style="color: var(--text-secondary);">
      Català
    </span>
    <button
      v-for="ch in CATALAN_CHARS"
      :key="ch"
      type="button"
      @mousedown.prevent
      @click="emit('insert', ch)"
      class="min-w-8 min-h-8 px-2 rounded border text-xs font-medium transition hover:opacity-85"
      style="background-color: var(--bg-surface); border-color: var(--border); color: var(--text-primary);"
    >
      {{ ch }}
    </button>
  </div>
</template>
