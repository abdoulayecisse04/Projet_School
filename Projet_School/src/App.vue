<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { RouterView } from 'vue-router';
import ToastStack from '@/components/ToastStack.vue';
import AppShell from '@/components/AppShell.vue';
import { currentUser } from '@/store';

const route = useRoute();
const isLogin = computed(() => route.name === 'login');
const user = computed(() => currentUser());
</script>

<template>
  <AppShell v-if="!isLogin && user">
    <div :key="route.fullPath" class="page-enter">
      <RouterView />
    </div>
  </AppShell>
  <div v-else class="page-enter">
    <RouterView />
  </div>
  <ToastStack />
</template>
