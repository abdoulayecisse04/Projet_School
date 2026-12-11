<script setup lang="ts">
import { ArrowUpDown } from 'lucide-vue-next';

export interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  class?: string;
}

const props = defineProps<{
  columns: Column[];
  rows: Record<string, unknown>[];
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
}>();

const emit = defineEmits<{ (e: 'sort', key: string): void }>();

function cellClass(col: Column) {
  return col.class ?? '';
}
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full">
      <thead>
        <tr class="border-b border-slate-100">
          <th v-for="col in columns" :key="col.key" class="th" :class="cellClass(col)">
            <button
              v-if="col.sortable"
              class="inline-flex items-center gap-1 hover:text-brand-600 transition"
              @click="emit('sort', col.key)"
            >
              {{ col.label }}
              <ArrowUpDown :size="12" class="opacity-60" :class="{ 'text-brand-600': sortKey === col.key }" />
            </button>
            <template v-else>{{ col.label }}</template>
          </th>
        </tr>
      </thead>
      <tbody>
        <slot />
        <tr v-if="!rows.length">
          <td :colspan="columns.length" class="td text-center py-10 text-slate-400">Aucun résultat trouvé.</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
