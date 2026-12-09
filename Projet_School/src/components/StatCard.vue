<script setup lang="ts">
import { computed } from 'vue';
import { GraduationCap, BookOpen, Users, ClipboardList, Wallet, Star } from 'lucide-vue-next';

const props = defineProps<{ label: string; value: string; icon: 'students' | 'trainers' | 'courses' | 'enrollments' | 'price' | 'grade'; tone?: string }>();

const icons = { students: GraduationCap, trainers: Users, courses: BookOpen, enrollments: ClipboardList, price: Wallet, grade: Star };
const tones: Record<string, string> = {
  brand: 'bg-brand-50 text-brand-700',
  teal: 'bg-teal-50 text-teal-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
  violet: 'bg-violet-50 text-violet-700',
};
const tone = computed(() => tones[props.tone ?? 'brand']);
</script>

<template>
  <div class="card p-5 flex items-center gap-4 hover:shadow-lift hover:-translate-y-0.5 transition-all duration-300">
    <div class="h-12 w-12 rounded-xl flex items-center justify-center shrink-0" :class="tone">
      <component :is="icons[icon]" :size="22" />
    </div>
    <div class="min-w-0">
      <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">{{ label }}</p>
      <p class="text-2xl font-display font-bold text-slate-900 truncate">{{ value }}</p>
    </div>
  </div>
</template>
