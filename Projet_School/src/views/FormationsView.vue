<script setup lang="ts">
import { computed, ref } from 'vue';
import { Plus, Pencil, Trash2, Users } from 'lucide-vue-next';
import DataTable from '@/components/DataTable.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import SearchInput from '@/components/SearchInput.vue';
import ModalForm from '@/components/ModalForm.vue';
import {
  formations, formateurs, nbInscrits, moyenneFormation,
  sauvegarderFormation, supprimerFormation, toast,
} from '@/store';
import type { Formation } from '@/types';

const search = ref('');
const filtreCategorie = ref('');
const filtreStatut = ref('');
const sortKey = ref('titre');
const sortDir = ref<'asc' | 'desc'>('asc');

const modalOpen = ref(false);
const editingId = ref<string | null>(null);
const formError = ref('');
const empty = (): Formation => ({
  id: '', titre: '', description: '', categorie: 'Développement', prix: 500, dureeHeures: 12,
  capaciteMax: 20, formateurId: '', dateDebut: new Date().toISOString().slice(0, 10),
  dateFin: new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10), statut: 'ouverte',
});
const form = ref<Formation>(empty());

const categories = [...new Set(formations.value.map((f) => f.categorie))].sort();
const statuts = ['ouverte', 'complète', 'terminée', 'archivée'];

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  let list = [...formations.value];
  if (q) list = list.filter((f) => `${f.titre} ${f.description} ${f.categorie}`.toLowerCase().includes(q));
  if (filtreCategorie.value) list = list.filter((f) => f.categorie === filtreCategorie.value);
  if (filtreStatut.value) list = list.filter((f) => f.statut === filtreStatut.value);
  const dir = sortDir.value === 'asc' ? 1 : -1;
  return list.sort((a, b) => {
    let ka: string | number = (a[sortKey.value as keyof Formation] ?? '').toString();
    let kb: string | number = (b[sortKey.value as keyof Formation] ?? '').toString();
    if (sortKey.value === 'prix' || sortKey.value === 'dureeHeures' || sortKey.value === 'capaciteMax') {
      ka = Number(ka); kb = Number(kb);
      return (ka as number) - (kb as number) === 0 ? 0 : (ka as number) < (kb as number) ? -dir : dir;
    }
    ka = ka.toLowerCase(); kb = kb.toLowerCase();
    return ka < kb ? -dir : ka > kb ? dir : 0;
  });
});

