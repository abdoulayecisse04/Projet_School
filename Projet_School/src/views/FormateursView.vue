<script setup lang="ts">
import { computed, ref } from 'vue';
import { Plus, Pencil, Trash2, BookOpen } from 'lucide-vue-next';
import DataTable from '@/components/DataTable.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import SearchInput from '@/components/SearchInput.vue';
import ModalForm from '@/components/ModalForm.vue';
import { sauvegarderFormateur, supprimerFormateur, formations, formateurs, toast } from '@/store';
import type { Formateur } from '@/types';

const search = ref('');
const sortKey = ref('nom');
const sortDir = ref<'asc' | 'desc'>('asc');
const modalOpen = ref(false);
const editingId = ref<string | null>(null);
const formError = ref('');
const empty = (): Formateur => ({ id: '', nom: '', prenom: '', email: '', specialite: '', statut: 'actif' });
const form = ref<Formateur>(empty());

const specialites = ['Développement Web', 'Data & IA', 'Cybersécurité', 'Cloud & DevOps', 'Marketing Digital', 'Design UX/UI', 'Gestion de projet', 'Réseaux & Systèmes'];

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  let list = [...formateurs.value];
  if (q) list = list.filter((f) => `${f.prenom} ${f.nom} ${f.email} ${f.specialite}`.toLowerCase().includes(q));
  const dir = sortDir.value === 'asc' ? 1 : -1;
  return list.sort((a, b) => {
    const ka = (a[sortKey.value as keyof Formateur] ?? '').toString().toLowerCase();
    const kb = (b[sortKey.value as keyof Formateur] ?? '').toString().toLowerCase();
    return ka < kb ? -dir : ka > kb ? dir : 0;
  });
});

function formationsDe(id: string) {
  return formations.value.filter((f) => f.formateurId === id);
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
function openEdit(f: Formateur) {
  editingId.value = f.id;
  form.value = { ...f };
  formError.value = '';
  modalOpen.value = true;
}
async function save() {
  const err = await sauvegarderFormateur({ ...form.value }, editingId.value ?? undefined);
  if (err) {
    formError.value = err;
    return;
  }
  modalOpen.value = false;
  toast('success', editingId.value ? 'Formateur mis à jour avec succès.' : 'Formateur ajouté avec succès.');
}
async function remove(f: Formateur) {
  const err = await supprimerFormateur(f.id);
  if (err) {
    toast('error', err);
    return;
  }
  toast('info', 'Formateur supprimé.');
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center gap-3">
      <div class="w-full sm:w-80"><SearchInput v-model="search" placeholder="Rechercher un formateur (nom, spécialité)…" /></div>
      <button class="btn-primary ml-auto" @click="openCreate"><Plus :size="17" /> Nouveau formateur</button>
    </div>

    <div class="card">
      <DataTable
        :columns="[
          { key: 'nom', label: 'Nom', sortable: true },
          { key: 'prenom', label: 'Prénom', sortable: true },
          { key: 'email', label: 'E-mail', sortable: true },
          { key: 'specialite', label: 'Spécialité', sortable: true },
          { key: 'statut', label: 'Statut', sortable: true },
          { key: 'formations', label: 'Formations', class: 'text-center' },
          { key: 'actions', label: '', class: 'text-right' },
        ]"
        :rows="filtered"
        :sort-key="sortKey"
        :sort-dir="sortDir"
        @sort="onSort"
      >
        <tr v-for="f in filtered" :key="f.id" class="border-b border-slate-50 last:border-0 hover:bg-brand-50/40 transition-colors">
          <td class="td font-semibold text-slate-900">{{ f.nom }}</td>
          <td class="td">{{ f.prenom }}</td>
          <td class="td text-slate-500">{{ f.email }}</td>
          <td class="td">{{ f.specialite }}</td>
          <td class="td"><StatusBadge :text="f.statut" /></td>
          <td class="td text-center">
            <span class="inline-flex items-center gap-1.5 text-sm text-slate-600">
              <BookOpen :size="14" class="text-brand-500" /> {{ formationsDe(f.id).length }}
            </span>
          </td>
          <td class="td text-right whitespace-nowrap">
            <button class="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition" @click="openEdit(f)"><Pencil :size="16" /></button>
            <button class="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" @click="remove(f)"><Trash2 :size="16" /></button>
          </td>
        </tr>
      </DataTable>
    </div>

    <ModalForm :open="modalOpen" :title="editingId ? 'Modifier le formateur' : 'Nouveau formateur'" @close="modalOpen = false">
      <form class="space-y-4" @submit.prevent="save">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Prénom</label><input v-model="form.prenom" class="input" required /></div>
          <div><label class="label">Nom</label><input v-model="form.nom" class="input" required /></div>
        </div>
        <div><label class="label">E-mail (unique)</label><input v-model="form.email" type="email" class="input" required placeholder="prenom.nom@ens.fr" /></div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="label">Spécialité</label>
            <select v-model="form.specialite" class="input">
              <option v-for="s in specialites" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>
          <div>
            <label class="label">Statut</label>
            <select v-model="form.statut" class="input">
              <option value="actif">actif</option>
              <option value="inactif">inactif</option>
            </select>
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
