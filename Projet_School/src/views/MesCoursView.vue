<script setup lang="ts">
import { computed, ref } from 'vue';
import { Search, XCircle, Star } from 'lucide-vue-next';
import StatusBadge from '@/components/StatusBadge.vue';
import { currentUser, etudiants, formations, inscriptions, nbInscrits, inscrireEtudiant, annulerInscription, moyenneEtudiant, toast } from '@/store';

const user = currentUser()!;
const selectedStudentId = ref(user.role === 'etudiant' ? user.refId : etudiants.value[0]?.id ?? '');
const selectedStudent = computed(() => etudiants.value.find((student) => student.id === selectedStudentId.value));
const search = ref('');
const filtreCategorie = ref('');
const triPrix = ref<'asc' | 'desc' | ''>('');

const moyenne = computed(() => selectedStudentId.value ? moyenneEtudiant(selectedStudentId.value) : null);

const categories = [...new Set(formations.value.map((f) => f.categorie))].sort();

const catalogue = computed(() => {
  const q = search.value.trim().toLowerCase();
  let list = formations.value.filter((f) => (q ? `${f.titre} ${f.description} ${f.categorie}`.toLowerCase().includes(q) : true));
  if (filtreCategorie.value) list = list.filter((f) => f.categorie === filtreCategorie.value);
  if (triPrix.value === 'asc') list = [...list].sort((a, b) => a.prix - b.prix);
  if (triPrix.value === 'desc') list = [...list].sort((a, b) => b.prix - a.prix);
  return list;
});

const mesInscriptions = computed(() =>
  inscriptions.value
    .filter((i) => i.etudiantId === selectedStudentId.value)
    .flatMap((i) => {
      const formation = formations.value.find((f) => f.id === i.formationId);
      return formation ? [{ ...i, formation }] : [];
    })
);

const estInscrit = (fid: string) =>
  mesInscriptions.value.some((i) => i.formationId === fid && i.statut === 'validée');

async function sinscrire(fid: string) {
  if (!selectedStudentId.value) {
    toast('error', 'Aucun étudiant disponible pour cette inscription.');
    return;
  }
  const err = await inscrireEtudiant(selectedStudentId.value, fid);
  if (err) {
    toast('error', err);
    return;
  }
  toast('success', 'Votre inscription a bien été enregistrée.');
}
async function annuler(id: string) {
  if (confirm('Annuler cette inscription ?')) {
    const err = await annulerInscription(id);
    if (err) toast('error', err); else toast('info', 'Inscription annulée.');
  }
}
</script>

<template>
  <div class="space-y-6">
    <section class="card p-6 bg-gradient-to-r from-slate-900 to-brand-900 text-white border-0 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="font-display text-xl font-bold">
          {{ user.role === 'etudiant' ? 'Espace étudiant' : 'Parcours étudiant' }}
          <span v-if="selectedStudent">— {{ selectedStudent.prenom }} {{ selectedStudent.nom }}</span>
        </h2>
        <p class="text-slate-300 text-sm mt-1">Consultez le catalogue, inscrivez-vous et suivez vos notes.</p>
      </div>
      <div class="flex flex-wrap items-end gap-4">
        <div v-if="user.role !== 'etudiant'">
          <label class="block text-xs font-semibold text-slate-300 mb-1.5" for="student-profile">Étudiant consulté</label>
          <select id="student-profile" v-model="selectedStudentId" class="input !w-auto min-w-56 text-slate-800">
            <option v-for="student in etudiants" :key="student.id" :value="student.id">
              {{ student.prenom }} {{ student.nom }}
            </option>
          </select>
        </div>
        <div class="text-right">
        <p class="text-xs uppercase tracking-wide text-slate-400 font-semibold">
          {{ user.role === 'etudiant' ? 'Ma moyenne générale' : 'Moyenne générale' }}
        </p>
        <p class="font-display text-3xl font-bold text-teal-300">{{ moyenne !== null ? moyenne.toFixed(2) + ' / 20' : '—' }}</p>
        </div>
      </div>
    </section>

    <!-- Mes inscriptions -->
    <section class="card p-5">
      <h3 class="font-display font-bold text-slate-900 mb-4">Mes inscriptions</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div v-for="i in mesInscriptions" :key="i.id" class="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-slate-800 truncate">{{ i.formation.titre }}</p>
            <p class="text-xs text-slate-400">{{ i.formation.categorie }} · {{ i.dateInscription }}</p>
          </div>
          <span v-if="i.note !== null" class="badge bg-amber-50 text-amber-700 border border-amber-200"><Star :size="11" /> {{ i.note }}/20</span>
          <StatusBadge :text="i.statut" />
          <button v-if="i.statut === 'validée'" class="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" @click="annuler(i.id)">
            <XCircle :size="17" />
          </button>
        </div>
        <p v-if="!mesInscriptions.length" class="md:col-span-2 py-6 text-center text-sm text-slate-400">
          Vous n'avez aucune inscription. Choisissez une formation dans le catalogue ci-dessous.
        </p>
      </div>
    </section>

    <!-- Catalogue -->
    <section class="space-y-4">
      <div class="flex flex-wrap items-center gap-3">
        <div class="relative w-full sm:w-72">
          <Search :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input v-model="search" type="search" placeholder="Rechercher une formation…" class="input pl-10" />
        </div>
        <select v-model="filtreCategorie" class="input !w-auto">
          <option value="">Toutes les catégories</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </select>
        <select v-model="triPrix" class="input !w-auto">
          <option value="">Trier par prix</option>
          <option value="asc">Prix croissant</option>
          <option value="desc">Prix décroissant</option>
        </select>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <article v-for="f in catalogue" :key="f.id" class="card p-5 flex flex-col hover:shadow-lift hover:-translate-y-0.5 transition-all duration-300">
          <div class="flex items-start justify-between gap-2">
            <h4 class="font-display font-bold text-slate-900 leading-snug">{{ f.titre }}</h4>
            <StatusBadge :text="f.statut" />
          </div>
          <p class="text-xs text-brand-600 font-semibold mt-1">{{ f.categorie }} · {{ f.dureeHeures }} h</p>
          <p class="text-sm text-slate-500 mt-2 line-clamp-2 flex-1">{{ f.description }}</p>
          <div class="mt-3 flex items-center justify-between text-xs text-slate-400">
            <span>{{ f.dateDebut }} → {{ f.dateFin }}</span>
            <span>{{ nbInscrits(f.id) }}/{{ f.capaciteMax }} inscrits</span>
          </div>
          <div class="mt-4 flex items-center justify-between gap-2">
            <span class="font-display font-bold text-lg text-slate-900">{{ f.prix }} €</span>
            <button v-if="estInscrit(f.id)" class="btn-ghost !cursor-default" disabled>Inscrit</button>
            <button v-else class="btn-primary" :disabled="!selectedStudentId || f.statut !== 'ouverte' || nbInscrits(f.id) >= f.capaciteMax" @click="sinscrire(f.id)">
              S'inscrire
            </button>
          </div>
        </article>
        <p v-if="!catalogue.length" class="md:col-span-2 xl:col-span-3 py-10 text-center text-sm text-slate-400 card">Aucune formation ne correspond à votre recherche.</p>
      </div>
    </section>
  </div>
</template>