function formateurNom(id: string) {
  const f = formateurs.value.find((x) => x.id === id);
  return f ? `${f.prenom} ${f.nom}` : '—';
}
function remplissage(id: string, cap: number) {
  return Math.min(100, Math.round((nbInscrits(id) / cap) * 100));
}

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
function openEdit(f: Formation) {
  editingId.value = f.id;
  form.value = { ...f };
  formError.value = '';
  modalOpen.value = true;
}
async function save() {
  const err = await sauvegarderFormation({ ...form.value }, editingId.value ?? undefined);
  if (err) {
    formError.value = err;
    return;
  }
  modalOpen.value = false;
  toast('success', editingId.value ? 'Formation mise à jour avec succès.' : 'Formation créée avec succès.');
}
async function remove(f: Formation) {
  const err = await supprimerFormation(f.id);
  if (err) {
    toast('error', err);
    return;
  }
  toast('info', 'Formation supprimée.');
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center gap-3">
      <div class="w-full sm:w-72"><SearchInput v-model="search" placeholder="Rechercher une formation…" /></div>
      <select v-model="filtreCategorie" class="input !w-auto">
        <option value="">Toutes les catégories</option>
        <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
      </select>
      <select v-model="filtreStatut" class="input !w-auto">
        <option value="">Tous les statuts</option>
        <option v-for="s in statuts" :key="s" :value="s">{{ s }}</option>
      </select>
      <button class="btn-primary ml-auto" @click="openCreate"><Plus :size="17" /> Nouvelle formation</button>
    </div>

    <div class="card">
      <DataTable
        :columns="[
          { key: 'titre', label: 'Formation', sortable: true },
          { key: 'categorie', label: 'Catégorie', sortable: true },
          { key: 'formateur', label: 'Formateur' },
          { key: 'prix', label: 'Prix', sortable: true, class: 'text-right' },
          { key: 'dureeHeures', label: 'Durée', sortable: true, class: 'text-right' },
          { key: 'inscrits', label: 'Inscrits' },
          { key: 'statut', label: 'Statut', sortable: true },
          { key: 'actions', label: '', class: 'text-right' },
        ]"
        :rows="filtered"
        :sort-key="sortKey"
        :sort-dir="sortDir"
        @sort="onSort"
      >
        <tr v-for="f in filtered" :key="f.id" class="border-b border-slate-50 last:border-0 hover:bg-brand-50/40 transition-colors">
          <td class="td">
            <p class="font-semibold text-slate-900">{{ f.titre }}</p>
            <p class="text-xs text-slate-400">{{ f.dateDebut }} → {{ f.dateFin }}</p>
          </td>
          <td class="td">{{ f.categorie }}</td>
          <td class="td text-slate-500">{{ formateurNom(f.formateurId) }}</td>
          <td class="td text-right font-semibold">{{ f.prix }} €</td>
          <td class="td text-right text-slate-500">{{ f.dureeHeures }} h</td>
          <td class="td">
            <div class="flex items-center gap-2">
              <div class="w-16 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-500" :style="{ width: remplissage(f.id, f.capaciteMax) + '%' }" />
              </div>
              <span class="text-xs font-semibold text-slate-500">{{ nbInscrits(f.id) }}/{{ f.capaciteMax }}</span>
            </div>
          </td>
          <td class="td"><StatusBadge :text="f.statut" /></td>
          <td class="td text-right whitespace-nowrap">
            <button class="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition" @click="openEdit(f)"><Pencil :size="16" /></button>
            <button class="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" @click="remove(f)"><Trash2 :size="16" /></button>
          </td>
        </tr>
      </DataTable>
    </div>

    <ModalForm :open="modalOpen" :title="editingId ? 'Modifier la formation' : 'Nouvelle formation'" wide @close="modalOpen = false">
      <form class="space-y-4" @submit.prevent="save">
        <div><label class="label">Titre</label><input v-model="form.titre" class="input" required /></div>
        <div><label class="label">Description</label><textarea v-model="form.description" class="input" rows="2" /></div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label class="label">Catégorie</label>
            <select v-model="form.categorie" class="input">
              <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div><label class="label">Prix (€)</label><input v-model.number="form.prix" type="number" min="0" class="input" /></div>
          <div><label class="label">Durée (h)</label><input v-model.number="form.dureeHeures" type="number" min="1" class="input" /></div>
          <div><label class="label">Capacité max</label><input v-model.number="form.capaciteMax" type="number" min="1" class="input" /></div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="col-span-2">
            <label class="label">Formateur responsable</label>
            <select v-model="form.formateurId" class="input" required>
              <option value="" disabled>Choisir…</option>
              <option v-for="fo in formateurs" :key="fo.id" :value="fo.id">{{ fo.prenom }} {{ fo.nom }}</option>
            </select>
          </div>
          <div><label class="label">Début</label><input v-model="form.dateDebut" type="date" class="input" /></div>
          <div><label class="label">Fin</label><input v-model="form.dateFin" type="date" class="input" /></div>
        </div>
        <div>
          <label class="label">Statut</label>
          <select v-model="form.statut" class="input"><option v-for="s in statuts" :key="s" :value="s">{{ s }}</option></select>
        </div>
        <p v-if="formError" class="text-sm font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">{{ formError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn-ghost" @click="modalOpen = false">Annuler</button>
          <button type="submit" class="btn-primary">{{ editingId ? 'Enregistrer' : 'Créer' }}</button>
        </div>
      </form>
    </ModalForm>
  </div>
</template>
