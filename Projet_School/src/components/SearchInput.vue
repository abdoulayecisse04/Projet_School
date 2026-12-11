<script setup lang="ts">
import { Search } from 'lucide-vue-next';

const props = defineProps<{ modelValue: string; placeholder?: string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>();
</script>

<template>
  <div class="relative">
    <Search :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    <input
      :value="modelValue"
      type="search"
      :placeholder="placeholder ?? 'Rechercher…'"
      class="input pl-10"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
  </div>
</template>
