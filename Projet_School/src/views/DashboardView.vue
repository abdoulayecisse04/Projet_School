<script setup lang="ts">
import { computed } from 'vue';
import { currentUser, stats, moyenneEtudiant, inscriptionsEtudiant, formationById, toast } from '@/store';
import StatCard from '@/components/StatCard.vue';
import DonutChart from '@/components/DonutChart.vue';
import BarChart from '@/components/BarChart.vue';
import LineChart from '@/components/LineChart.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import type { Role } from '@/types';

const user = currentUser()!;

const greeting = computed(() => {
  const h = new Date().getHours();
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
});

const topFormationsItems = computed(() =>
  stats.value.topFormations.map((t) => ({ name: t.formation.titre, value: t.nombre }))
);

const etuMoyenne = computed(() => (user.role === 'etudiant' ? moyenneEtudiant(user.refId) : null));
const etuInscriptions = computed(() =>
  user.role === 'etudiant'
    ? inscriptionsEtudiant(user.refId)
        .filter((i) => i.statut === 'Confirmée')
        .map((i) => ({ ...i, formation: formationById(i.formationId)! }))
        .slice(0, 5)
    : []
);
</script>

<template>
  <div class="space-y-6">
    <section>
      <h2 class="font-display text-2xl font-bold text-slate-900">{{ greeting }}, {{ user.prenom }} !</h2>
      <p class="text-slate-500 mt-1 text-sm">Voici un aperçu de l'activité de la plateforme.</p>
    </section>

    <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      <StatCard icon="students" label="Étudiants" :value="String(stats.totalEtudiants)" tone="brand" />
      <StatCard icon="trainers" label="Formateurs" :value="String(stats.totalFormateurs)" tone="teal" />
      <StatCard icon="courses" label="Formations" :value="String(stats.totalFormations)" tone="amber" />
      <StatCard icon="enrollments" label="Inscriptions" :value="String(stats.totalInscriptions)" tone="rose" />
      <StatCard icon="price" label="Prix moyen" :value="`${stats.prixMoyen.toFixed(0)} €`" tone="violet" />
      <StatCard icon="grade" label="Note moyenne" :value="stats.noteMoyenne.toFixed(1) + ' / 20'" tone="brand" />
    </section>

    <section class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <DonutChart title="Formations par catégorie" subtitle="Répartition des 30 formations" :items="stats.formationsParCategorie" />
      <BarChart title="Top 5 des formations" subtitle="Nombre d'inscriptions confirmées" :items="topFormationsItems" />
      <LineChart title="Volume d'inscriptions" subtitle="Évolution mensuelle des inscriptions" :items="stats.monthly" />
      <BarChart
        title="Top 5 des meilleurs étudiants"
        subtitle="Moyenne générale sur 20"
        :items="stats.topEtudiants.map((t) => ({ name: `${t.etudiant.prenom} ${t.etudiant.nom}`, value: Number(t.moyenne.toFixed(2)) }))"
        unit=" /20"
      />
    </section>

    <section v-if="user.role === 'etudiant'" class="card p-5">
      <h3 class="font-display font-bold text-slate-900 mb-4">Mes derniers cours</h3>
      <ul class="divide-y divide-slate-100">
        <li v-for="i in etuInscriptions" :key="i.id" class="flex items-center gap-3 py-3">
          <span class="h-9 w-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-sm shrink-0">
            {{ i.formation.titre[0] }}
          </span>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-slate-800 truncate">{{ i.formation.titre }}</p>
            <p class="text-xs text-slate-400">{{ i.formation.categorie }} · {{ i.formation.dureeHeures }} h</p>
          </div>
          <StatusBadge :text="i.note !== null ? `Note : ${i.note}/20` : 'En cours'" />
        </li>
        <li v-if="!etuInscriptions.length" class="py-6 text-center text-sm text-slate-400">
          Vous n'êtes inscrit à aucune formation pour le moment.
        </li>
      </ul>
    </section>

    <section v-if="user.role === 'etudiant'" class="card p-5">
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 class="font-display font-bold text-slate-900">Ma moyenne générale</h3>
          <p class="text-xs text-slate-400">Calculée sur l'ensemble de vos notes</p>
        </div>
        <p class="font-display text-3xl font-bold" :class="etuMoyenne !== null && etuMoyenne >= 10 ? 'text-emerald-600' : 'text-rose-500'">
          {{ etuMoyenne !== null ? etuMoyenne.toFixed(2) + ' / 20' : '—' }}
        </p>
      </div>
    </section>
  </div>
</template>
