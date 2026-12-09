<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ title: string; subtitle?: string; items: { name: string; value: number }[]; unit?: string }>();

const max = computed(() => Math.max(...props.items.map((i) => i.value), 1));
</script>

<template>
  <div class="card p-5">
    <h3 class="font-display font-bold text-slate-900">{{ title }}</h3>
    <p v-if="subtitle" class="text-xs text-slate-400 mt-0.5">{{ subtitle }}</p>
    <div class="mt-5 space-y-4">
      <div v-for="(it, idx) in items" :key="idx">
        <div class="flex justify-between text-sm mb-1.5">
          <span class="text-slate-600 font-medium truncate pr-2">{{ it.name }}</span>
          <span class="font-bold text-slate-900 shrink-0">{{ it.value }}{{ unit }}</span>
        </div>
        <div class="h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            class="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-500 transition-all duration-700 ease-out"
            :style="{ width: `${(it.value / max) * 100}%` }"
          />
        </div>
      </div>
    </div>
  </div>
</template>
