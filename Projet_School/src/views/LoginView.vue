<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { GraduationCap, Mail, Lock, LogIn, ShieldCheck, Briefcase, School } from 'lucide-vue-next';
import { login, toast } from '@/store';

const router = useRouter();
const email = ref('');
const password = ref('');
const error = ref('');

const demoAccounts = [
  { role: 'Administrateur', email: 'admin@edutrack.local', password: 'Admin123!', icon: ShieldCheck, tone: 'text-brand-600 bg-brand-50' },
  { role: 'Formateur', email: 'formateur@edutrack.local', password: 'Form123!', icon: Briefcase, tone: 'text-teal-600 bg-teal-50' },
  { role: 'Étudiant', email: 'etudiant@edutrack.local', password: 'Etud123!', icon: School, tone: 'text-amber-600 bg-amber-50' },
];

function fill(e: string, p: string) {
  email.value = e;
  password.value = p;
  error.value = '';
}

async function submit() {
  error.value = '';
  if (!email.value || !password.value) {
    error.value = 'Veuillez renseigner votre e-mail et votre mot de passe.';
    return;
  }
  let user;
  try {
    user = await login(email.value, password.value);
  } catch (err: any) {
    error.value = err.message || 'Identifiants incorrects.';
    return;
  }
  if (!user) {
    error.value = 'Identifiants incorrects. Essayez un compte de démonstration.';
    return;
  }
  toast('success', `Bienvenue, ${user.prenom} !`);
  router.push('/');
}
</script>

<template>
  <div class="min-h-screen flex flex-col lg:flex-row">
    <!-- Panneau de marque -->
    <div class="relative lg:flex-1 bg-slate-900 text-white p-8 lg:p-14 flex flex-col justify-between overflow-hidden">
      <div class="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl" />
      <div class="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl" />
      <div class="relative">
        <div class="flex items-center gap-3">
          <span class="h-11 w-11 rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 flex items-center justify-center">
            <GraduationCap :size="24" />
          </span>
          <p class="font-display font-bold text-xl">FormaSchool</p>
        </div>
      </div>
      <div class="relative max-w-md my-10 lg:my-0">
        <h1 class="font-display text-3xl lg:text-4xl font-bold leading-tight">
          La plateforme de gestion de formations de votre école.
        </h1>
        <p class="mt-4 text-slate-300 leading-relaxed">
          Étudiants, formateurs, formations et inscriptions : un espace unique, clair et sécurisé,
          avec un tableau de bord et des statistiques en temps réel.
        </p>
        <ul class="mt-6 space-y-2 text-sm text-slate-300">
          <li class="flex items-center gap-2"><span class="h-1.5 w-1.5 rounded-full bg-teal-400" /> Rôles Administrateur, Formateur et Étudiant</li>
          <li class="flex items-center gap-2"><span class="h-1.5 w-1.5 rounded-full bg-teal-400" /> Statistiques et top des formations</li>
          <li class="flex items-center gap-2"><span class="h-1.5 w-1.5 rounded-full bg-teal-400" /> Recherche, filtrage et règles de gestion</li>
        </ul>
      </div>
      <p class="relative text-xs text-slate-500">Projet Master 1 — démonstration front-end</p>
    </div>

    <!-- Formulaire -->
    <div class="lg:w-[460px] flex items-center justify-center p-6 lg:p-10 bg-white">
      <div class="w-full max-w-sm">
        <h2 class="font-display text-2xl font-bold text-slate-900">Connexion</h2>
        <p class="text-sm text-slate-500 mt-1">Accédez à votre espace personnel.</p>

        <form class="mt-7 space-y-4" @submit.prevent="submit">
          <div>
            <label class="label" for="email">Adresse e-mail</label>
            <div class="relative">
              <Mail :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="email" v-model="email" type="email" class="input pl-10" placeholder="vous@ecole.fr" autocomplete="username" />
            </div>
          </div>
          <div>
            <label class="label" for="password">Mot de passe</label>
            <div class="relative">
              <Lock :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="password" v-model="password" type="password" class="input pl-10" placeholder="••••••••" autocomplete="current-password" />
            </div>
          </div>

          <p v-if="error" class="text-sm font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
            {{ error }}
          </p>

          <button type="submit" class="btn-primary w-full !py-3">
            <LogIn :size="17" /> Se connecter
          </button>
        </form>

        <div class="mt-8">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">Comptes de démonstration</p>
          <div class="space-y-2">
            <button
              v-for="acc in demoAccounts"
              :key="acc.email"
              class="w-full flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-2.5 text-left hover:border-brand-300 hover:bg-brand-50/50 transition group"
              @click="fill(acc.email, acc.password)"
            >
              <span class="h-8 w-8 rounded-lg flex items-center justify-center shrink-0" :class="acc.tone">
                <component :is="acc.icon" :size="15" />
              </span>
              <span class="flex-1 min-w-0">
                <span class="block text-sm font-semibold text-slate-800">{{ acc.role }}</span>
                <span class="block text-xs text-slate-400 truncate">{{ acc.email }} · {{ acc.password }}</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
