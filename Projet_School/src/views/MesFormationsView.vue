<script setup lang="ts">
import { computed, ref } from 'vue';
import { Users, Star, BookOpen, ChevronDown } from 'lucide-vue-next';
import StatusBadge from '@/components/StatusBadge.vue';
import {
  currentUser, formations, formateurs, inscriptions, etudiants,
  nbInscrits, moyenneFormation, attribuerNote, toast,
} from '@/store';

const user = currentUser()!;
const selectedFormateurId = ref(user.role === 'formateur' ? user.refId : formateurs.value[0]?.id ?? '');
const formateur = computed(() => formateurs.value.find((f) => f.id === selectedFormateurId.value));
const expanded = ref<string | null>(null);

const mesFormations = computed(() => {
  const trainer = formateur.value;
  return trainer ? formations.value.filter((f) => f.formateurId === trainer.id) : [];
});
const totalInscrits = computed(() => mesFormations.value.reduce((a, f) => a + nbInscrits(f.id), 0));

const moyennes = computed(() =>
  mesFormations.value.map((f) => moyenneFormation(f.id)).filter((m): m is number => m !== null)
);
const moyenneGlobale = computed(() =>
  moyennes.value.length ? (moyennes.value.reduce((a, b) => a + b, 0) / moyennes.value.length).toFixed(1) + ' / 20' : '—'
);

function inscritsDe(formationId: string) {
  return inscriptions.value
    .filter((i) => i.formationId === formationId)
    .flatMap((i) => {
      const etudiant = etudiants.value.find((e) => e.id === i.etudiantId);
      return etudiant ? [{ ...i, etudiant }] : [];
    });
}

async function onNote(inscriptionId: string, valeur: number | null) {
  if (valeur === null || Number.isNaN(valeur)) return;
  const err = await attribuerNote(inscriptionId, valeur);
  if (err) {
    toast('error', err);
    return;
  }
  toast('success', 'Note enregistrée.');
}
</script>

<template>
  <div class="space-y-6">
    <section class="card p-6 bg-gradient-to-r from-slate-900 to-brand-900 text-white border-0 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="font-display text-xl font-bold">
          {{ user.role === 'formateur' ? 'Espace formateur' : 'Formations par formateur' }}
          <span v-if="formateur">— {{ formateur.prenom }} {{ formateur.nom }}</span>
        </h2>
        <p v-if="formateur" class="text-slate-300 text-sm mt-1">
          Spécialité : {{ formateur.specialite }} · {{ mesFormations.length }} formation(s) sous sa responsabilité
        </p>
        <p v-else class="text-slate-300 text-sm mt-1">Aucun formateur disponible.</p>
      </div>
      <div v-if="user.role !== 'formateur' && formateurs.length" class="w-full sm:w-auto">
        <label class="block text-xs font-semibold text-slate-300 mb-1.5" for="trainer-profile">Formateur consulté</label>
        <select id="trainer-profile" v-model="selectedFormateurId" class="input !w-auto min-w-56 text-slate-800">
          <option v-for="trainer in formateurs" :key="trainer.id" :value="trainer.id">
            {{ trainer.prenom }} {{ trainer.nom }}
          </option>
        </select>
      </div>
    </section>

    <section class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="card p-5 flex items-center gap-4">
        <span class="h-11 w-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><BookOpen :size="20" /></span>
        <div><p class="text-xs font-semibold text-slate-400 uppercase">{{ user.role === 'formateur' ? 'Mes formations' : 'Formations du formateur' }}</p><p class="text-2xl font-display font-bold">{{ mesFormations.length }}</p></div>
      </div>
      <div class="card p-5 flex items-center gap-4">
        <span class="h-11 w-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center"><Users :size="20" /></span>
        <div><p class="text-xs font-semibold text-slate-400 uppercase">Étudiants inscrits</p><p class="text-2xl font-display font-bold">{{ totalInscrits }}</p></div>
      </div>
      <div class="card p-5 flex items-center gap-4">
        <span class="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Star :size="20" /></span>
        <div><p class="text-xs font-semibold text-slate-400 uppercase">Moyenne de mes formations</p><p class="text-2xl font-display font-bold">{{ moyenneGlobale }}</p></div>
      </div>
    </section>

    <section class="space-y-4">
      <div v-for="f in mesFormations" :key="f.id" class="card overflow-hidden">
        <button class="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-slate-50 transition" @click="expanded = expanded === f.id ? null : f.id">
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-slate-900">{{ f.titre }}</p>
            <p class="text-xs text-slate-400">{{ f.categorie }} · {{ f.dateDebut }} → {{ f.dateFin }}</p>
          </div>
          <StatusBadge :text="f.statut" />
          <span class="text-sm text-slate-500 hidden sm:block">{{ nbInscrits(f.id) }}/{{ f.capaciteMax }} inscrits</span>
          <span v-if="moyenneFormation(f.id) !== null" class="badge bg-amber-50 text-amber-700 border border-amber-200">Moy. {{ moyenneFormation(f.id)!.toFixed(1) }}/20</span>
          <ChevronDown :size="18" class="text-slate-400 transition-transform" :class="{ 'rotate-180': expanded === f.id }" />
        </button>

        <div v-if="expanded === f.id" class="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">Étudiants inscrits — attribution des notes</p>
          <div class="space-y-2">
            <div v-for="i in inscritsDe(f.id)" :key="i.id" class="flex flex-wrap items-center gap-3 bg-white rounded-xl border border-slate-100 px-4 py-3">
              <div class="flex-1 min-w-0">
                <p class="text-sm font-semibold text-slate-800">{{ i.etudiant.prenom }} {{ i.etudiant.nom }}</p>
                <p class="text-xs text-slate-400">{{ i.etudiant.niveau }} · inscrit le {{ i.dateInscription }}</p>
              </div>
              <StatusBadge :text="i.statut" />
              <input
                v-if="i.statut === 'validée'"
                :value="i.note ?? ''"
                type="number" min="0" max="20" step="0.5"
                placeholder="Note /20"
                class="input !w-28 text-center"
                @change="onNote(i.id, ($event.target as HTMLInputElement).valueAsNumber)"
              />
            </div>
            <p v-if="!inscritsDe(f.id).length" class="text-sm text-slate-400 py-4 text-center">Aucun étudiant inscrit.</p>
          </div>
        </div>
      </div>
      <p v-if="!mesFormations.length" class="card py-10 text-center text-sm text-slate-400">
        Aucune formation n’est associée à ce formateur.
      </p>
    </section>
  </div>
</template>
