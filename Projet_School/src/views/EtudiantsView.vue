<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Plus, Pencil, Trash2, Filter } from 'lucide-vue-next';
import DataTable from '@/components/DataTable.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import SearchInput from '@/components/SearchInput.vue';
import ModalForm from '@/components/ModalForm.vue';
import { etudiants, sauvegarderEtudiant, supprimerEtudiant, toast } from '@/store';
import type { Etudiant } from '@/types';

const search = ref('');
const filtreNiveau = ref('');
const filtreStatut = ref('');
const sortKey = ref('nom');
const sortDir = ref<'asc' | 'desc'>('asc');

const modalOpen = ref(false);
const editingId = ref<string | null>(null);
const formError = ref('');
const empty = (): Etudiant => ({ id: '', nom: '', prenom: '', email: '', niveau: 'L1', statut: 'actif', createdAt: '' });
const form = ref<Etudiant>(empty());

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];
const statuts = ['actif', 'inactif'];

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  let list = [...etudiants.value];
  if (q) list = list.filter((e) => `${e.prenom} ${e.nom} ${e.email}`.toLowerCase().includes(q));
  if (filtreNiveau.value) list = list.filter((e) => e.niveau === filtreNiveau.value);
  if (filtreStatut.value) list = list.filter((e) => e.statut === filtreStatut.value);
  const dir = sortDir.value === 'asc' ? 1 : -1;
  return list.sort((a, b) => {
    const ka = (a[sortKey.value as keyof Etudiant] ?? '').toString().toLowerCase();
    const kb = (b[sortKey.value as keyof Etudiant] ?? '').toString().toLowerCase();
    return ka < kb ? -dir : ka > kb ? dir : 0;
  });
});

function onSort(key: string) {
  if (sortKey.value === key) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc';
  else {
    sortKey.value = key;
    sortDir.value = 'asc';
  }
}

function openCreate() {
  editingId.value = null;
  form.value = empty();
  formError.value = '';
  modalOpen.value = true;
}
function openEdit(e: Etudiant) {
  editingId.value = e.id;
  form.value = { ...e };
  formError.value = '';
  modalOpen.value = true;
}
async function save() {
  const err = await sauvegarderEtudiant({ ...form.value }, editingId.value ?? undefined);
  if (err) {
    formError.value = err;
    return;
  }
  modalOpen.value = false;
  toast('success', editingId.value ? 'Étudiant mis à jour avec succès.' : 'Étudiant ajouté avec succès.');
}
async function remove(e: Etudiant) {
  if (confirm(`Supprimer définitivement ${e.prenom} ${e.nom} ? Ses inscriptions seront également supprimées.`)) {
    const err = await supprimerEtudiant(e.id);
    if (err) toast('error', err); else toast('info', 'Étudiant supprimé.');
  }
}

const page = ref(1);
const perPage = 12;
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / perPage)));
watch([search, filtreNiveau, filtreStatut], () => (page.value = 1));
const paged = computed(() => filtered.value.slice((page.value - 1) * perPage, page.value * perPage));

</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center gap-3">
      <div class="w-full sm:w-72"><SearchInput v-model="search" placeholder="Rechercher un étudiant (nom, e-mail)…" /></div>
      <select v-model="filtreNiveau" class="input !w-auto">
        <option value="">Tous les niveaux</option>
        <option v-for="n in niveaux" :key="n" :value="n">{{ n }}</option>
      </select>
      <select v-model="filtreStatut" class="input !w-auto">
        <option value="">Tous les statuts</option>
        <option v-for="s in statuts" :key="s" :value="s">{{ s }}</option>
      </select>
      <span v-if="filtreNiveau || filtreStatut" class="text-xs text-slate-400 inline-flex items-center gap-1">
        <Filter :size="12" /> filtres actifs
      </span>
      <button class="btn-primary ml-auto" @click="openCreate"><Plus :size="17" /> Nouvel étudiant</button>
    </div>

    <div class="card">
      <DataTable
        :columns="[
          { key: 'nom', label: 'Nom', sortable: true },
          { key: 'prenom', label: 'Prénom', sortable: true },
          { key: 'email', label: 'E-mail', sortable: true },
          { key: 'niveau', label: 'Niveau', sortable: true },
          { key: 'statut', label: 'Statut', sortable: true },
          { key: 'createdAt', label: 'Créé le', sortable: true, class: 'text-right' },
          { key: 'actions', label: '', class: 'text-right' },
        ]"
        :rows="paged"
        :sort-key="sortKey"
        :sort-dir="sortDir"
        @sort="onSort"
      >
        <tr v-for="e in paged" :key="e.id" class="border-b border-slate-50 last:border-0 hover:bg-brand-50/40 transition-colors">
          <td class="td font-semibold text-slate-900">{{ e.nom }}</td>
          <td class="td">{{ e.prenom }}</td>
          <td class="td text-slate-500">{{ e.email }}</td>
          <td class="td"><StatusBadge :text="e.niveau" /></td>
          <td class="td"><StatusBadge :text="e.statut" /></td>
          <td class="td text-right text-slate-400 text-xs">{{ e.createdAt }}</td>
          <td class="td text-right whitespace-nowrap">
            <button class="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition" @click="openEdit(e)"><Pencil :size="16" /></button>
            <button class="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" @click="remove(e)"><Trash2 :size="16" /></button>
          </td>
        </tr>
      </DataTable>

      <div class="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm text-slate-500" v-if="pages > 1">
        <span>{{ filtered.length }} étudiant(s)</span>
        <div class="flex gap-1">
          <button class="btn-ghost !px-3 !py-1.5" :disabled="page === 1" @click="page--">Précédent</button>
          <span class="px-3 py-1.5 font-semibold text-slate-700">{{ page }} / {{ pages }}</span>
          <button class="btn-ghost !px-3 !py-1.5" :disabled="page === pages" @click="page++">Suivant</button>
        </div>
      </div>
    </div>

    <ModalForm :open="modalOpen" :title="editingId ? 'Modifier l’étudiant' : 'Nouvel étudiant'" @close="modalOpen = false">
      <form class="space-y-4" @submit.prevent="save">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Prénom</label><input v-model="form.prenom" class="input" required /></div>
          <div><label class="label">Nom</label><input v-model="form.nom" class="input" required /></div>
        </div>
        <div><label class="label">E-mail (unique)</label><input v-model="form.email" type="email" class="input" required placeholder="prenom.nom@mail.fr" /></div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="label">Niveau</label>
            <select v-model="form.niveau" class="input"><option v-for="n in niveaux" :key="n" :value="n">{{ n }}</option></select>
          </div>
          <div>
            <label class="label">Statut</label>
            <select v-model="form.statut" class="input"><option v-for="s in statuts" :key="s" :value="s">{{ s }}</option></select>
          </div>
        </div>
        <p v-if="formError" class="text-sm font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">{{ formError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn-ghost" @click="modalOpen = false">Annuler</button>
          <button type="submit" class="btn-primary">{{ editingId ? 'Enregistrer' : 'Ajouter' }}</button>
        </div>
      </form>
    </ModalForm>
  </div>
</template>
