<script setup>
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { BookOpen, RotateCw, BookMarked, Library, Settings } from 'lucide-vue-next'
import { useProgress } from '../composables/useProgress'

const route = useRoute()
const { dueSrsCards } = useProgress()
const dueCount = computed(() => dueSrsCards.value.length)

const navItems = [
  { name: 'home', to: '/', label: 'Curso', icon: BookOpen },
  { name: 'review', to: '/review', label: 'Repaso', icon: RotateCw },
  { name: 'reference', to: '/reference', label: 'Guía', icon: BookMarked },
  { name: 'glossary', to: '/glossary', label: 'Glosario', icon: Library },
  { name: 'settings', to: '/settings', label: 'Ajustes', icon: Settings },
]

function isActive(name) {
  if (name === 'home') return route.name === 'home' || route.name === 'unit' || route.name === 'exam'
  return route.name === name
}
</script>

<template>
  <nav
    class="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t pb-safe"
    style="background-color: var(--bg-surface); border-color: var(--border);"
  >
    <div class="grid grid-cols-5">
      <RouterLink
        v-for="item in navItems"
        :key="item.name"
        :to="item.to"
        class="relative flex flex-col items-center justify-center min-h-14 py-1.5 text-[11px] font-medium transition"
        :style="{ color: isActive(item.name) ? 'var(--accent)' : 'var(--text-secondary)' }"
      >
        <div class="relative">
          <component :is="item.icon" class="w-5 h-5" :stroke-width="1.5" />
          <span
            v-if="item.name === 'review' && dueCount > 0"
            class="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-semibold flex items-center justify-center text-white"
            style="background-color: var(--error);"
          >
            {{ dueCount }}
          </span>
        </div>
        <span class="mt-0.5">{{ item.label }}</span>
      </RouterLink>
    </div>
  </nav>
</template>
