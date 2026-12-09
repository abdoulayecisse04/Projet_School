<script setup lang="ts">
import { toastList } from '@/store';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-vue-next';

function removeToast(id: number) {
  const index = toastList.findIndex((toast) => toast.id === id);
  if (index !== -1) toastList.splice(index, 1);
}
</script>

<template>
  <div class="fixed top-4 right-4 z-50 flex flex-col gap-2 w-80">
    <TransitionGroup
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 translate-x-6"
      enter-to-class="opacity-100 translate-x-0"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0 translate-x-6"
    >
      <div
        v-for="t in toastList"
        :key="t.id"
        class="flex items-start gap-2.5 rounded-xl px-4 py-3 shadow-lift text-sm font-medium"
        :class="{
          'bg-emerald-600 text-white': t.kind === 'success',
          'bg-rose-600 text-white': t.kind === 'error',
          'bg-slate-800 text-white': t.kind === 'info',
        }"
      >
        <component :is="t.kind === 'success' ? CheckCircle2 : t.kind === 'error' ? AlertCircle : Info" :size="18" class="shrink-0 mt-0.5" />
        <span class="flex-1">{{ t.message }}</span>
        <button @click="removeToast(t.id)" class="opacity-70 hover:opacity-100">
          <X :size="15" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
