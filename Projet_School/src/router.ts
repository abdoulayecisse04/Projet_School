import { createRouter, createWebHistory } from 'vue-router';
import type { Role } from '@/types';
import { currentUser } from '@/store';

import LoginView from '@/views/LoginView.vue';
import DashboardView from '@/views/DashboardView.vue';
import EtudiantsView from '@/views/EtudiantsView.vue';
import FormateursView from '@/views/FormateursView.vue';
import FormationsView from '@/views/FormationsView.vue';
import InscriptionsView from '@/views/InscriptionsView.vue';
import MesFormationsView from '@/views/MesFormationsView.vue';
import MesCoursView from '@/views/MesCoursView.vue';
import UtilisateursView from '@/views/UtilisateursView.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
    { path: '/', name: 'dashboard', component: DashboardView, meta: { roles: ['admin', 'formateur', 'etudiant'] } },
    { path: '/etudiants', name: 'etudiants', component: EtudiantsView, meta: { roles: ['admin'] } },
    { path: '/formateurs', name: 'formateurs', component: FormateursView, meta: { roles: ['admin'] } },
    { path: '/formations', name: 'formations', component: FormationsView, meta: { roles: ['admin'] } },
    { path: '/inscriptions', name: 'inscriptions', component: InscriptionsView, meta: { roles: ['admin'] } },
    { path: '/utilisateurs', name: 'utilisateurs', component: UtilisateursView, meta: { roles: ['admin'] } },
    { path: '/mes-formations', name: 'mes-formations', component: MesFormationsView, meta: { roles: ['formateur'] } },
    { path: '/mes-cours', name: 'mes-cours', component: MesCoursView, meta: { roles: ['etudiant'] } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  const user = currentUser();
  if (to.meta.public) {
    return user ? { name: 'dashboard' } : true;
  }
  if (!user) return { name: 'login' };
  const roles = to.meta.roles as Role[] | undefined;
  if (roles && !roles.includes(user.role)) return { name: 'dashboard' };
  return true;
});
