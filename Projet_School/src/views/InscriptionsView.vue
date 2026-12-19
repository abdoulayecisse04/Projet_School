<script setup lang="ts">
import { computed, ref } from 'vue';
import { UserPlus, XCircle, Search } from 'lucide-vue-next';
import StatusBadge from '@/components/StatusBadge.vue';
import ModalForm from '@/components/ModalForm.vue';
import {
  etudiants, formations, inscriptions, nbInscrits,
  inscrireEtudiant, annulerInscription, toast,
} from '@/store';

const onglet = ref<'liste' | 'par-formation'>('liste');
const search = ref('');
const filtreFormation = ref('');
const filtreStatut = ref('');
const formationChoisie = ref('');

const modalOpen = ref(false);
const formError = ref('');
const form = ref({ etudiantId: '', formationId: '' });

const etudiantsActifs = computed(() => etudiants.value.filter((e) => e.statut === 'actif'));

const rows = computed(() => {
  const q = search.value.trim().toLowerCase();
  return inscriptions.value
    .map((i) => ({
      ...i,
      etudiant: etudiants.value.find((e) => e.id === i.etudiantId),
      formation: formations.value.find((f) => f.id === i.formationId),
    }))
    .filter((r) => r.etudiant && r.formation)
    .filter((r) => (q ? `${r.etudiant!.prenom} ${r.etudiant!.nom} ${r.formation!.titre}`.toLowerCase().includes(q) : true))
    .filter((r) => (filtreFormation.value ? r.formationId === filtreFormation.value : true))
    .filter((r) => (filtreStatut.value ? r.statut === filtreStatut.value : true))
    .sort((a, b) => b.dateInscription.localeCompare(a.dateInscription));
});

const etudiantsDeFormation = computed(() => {
  if (!formationChoisie.value) return [];
  return inscriptions.value
    .filter((i) => i.formationId === formationChoisie.value)
    .map((i) => ({ ...i, etudiant: etudiants.value.find((e) => e.id === i.etudiantId) }))
    .filter((r) => r.etudiant);
});

