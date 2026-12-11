<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ title: string; subtitle?: string; items: { name: string; value: number }[]; color?: string }>();

const palette = ['#1d75eb', '#0d9488', '#f59e0b', '#e11d48', '#7c3aed', '#0ea5e9', '#84cc16'];
const total = computed(() => props.items.reduce((a, i) => a + i.value, 0) || 1);

const segments = computed(() => {
  let acc = 0;
  return props.items.map((it, idx) => {
    const frac = it.value / total.value;
    const start = acc * 2 * Math.PI;
    acc += frac;
    const end = acc * 2 * Math.PI;
    const large = frac > 0.5 ? 1 : 0;
    const [x1, y1] = [80 + 70 * Math.cos(start - Math.PI / 2), 80 + 70 * Math.sin(start - Math.PI / 2)];
    const [x2, y2] = [80 + 70 * Math.cos(end - Math.PI / 2), 80 + 70 * Math.sin(end - Math.PI / 2)];
    return { d: `M 80 80 L ${x1} ${y1} A 70 70 0 ${large} 1 ${x2} ${y2} Z`, color: props.color ?? palette[idx % palette.length], ...it, pct: Math.round(frac * 100) };
  });
});
</script>

<template>
  <div class="card p-5">
    <h3 class="font-display font-bold text-slate-900">{{ title }}</h3>
    <p v-if="subtitle" class="text-xs text-slate-400 mt-0.5">{{ subtitle }}</p>
    <div class="flex items-center gap-6 mt-4 flex-wrap">
      <svg viewBox="0 0 160 160" class="w-40 h-40 shrink-0 -rotate-0">
        <circle cx="80" cy="80" r="70" fill="none" stroke="#f1f5f9" stroke-width="20" />
        <path
          v-for="(s, i) in segments"
          :key="i"
          :d="s.d"
          :fill="s.color"
          class="transition-all duration-700 ease-out hover:opacity-80"
          style="transform-origin: 80px 80px"
        />
        <circle cx="80" cy="80" r="48" fill="white" />
        <text x="80" y="76" text-anchor="middle" class="fill-slate-900 font-bold" style="font-size: 20px">{{ total }}</text>
        <text x="80" y="93" text-anchor="middle" class="fill-slate-400" style="font-size: 10px">total</text>
      </svg>
      <ul class="flex-1 space-y-2 min-w-[160px]">
        <li v-for="(s, i) in segments" :key="i" class="flex items-center gap-2 text-sm">
          <span class="h-3 w-3 rounded-full shrink-0" :style="{ background: s.color }" />
          <span class="text-slate-600 flex-1 truncate">{{ s.name }}</span>
          <span class="font-semibold text-slate-900">{{ s.value }}</span>
          <span class="text-xs text-slate-400 w-10 text-right">{{ s.pct }}%</span>
        </li>
      </ul>
    </div>
  </div>
</template>
