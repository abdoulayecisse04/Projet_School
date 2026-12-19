<script setup lang="ts">
const props = defineProps<{ text: string; map?: Record<string, string> }>();

const palette: Record<string, string> = {
  actif: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  inactif: 'bg-slate-100 text-slate-500 border border-slate-200',
  ouverte: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  complète: 'bg-amber-50 text-amber-700 border border-amber-200',
  terminée: 'bg-brand-50 text-brand-700 border border-brand-200',
  archivée: 'bg-slate-100 text-slate-500 border border-slate-200',
  annulée: 'bg-rose-50 text-rose-600 border border-rose-200',
  validée: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
};
const cls = () => props.map?.[props.text] ?? palette[props.text] ?? 'bg-slate-100 text-slate-600 border border-slate-200';
</script>

<template>
  <span class="badge" :class="cls()">{{ text }}</span>
</template>