function openInscrire() {
  form.value = { etudiantId: '', formationId: '' };
  formError.value = '';
  modalOpen.value = true;
}
async function submitInscription() {
  if (!form.value.etudiantId || !form.value.formationId) {
    formError.value = 'Veuillez choisir un étudiant et une formation.';
    return;
  }
  const err = await inscrireEtudiant(form.value.etudiantId, form.value.formationId);
  if (err) {
    formError.value = err;
    return;
  }
  modalOpen.value = false;
  toast('success', 'Inscription enregistrée avec succès.');
}
async function annuler(id: string) {
  if (confirm('Annuler cette inscription ?')) {
    const err = await annulerInscription(id);
    if (err) toast('error', err); else toast('info', 'Inscription annulée.');
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex gap-2">
      <button class="btn" :class="onglet === 'liste' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'" @click="onglet = 'liste'">
        Toutes les inscriptions
      </button>
      <button class="btn" :class="onglet === 'par-formation' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'" @click="onglet = 'par-formation'">
        Étudiants par formation
      </button>
    </div>

    <!-- Liste complète -->
    <div v-if="onglet === 'liste'" class="space-y-4">
      <div class="flex flex-wrap items-center gap-3">
        <div class="relative w-full sm:w-72">
          <Search :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input v-model="search" type="search" placeholder="Rechercher (étudiant, formation)…" class="input pl-10" />
        </div>
        <select v-model="filtreFormation" class="input !w-auto">
          <option value="">Toutes les formations</option>
          <option v-for="f in formations" :key="f.id" :value="f.id">{{ f.titre }}</option>
        </select>
        <select v-model="filtreStatut" class="input !w-auto">
          <option value="">Tous les statuts</option>
          <option value="validée">validée</option>
          <option value="annulée">annulée</option>
        </select>
        <button class="btn-primary ml-auto" @click="openInscrire"><UserPlus :size="17" /> Nouvelle inscription</button>
      </div>

      <div class="card divide-y divide-slate-100">
        <div v-for="r in rows.slice(0, 50)" :key="r.id" class="flex items-center gap-3 px-4 py-3 hover:bg-brand-50/40 transition-colors">
          <span class="h-9 w-9 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-sm shrink-0">
            {{ r.etudiant!.prenom[0] }}{{ r.etudiant!.nom[0] }}
          </span>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-slate-800 truncate">{{ r.etudiant!.prenom }} {{ r.etudiant!.nom }}</p>
            <p class="text-xs text-slate-400 truncate">{{ r.formation!.titre }} · inscrit le {{ r.dateInscription }}</p>
          </div>
          <span v-if="r.note !== null" class="badge bg-brand-50 text-brand-700 border border-brand-200 hidden sm:inline-flex">Note : {{ r.note }}/20</span>
          <StatusBadge :text="r.statut" />
          <button v-if="r.statut === 'validée'" class="btn-danger !px-3 !py-1.5 !text-xs" @click="annuler(r.id)">
            <XCircle :size="14" /> Annuler
          </button>
        </div>
        <p v-if="!rows.length" class="py-10 text-center text-sm text-slate-400">Aucune inscription trouvée.</p>
        <p v-if="rows.length > 50" class="py-3 text-center text-xs text-slate-400">Affichage des 50 inscriptions les plus récentes sur {{ rows.length }}.</p>
      </div>
    </div>

    <!-- Par formation -->
    <div v-else class="space-y-4">
      <div class="max-w-md">
        <label class="label">Choisir une formation</label>
        <select v-model="formationChoisie" class="input">
          <option value="" disabled>Choisir une formation…</option>
          <option v-for="f in formations" :key="f.id" :value="f.id">
            {{ f.titre }} — {{ nbInscrits(f.id) }}/{{ f.capaciteMax }} inscrits
          </option>
        </select>
      </div>

      <div v-if="formationChoisie" class="card">
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <h3 class="font-display font-bold text-slate-900">
            {{ formations.find((f) => f.id === formationChoisie)!.titre }}
          </h3>
          <span class="text-sm text-slate-500">{{ nbInscrits(formationChoisie) }} / {{ formations.find((f) => f.id === formationChoisie)!.capaciteMax }} places occupées</span>
        </div>
        <div class="divide-y divide-slate-100">
          <div v-for="r in etudiantsDeFormation" :key="r.id" class="flex items-center gap-3 px-5 py-3">
            <span class="h-9 w-9 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center font-bold text-sm shrink-0">
              {{ r.etudiant!.prenom[0] }}{{ r.etudiant!.nom[0] }}
            </span>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-slate-800">{{ r.etudiant!.prenom }} {{ r.etudiant!.nom }}</p>
              <p class="text-xs text-slate-400">{{ r.etudiant!.email }}</p>
            </div>
            <StatusBadge :text="r.statut" />
          </div>
          <p v-if="!etudiantsDeFormation.length" class="py-8 text-center text-sm text-slate-400">Aucun étudiant inscrit à cette formation.</p>
        </div>
      </div>
    </div>

    <ModalForm :open="modalOpen" title="Nouvelle inscription" @close="modalOpen = false">
      <form class="space-y-4" @submit.prevent="submitInscription">
        <div>
          <label class="label">Étudiant</label>
          <select v-model="form.etudiantId" class="input" required>
            <option value="" disabled>Choisir un étudiant…</option>
            <option v-for="e in etudiantsActifs" :key="e.id" :value="e.id">{{ e.prenom }} {{ e.nom }} ({{ e.niveau }})</option>
          </select>
        </div>
        <div>
          <label class="label">Formation</label>
          <select v-model="form.formationId" class="input" required>
            <option value="" disabled>Choisir une formation…</option>
            <option v-for="f in formations" :key="f.id" :value="f.id">{{ f.titre }} — {{ nbInscrits(f.id) }}/{{ f.capaciteMax }}</option>
          </select>
        </div>
        <p class="text-xs text-slate-400 bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5">
          Règles : pas de double inscription à la même formation, capacité maximale respectée, formations ouvertes uniquement.
        </p>
        <p v-if="formError" class="text-sm font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">{{ formError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn-ghost" @click="modalOpen = false">Annuler</button>
          <button type="submit" class="btn-primary">Inscrire</button>
        </div>
      </form>
    </ModalForm>
  </div>
</template>
