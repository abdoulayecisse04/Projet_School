<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ title: string; subtitle?: string; items: { name: string; value: number }[] }>();

const w = 560;
const h = 200;
const pad = 28;
const pts = computed(() => {
  const items = props.items.slice(0, 12);
  const max = Math.max(...items.map((i) => i.value), 1);
  const step = items.length > 1 ? (w - pad * 2) / (items.length - 1) : 0;
  return items.map((it, i) => ({ x: pad + i * step, y: h - pad - (it.value / max) * (h - pad * 2), ...it }));
});
const line = computed(() => pts.value.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' '));
const area = computed(() => `${line.value} L ${pts.value.at(-1)?.x ?? pad} ${h - pad} L ${pad} ${h - pad} Z`);
const maxY = computed(() => Math.max(...props.items.map((i) => i.value), 1));
</script>

<template>
  <div class="card p-5">
    <h3 class="font-display font-bold text-slate-900">{{ title }}</h3>
    <p v-if="subtitle" class="text-xs text-slate-400 mt-0.5">{{ subtitle }}</p>
    <svg :viewBox="`0 0 ${w} ${h}`" class="w-full mt-3">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1d75eb" stop-opacity="0.25" />
          <stop offset="100%" stop-color="#1d75eb" stop-opacity="0" />
        </linearGradient>
      </defs>
      <template v-if="pts.length > 1">
        <path :d="area" fill="url(#areaGrad)" />
        <path :d="line" fill="none" stroke="#1d75eb" stroke-width="2.5" stroke-linecap="round" />
        <circle v-for="(p, i) in pts" :key="i" :cx="p.x" :cy="p.y" r="4" fill="white" stroke="#1d75eb" stroke-width="2.5" />
      </template>
      <text v-else x="50%" y="50%" text-anchor="middle" class="fill-slate-400" style="font-size: 13px">Aucune donnée</text>
      <text :x="pad" :y="h - 8" class="fill-slate-400" style="font-size: 10px">{{ items[0]?.name ?? '' }}</text>
      <text v-if="items.length" :x="w - pad" :y="h - 8" text-anchor="end" class="fill-slate-400" style="font-size: 10px">{{ items[Math.min(11, items.length - 1)]?.name ?? '' }}</text>
      <text :x="pad" :y="16" class="fill-slate-400" style="font-size: 10px">max {{ maxY }}</text>
    </svg>
  </div>
</template>
