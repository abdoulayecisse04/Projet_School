<script setup lang="ts">
import { computed } from 'vue';
import { X } from 'lucide-vue-next';

const props = defineProps<{ open: boolean; title: string; wide?: boolean }>();
const emit = defineEmits<{ (e: 'close'): void }>();

const panelClass = computed(() => (props.wide ? 'max-w-2xl' : 'max-w-md'));
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-150"
      leave-to-class="opacity-0"
    >
      <div v-if="open" class="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm" @click.self="emit('close')">
        <div
          class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] rounded-2xl bg-white shadow-lift"
          :class="panelClass"
        >
          <div class="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h3 class="font-display font-bold text-lg text-slate-900">{{ title }}</h3>
            <button class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition" @click="emit('close')">
              <X :size="18" />
            </button>
          </div>
          <div class="px-6 py-5 max-h-[70vh] overflow-y-auto">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
