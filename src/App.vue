<script setup>
import { ref } from 'vue'
import { RouterView, RouterLink } from 'vue-router'
import { Moon, Sun, Gauge, Languages, Volume2 } from 'lucide-vue-next'
import { useTheme } from './composables/useTheme'
import { useSpeech } from './composables/useSpeech'
import DesktopSidebar from './components/DesktopSidebar.vue'
import BottomNav from './components/BottomNav.vue'
import AudioSpeedBar from './components/AudioSpeedBar.vue'

const { theme, showPhonetics, toggleTheme, togglePhonetics } = useTheme()
const { defaultRate } = useSpeech()
const showMobileAudioPanel = ref(false)
</script>

<template>
  <div class="min-h-screen pb-20 lg:pb-10 lg:pl-72">
    <DesktopSidebar />

    <!-- Barra superior editorial con control global de velocidad de audio -->
    <header
      class="sticky top-0 z-20 border-b"
      style="background-color: var(--bg-surface); border-color: var(--border);"
    >
      <div class="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <!-- Título en móvil -->
        <RouterLink to="/" class="lg:hidden flex items-baseline gap-1.5 min-w-0">
          <span class="font-editorial text-lg font-semibold truncate" style="color: var(--text-primary);">
            Curs de Català
          </span>
          <span class="text-[11px] font-semibold" style="color: var(--accent);">
            M0–B1
          </span>
        </RouterLink>

        <!-- Control de velocidad siempre visible en escritorio -->
        <div class="hidden lg:block">
          <AudioSpeedBar />
        </div>

        <!-- Acciones rápidas -->
        <div class="flex items-center gap-1.5 shrink-0">
          <!-- Botón rápido velocidad en móvil -->
          <button
            type="button"
            @click="showMobileAudioPanel = !showMobileAudioPanel"
            class="lg:hidden min-h-9 px-2.5 rounded-md border text-xs font-semibold tabular-nums inline-flex items-center gap-1"
            :style="
              showMobileAudioPanel
                ? 'border-color: var(--accent); background-color: var(--accent-soft); color: var(--accent);'
                : 'border-color: var(--border); background-color: var(--bg-subtle); color: var(--text-primary);'
            "
            title="Velocidad y voz de audio"
          >
            <Gauge class="w-3.5 h-3.5" :stroke-width="1.5" />
            <span>{{ Math.round(defaultRate * 100) }}%</span>
          </button>

          <button
            type="button"
            @click="togglePhonetics"
            class="min-h-9 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1"
            :style="
              showPhonetics
                ? 'border-color: var(--gold); background-color: var(--gold-soft); color: var(--text-primary);'
                : 'border-color: var(--border); background-color: var(--bg-surface); color: var(--text-secondary);'
            "
            title="Mostrar u ocultar guía fonética [ə]"
          >
            <span class="font-phonetic text-[11px]">[ə]</span>
            <span class="hidden sm:inline">Fonética</span>
          </button>

          <button
            type="button"
            @click="toggleTheme"
            class="min-h-9 min-w-9 rounded-md border inline-flex items-center justify-center"
            style="border-color: var(--border); background-color: var(--bg-surface); color: var(--text-primary);"
            :title="theme === 'paper' ? 'Cambiar a Modo Noche' : 'Cambiar a Modo Papel'"
          >
            <Sun v-if="theme === 'night'" class="w-4 h-4" :stroke-width="1.5" />
            <Moon v-else class="w-4 h-4" :stroke-width="1.5" />
          </button>
        </div>
      </div>

      <!-- Panel desplegable de velocidad de audio en móvil -->
      <div
        v-if="showMobileAudioPanel"
        class="lg:hidden px-4 py-3 border-t"
        style="border-color: var(--border); background-color: var(--bg-page);"
      >
        <AudioSpeedBar show-slider />
      </div>
    </header>

    <main class="max-w-5xl mx-auto px-4 py-6">
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <BottomNav />
  </div>
</template>
