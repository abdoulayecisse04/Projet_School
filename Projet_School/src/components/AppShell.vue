<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { GraduationCap, LayoutDashboard, Users, UserCog, BookOpen, ClipboardList, LogOut, Menu, X, ShieldCheck, Briefcase, School, KeyRound } from 'lucide-vue-next';
import { currentUser, logout, toast } from '@/store';
import type { Role } from '@/types';

const route = useRoute();
const router = useRouter();
const sidebarOpen = ref(false);

interface NavItem { name: string; to: string; icon: unknown }
const adminNav: NavItem[] = [
  { name: 'Tableau de bord', to: '/', icon: LayoutDashboard },
  { name: 'Étudiants', to: '/etudiants', icon: Users },
  { name: 'Formateurs', to: '/formateurs', icon: UserCog },
  { name: 'Formations', to: '/formations', icon: BookOpen },
  { name: 'Inscriptions', to: '/inscriptions', icon: ClipboardList },
  { name: 'Comptes', to: '/utilisateurs', icon: KeyRound },
];
const formateurNav: NavItem[] = [
  { name: 'Tableau de bord', to: '/', icon: LayoutDashboard },
  { name: 'Mes formations', to: '/mes-formations', icon: Briefcase },
];
const etudiantNav: NavItem[] = [
  { name: 'Tableau de bord', to: '/', icon: LayoutDashboard },
  { name: 'Mes cours', to: '/mes-cours', icon: School },
];

const visibleNav = computed(() => {
  const role = currentUser()?.role;
  if (role === 'admin') return adminNav;
  if (role === 'formateur') return formateurNav;
  if (role === 'etudiant') return etudiantNav;
  return [];
});

const roleLabels: Record<Role, string> = { admin: 'Administrateur', formateur: 'Formateur', etudiant: 'Étudiant' };

async function onLogout() {
  await logout();
  toast('info', 'Vous avez été déconnecté.');
  router.push('/login');
}
</script>

<template>
  <div class="min-h-screen flex">
    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-slate-300 flex flex-col transition-transform duration-300 lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex items-center gap-2.5 px-5 h-16 border-b border-white/10">
        <span class="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 flex items-center justify-center text-white">
          <GraduationCap :size="20" />
        </span>
        <div>
          <p class="text-white font-display font-bold leading-tight">FormaSchool</p>
          <p class="text-[11px] text-slate-400">Gestion de formations</p>
        </div>
        <button class="ml-auto lg:hidden text-slate-400 hover:text-white" @click="sidebarOpen = false"><X :size="20" /></button>
      </div>

      <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <RouterLink
          v-for="item in visibleNav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200"
          :class="route.path === item.to ? 'bg-white/10 text-white shadow-inner' : 'hover:bg-white/5 hover:text-white'"
          @click="sidebarOpen = false"
        >
          <component :is="item.icon" :size="18" :class="route.path === item.to ? 'text-teal-400' : 'text-slate-400'" />
          {{ item.name }}
        </RouterLink>
      </nav>

      <div class="p-4 border-t border-white/10">
        <div class="flex items-center gap-3 mb-3">
          <span class="h-9 w-9 rounded-full bg-gradient-to-br from-brand-400 to-teal-400 flex items-center justify-center text-white text-sm font-bold shrink-0">
            {{ currentUser()!.prenom[0] }}{{ currentUser()!.nom[0] }}
          </span>
          <div class="min-w-0">
            <p class="text-sm text-white font-semibold truncate">{{ currentUser()!.prenom }} {{ currentUser()!.nom }}</p>
            <p class="text-xs text-teal-400 flex items-center gap-1">
              <ShieldCheck :size="11" /> {{ roleLabels[currentUser()!.role] }}
            </p>
          </div>
        </div>
        <button class="btn w-full bg-white/10 text-slate-200 hover:bg-white/15" @click="onLogout">
          <LogOut :size="16" /> Se déconnecter
        </button>
      </div>
    </aside>

    <div v-if="sidebarOpen" class="fixed inset-0 z-20 bg-slate-900/50 lg:hidden" @click="sidebarOpen = false" />

    <!-- Main -->
    <div class="flex-1 lg:pl-64 min-w-0">
      <header class="sticky top-0 z-10 h-16 bg-white/80 backdrop-blur border-b border-slate-200 flex items-center gap-3 px-5">
        <button class="lg:hidden btn-ghost !px-2.5" @click="sidebarOpen = true"><Menu :size="18" /></button>
        <h1 class="font-display font-bold text-slate-900 text-lg">
          {{ visibleNav.find((n) => n.to === route.path)?.name ?? 'Tableau de bord' }}
        </h1>
        <span class="ml-auto hidden sm:inline text-xs font-semibold text-slate-400 bg-slate-100 rounded-full px-3 py-1.5">
          MongoDB — données en ligne
        </span>
      </header>
      <main class="p-5 lg:p-8 max-w-7xl">
        <slot />
      </main>
    </div>
  </div>
</template>
