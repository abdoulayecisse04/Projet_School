<script setup lang="ts">
import { computed, ref } from 'vue';
import { Plus, Pencil, Trash2, KeyRound } from 'lucide-vue-next';
import DataTable from '@/components/DataTable.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import ModalForm from '@/components/ModalForm.vue';
import SearchInput from '@/components/SearchInput.vue';
import { api } from '@/api';
import { utilisateurs, etudiants, formateurs, loadData, toast } from '@/store';
import type { Role } from '@/types';

const search = ref('');
const modalOpen = ref(false);
const editingId = ref<string | null>(null);
const formError = ref('');
const form = ref({
  email: '',
  password: '',
  role: 'etudiant' as Role,
  profilId: '',
  actif: true,
});

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase();
  return utilisateurs.value.filter((user) =>
    !query || `${user.email} ${user.role}`.toLowerCase().includes(query)
  );
});

const profiles = computed(() =>
  form.value.role === 'etudiant'
    ? etudiants.value.map((item) => ({ id: item.id, label: `${item.prenom} ${item.nom} - ${item.email}` }))
    : form.value.role === 'formateur'
      ? formateurs.value.map((item) => ({ id: item.id, label: `${item.prenom} ${item.nom} - ${item.email}` }))
      : []
);

function openCreate() {
  editingId.value = null;
  form.value = { email: '', password: '', role: 'etudiant', profilId: '', actif: true };
  formError.value = '';
  modalOpen.value = true;
}

function openEdit(user: any) {
  editingId.value = user.id;
  form.value = {
    email: user.email,
    password: '',
    role: user.role,
    profilId: user.refId || '',
    actif: user.actif !== false,
  };
  formError.value = '';
  modalOpen.value = true;
}

async function save() {
  formError.value = '';
  try {
    if (editingId.value) {
      await api(`/utilisateurs/${editingId.value}`, {
        method: 'PATCH',
        body: JSON.stringify({
          email: form.value.email,
          actif: form.value.actif,
          ...(form.value.password ? { password: form.value.password } : {}),
        }),
      });
      toast('success', 'Compte mis à jour.');
    } else {
      if (form.value.role !== 'admin' && !form.value.profilId) {
        formError.value = 'Sélectionnez le profil lié au compte.';
        return;
      }
      await api('/utilisateurs', {
        method: 'POST',
        body: JSON.stringify({
          email: form.value.email,
          password: form.value.password,
          role: form.value.role,
          profilId: form.value.role === 'admin' ? null : form.value.profilId,
          actif: form.value.actif,
        }),
      });
      toast('success', 'Compte créé.');
    }
    modalOpen.value = false;
    await loadData();
  } catch (error: any) {
    formError.value = error.message;
  }
}

async function remove(user: any) {
  if (!confirm(`Supprimer définitivement le compte ${user.email} ?`)) return;
  try {
    await api(`/utilisateurs/${user.id}`, { method: 'DELETE' });
    toast('info', 'Compte supprimé.');
    await loadData();
  } catch (error: any) {
    toast('error', error.message);
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center gap-3">
      <div class="w-full sm:w-80">
        <SearchInput v-model="search" placeholder="Rechercher un compte…" />
      </div>
      <button class="btn-primary ml-auto" @click="openCreate">
        <Plus :size="17" /> Nouveau compte
      </button>
    </div>

    <div class="card">
      <DataTable
        :columns="[
          { key: 'email', label: 'E-mail', sortable: true },
          { key: 'role', label: 'Rôle', sortable: true },
          { key: 'actif', label: 'Statut', sortable: true },
        ]"
        :rows="filtered"
        :sort-key="'email'"
        :sort-dir="'asc'"
        row-key="id"
        @sort="() => {}"
      >
        <template #cell-actif="{ row }">
          <StatusBadge :text="row.actif !== false ? 'actif' : 'inactif'" />
        </template>
        <template #cell-role="{ value }">
          <span class="text-sm font-medium text-slate-700">{{ value }}</span>
        </template>
        <template #actions="{ row }">
          <button class="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50" title="Modifier" @click="openEdit(row)">
            <Pencil :size="16" />
          </button>
          <button class="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50" title="Supprimer" @click="remove(row)">
            <Trash2 :size="16" />
          </button>
        </template>
      </DataTable>
    </div>

    <ModalForm :open="modalOpen" :title="editingId ? 'Modifier le compte' : 'Nouveau compte'" @close="modalOpen = false">
      <form class="space-y-4" @submit.prevent="save">
        <div>
          <label class="label">E-mail</label>
          <input v-model="form.email" type="email" class="input" required />
        </div>
        <div v-if="!editingId">
          <label class="label">Rôle</label>
          <select v-model="form.role" class="input" @change="form.profilId = ''">
            <option value="admin">Administrateur</option>
            <option value="formateur">Formateur</option>
            <option value="etudiant">Étudiant</option>
          </select>
        </div>
        <div v-if="!editingId && form.role !== 'admin'">
          <label class="label">Profil lié</label>
          <select v-model="form.profilId" class="input" required>
            <option value="" disabled>Choisir un profil…</option>
            <option v-for="profile in profiles" :key="profile.id" :value="profile.id">{{ profile.label }}</option>
          </select>
        </div>
        <div>
          <label class="label">{{ editingId ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe' }}</label>
          <div class="relative">
            <KeyRound :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="form.password" type="password" class="input pl-10" :required="!editingId" minlength="8" autocomplete="new-password" />
          </div>
        </div>
        <div>
          <label class="flex items-center gap-2 text-sm text-slate-700">
            <input v-model="form.actif" type="checkbox" class="rounded border-slate-300" />
            Compte actif
          </label>
        </div>
        <p v-if="formError" class="text-sm font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">{{ formError }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn-ghost" @click="modalOpen = false">Annuler</button>
          <button type="submit" class="btn-primary">{{ editingId ? 'Mettre à jour' : 'Créer' }}</button>
        </div>
      </form>
    </ModalForm>
  </div>
</template>
