<script setup>
import { useTheme } from '../composables/useTheme'
import AudioButtons from './AudioButtons.vue'

defineProps({
  tables: { type: Array, default: () => [] },
})

const { showPhonetics, showTranslations } = useTheme()
</script>

<template>
  <div class="space-y-4">
    <div v-for="table in tables" :key="table.id" class="editorial-card overflow-hidden">
      <div
        class="px-4 py-2.5 border-b text-xs font-semibold uppercase tracking-wider"
        style="background-color: var(--bg-subtle); border-color: var(--border); color: var(--text-secondary);"
      >
        {{ table.title }}
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b" style="border-color: var(--border); background-color: var(--bg-page);">
              <th
                v-for="(header, idx) in table.headers"
                :key="idx"
                class="px-3.5 py-2.5 text-xs font-semibold"
                style="color: var(--text-secondary);"
              >
                {{ header }}
              </th>
              <th class="px-3 py-2.5 text-right text-xs font-semibold w-28" style="color: var(--text-secondary);">
                Audio
              </th>
            </tr>
          </thead>
          <tbody class="divide-y" style="border-color: var(--border);">
            <tr
              v-for="(row, rIdx) in table.rows"
              :key="rIdx"
              class="transition"
              style="border-color: var(--border);"
            >
              <td
                v-for="(cell, cIdx) in row.cells"
                :key="cIdx"
                class="px-3.5 py-3 align-top"
                :class="cIdx === 0 ? 'font-semibold' : ''"
                style="color: var(--text-primary);"
              >
                <div>{{ cell }}</div>
                <div
                  v-if="cIdx === row.cells.length - 1 && showPhonetics && row.pron"
                  class="font-phonetic text-[11px] mt-0.5"
                  style="color: var(--gold);"
                >
                  {{ row.pron }}
                </div>
                <div
                  v-if="cIdx === row.cells.length - 1 && showTranslations && row.es"
                  class="text-xs mt-0.5"
                  style="color: var(--text-secondary);"
                >
                  {{ row.es }}
                </div>
              </td>
              <td class="px-3 py-2.5 text-right align-top">
                <AudioButtons
                  v-if="row.speak"
                  :text="row.speak"
                  :id-prefix="`tbl-${table.id}-${rIdx}`"
                  compact
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
