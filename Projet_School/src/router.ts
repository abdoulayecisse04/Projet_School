import { createRouter, createWebHistory } from 'vue-router';
import { currentUser } from '@/store';

import LoginView from '@/views/LoginView.vue';
import DashboardView from '@/views/DashboardView.vue';
// import EtudiantsView from '@/views/EtudiantsView.vue';
// // import FormateursView from '@/views/FormateursView.vue';
// // import FormationsView from '@/views/FormationsView.vue';
// import InscriptionsView from '@/views/InscriptionsView.vue';
// import MesFormationsView from '@/views/MesFormationsView.vue';
// import MesCoursView from '@/views/MesCoursView.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
    { path: '/', name: 'dashboard', component: DashboardView },
    // { path: '/etudiants', name: 'etudiants', component: EtudiantsView },
    // { path: '/formateurs', name: 'formateurs', component: FormateursView },
    // { path: '/formations', name: 'formations', component: FormationsView },
    // { path: '/inscriptions', name: 'inscriptions', component: InscriptionsView },
    // { path: '/mes-formations', name: 'mes-formations', component: MesFormationsView },
    // { path: '/mes-cours', name: 'mes-cours', component: MesCoursView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  const user = currentUser();
  if (to.meta.public) {
    return user ? { name: 'dashboard' } : true;
  }
  if (!user) return { name: 'login' };
  return true;
});
