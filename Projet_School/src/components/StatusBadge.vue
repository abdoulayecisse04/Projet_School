<script setup lang="ts">
const props = defineProps<{ text: string; map?: Record<string, string> }>();

const palette: Record<string, string> = {
  Actif: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Inactif: 'bg-slate-100 text-slate-500 border border-slate-200',
  Suspendu: 'bg-rose-50 text-rose-600 border border-rose-200',
  'Diplômé': 'bg-brand-50 text-brand-700 border border-brand-200',
  Ouverte: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'Complète': 'bg-amber-50 text-amber-700 border border-amber-200',
  'Terminée': 'bg-brand-50 text-brand-700 border border-brand-200',
  'Annulée': 'bg-rose-50 text-rose-600 border border-rose-200',
  'Confirmée': 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'Débutant': 'bg-teal-50 text-teal-700 border border-teal-200',
  'Intermédiaire': 'bg-amber-50 text-amber-700 border border-amber-200',
  'Avancé': 'bg-rose-50 text-rose-600 border border-rose-200',
};
const cls = () => props.map?.[props.text] ?? palette[props.text] ?? 'bg-slate-100 text-slate-600 border border-slate-200';
</script>

<template>
  <span class="badge" :class="cls()">{{ text }}</span>
</template>
