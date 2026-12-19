import { createApp } from 'vue';
import App from './App.vue';
import { router } from '@/router';
import { restoreSession } from '@/store';
import './index.css';

async function start() {
  await restoreSession();
  createApp(App).use(router).mount('#app');
}

start();
