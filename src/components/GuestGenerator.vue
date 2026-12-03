<template>
  <div class="generator-page">
    <header class="gen-header">
      <div class="header-top-row">
        <a href="/" class="back-link">
          <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
          Ver invitación
        </a>
        <div class="header-tools">
          <button
            type="button"
            class="tool-btn"
            :disabled="isLoading"
            @click="fetchInvitations"
            title="Recargar confirmaciones y canciones"
          >
            <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': isLoading }" aria-hidden="true"></i>
            Actualizar
          </button>
          <button
            type="button"
            class="tool-btn"
            :disabled="guestList.length === 0"
            @click="exportJson"
            title="Descargar respaldo JSON"
          >
            <i class="fa-solid fa-download" aria-hidden="true"></i>
            JSON
          </button>
          <input
            ref="jsonFileInput"
            type="file"
            accept=".json,application/json"
            class="sr-only-input"
            @change="handleJsonFileSelect"
          />
          <button
            type="button"
            class="tool-btn"
            :disabled="isSaving"
            @click="triggerJsonImport"
            title="Cargar respaldo JSON"
          >
            <i class="fa-solid fa-upload" aria-hidden="true"></i>
            Importar
          </button>
        </div>
      </div>

      <span class="gen-badge">NAYED 17 · PANEL ADMIN</span>
      <h1 class="gen-title">Invitaciones &amp; Karaoke</h1>
      <p class="gen-subtitle">
        Arma enlaces personalizados, revisa quién confirmó y gestiona las canciones del karaoke.
      </p>
    </header>

    <!-- Storage Warning if production database is not yet configured -->
    <div v-if="storageError" class="alert-banner">
      <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
      <strong> Atención:</strong> {{ storageError }}
    </div>

    <div v-if="importSuccess" class="success-banner">
      <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
      {{ importSuccess }}
    </div>

    <!-- Summary Stats Bar -->
    <section class="stats-grid" aria-label="Resumen del evento">
      <div class="stat-pill">
        <span class="stat-num">{{ guestList.length }}</span>
        <span class="stat-label">Total</span>
      </div>
      <div class="stat-pill stat-yes">
        <span class="stat-num">{{ yesCount }}</span>
        <span class="stat-label"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Asisten</span>
      </div>
      <div class="stat-pill stat-no">
        <span class="stat-num">{{ noCount }}</span>
        <span class="stat-label"><i class="fa-solid fa-circle-xmark" aria-hidden="true"></i> No van</span>
      </div>
      <div class="stat-pill stat-pending">
        <span class="stat-num">{{ pendingCount }}</span>
        <span class="stat-label"><i class="fa-solid fa-clock" aria-hidden="true"></i> Pendientes</span>
      </div>
      <div class="stat-pill stat-karaoke">
        <span class="stat-num">{{ karaokeList.length }}</span>
        <span class="stat-label"><i class="fa-solid fa-microphone-lines" aria-hidden="true"></i> Canciones</span>
      </div>
      <div class="stat-pill stat-photos">
        <span class="stat-num">{{ photoCount }}</span>
        <span class="stat-label"><i class="fa-solid fa-camera-retro" aria-hidden="true"></i> Fotos</span>
      </div>
    </section>

    <!-- Main Admin Tabs -->
    <nav class="main-tabs" aria-label="Secciones del panel">
      <button
        type="button"
        class="main-tab"
        :class="{ active: activeTab === 'guests' }"
        @click="activeTab = 'guests'"
      >
        <i class="fa-solid fa-users" aria-hidden="true"></i>
        Invitados ({{ guestList.length }})
      </button>
      <button
        type="button"
        class="main-tab"
        :class="{ active: activeTab === 'karaoke' }"
        @click="activeTab = 'karaoke'"
      >
        <i class="fa-solid fa-microphone-lines" aria-hidden="true"></i>
        Karaoke ({{ karaokeList.length }})
      </button>
    </nav>

    <!-- TAB 1: INVITADOS -->
    <template v-if="activeTab === 'guests'">
      <!-- Single Guest Quick Builder -->
      <section class="gen-card">
        <h2 class="section-heading">
          <i class="fa-solid fa-wand-magic-sparkles heading-icon" aria-hidden="true"></i>
          Crear invitación rápida
        </h2>

        <div class="field-group">
          <label for="single-name">Nombre del invitado / familia</label>
          <input
            id="single-name"
            v-model="singleName"
            type="text"
            placeholder="Ej. María José"
            @keydown.enter.prevent="addSingleToList"
          />
        </div>

        <div class="field-group">
          <label for="single-passes">Pases (opcional)</label>
          <div class="passes-row">
            <button
              v-for="opt in passPresets"
              :key="String(opt.value)"
              type="button"
              class="pass-chip"
              :class="{ active: singlePasses === opt.value }"
              @click="singlePasses = opt.value"
            >
              {{ opt.label }}
            </button>
            <input
              id="single-passes"
              v-model.number="customPassesInput"
              type="number"
              min="1"
              max="20"
              placeholder="Otro"
              class="pass-custom-input"
              @input="applyCustomPasses"
            />
          </div>
        </div>

        <!-- Live Script Font Preview -->
        <div class="preview-box">
          <span class="preview-eyebrow">
            <i class="fa-solid fa-star" aria-hidden="true"></i>
            Invitación especial para
            <i class="fa-solid fa-star" aria-hidden="true"></i>
          </span>
          <p class="preview-script-name">
            {{ singleName.trim() || 'María José' }}
          </p>
          <span v-if="singlePasses" class="preview-passes">
            <i class="fa-solid fa-ticket" aria-hidden="true"></i>
            Pase válido para {{ singlePasses }} {{ singlePasses === 1 ? 'persona' : 'personas' }}
          </span>
        </div>

        <!-- Quick Save & Copy -->
        <button
          type="button"
          class="btn-add-list"
          :disabled="!singleName.trim() || isSaving"
          @click="addSingleToList"
        >
          <i class="fa-solid fa-plus" aria-hidden="true"></i>
          {{ isSaving ? 'Guardando...' : 'Guardar invitación y generar enlace único' }}
        </button>

        <div class="url-preview-box">
          <code class="url-code">{{ singleUrl }}</code>
        </div>

        <div class="actions-grid">
          <button
            type="button"
            class="btn-action btn-secondary"
            :disabled="!singleName.trim()"
            @click="copyText(singleUrl, 'single-url')"
          >
            <i :class="copiedKey === 'single-url' ? 'fa-solid fa-check' : 'fa-solid fa-link'" aria-hidden="true"></i>
            {{ copiedKey === 'single-url' ? '¡Enlace copiado!' : 'Copiar enlace' }}
          </button>

          <button
            type="button"
            class="btn-action btn-secondary"
            :disabled="!singleName.trim()"
            @click="copyText(buildWaMessage(singleName, singlePasses), 'single-msg')"
          >
            <i :class="copiedKey === 'single-msg' ? 'fa-solid fa-check' : 'fa-solid fa-comment-dots'" aria-hidden="true"></i>
            {{ copiedKey === 'single-msg' ? '¡Mensaje copiado!' : 'Copiar mensaje' }}
          </button>

          <a
            v-if="singleName.trim()"
            :href="buildWaShareUrl(singleName, singlePasses)"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-action btn-whatsapp"
          >
            <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
            Enviar por WhatsApp
          </a>
          <button
            v-else
            type="button"
            class="btn-action btn-whatsapp"
            disabled
          >
            <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
            Enviar por WhatsApp
          </button>

          <a
            v-if="singleName.trim()"
            :href="singleUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-action btn-outline"
          >
            <i class="fa-solid fa-eye" aria-hidden="true"></i>
            Abrir vista previa
          </a>
          <button
            v-else
            type="button"
            class="btn-action btn-outline"
            disabled
          >
            <i class="fa-solid fa-eye" aria-hidden="true"></i>
            Abrir vista previa
          </button>
        </div>
      </section>

      <!-- Batch Paste Import -->
      <section class="gen-card">
        <h2 class="section-heading">
          <i class="fa-solid fa-list-ul heading-icon" aria-hidden="true"></i>
          Agregar varios invitados a la vez
        </h2>
        <p class="helper-text">
          Escribe un nombre por línea (con coma para pases, ej. <code>Sofía, 2</code>) o pega enlaces ya enviados (<code>Nombre: https://...&amp;id=...</code>, opcional <code>| Canción</code>) para recuperarlos con su ID original.
        </p>

        <textarea
          v-model="batchInput"
          rows="4"
          class="batch-textarea"
          placeholder="Sofía&#10;Valentina, 2&#10;Camila: https://tu-invitacion.com/?invitado=Camila&amp;id=abc123&#10;Luis: https://tu-invitacion.com/?invitado=Luis&amp;id=xyz789 | Provenza"
        ></textarea>

        <button
          type="button"
          class="btn-add-list"
          :disabled="!batchInput.trim() || isSaving"
          @click="importBatch"
        >
          <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
          Generar enlaces de la lista
        </button>
      </section>

      <!-- Saved Guest List -->
      <section v-if="guestList.length > 0" class="gen-card">
        <div class="list-header">
          <div>
            <h2 class="section-heading">
              <i class="fa-solid fa-users heading-icon" aria-hidden="true"></i>
              Lista de invitados ({{ guestList.length }})
            </h2>
            <p class="helper-text">
              Enviadas: {{ sentCount }} de {{ guestList.length }} · Confirmadas: {{ yesCount }}
            </p>
          </div>
          <div class="list-header-actions">
            <button
              type="button"
              class="btn-copy-all"
              @click="copyText(allLinksText, 'all-links')"
            >
              <i :class="copiedKey === 'all-links' ? 'fa-solid fa-check' : 'fa-solid fa-copy'" aria-hidden="true"></i>
              {{ copiedKey === 'all-links' ? 'Copiados' : 'Copiar todos' }}
            </button>
            <button type="button" class="btn-clear" @click="clearAllGuests">
              Vaciar
            </button>
          </div>
        </div>

        <div class="filter-bar">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Buscar invitado o canción..."
            class="search-input"
          />
          <div class="filter-tabs">
            <button
              v-for="tab in filterTabs"
              :key="tab.value"
              type="button"
              class="filter-tab"
              :class="{ active: statusFilter === tab.value }"
              @click="statusFilter = tab.value"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <ul class="guest-items">
          <li
            v-for="item in filteredGuests"
            :key="item.id"
            class="guest-item"
            :class="[`rsvp-${item.rsvpStatus}`, { sent: item.sent }]"
          >
            <div class="guest-item-top">
              <div class="guest-identity">
                <button
                  v-if="item.hasPhoto"
                  type="button"
                  class="guest-avatar-btn"
                  title="Ver foto de perfil"
                  @click="openPhotoModal(item)"
                >
                  <img :src="photoUrl(item)" :alt="`Foto de ${item.name}`" class="guest-avatar-img" />
                </button>
                <div class="guest-item-info">
                  <span class="guest-item-name">{{ item.name }}</span>
                  <span v-if="item.passes" class="guest-item-passes">
                    {{ item.passes }} {{ item.passes === 1 ? 'pase' : 'pases' }}
                  </span>
                </div>
              </div>

              <div class="badge-stack">
                <span class="rsvp-badge" :class="`badge-${item.rsvpStatus}`">
                  <i :class="rsvpIcon(item.rsvpStatus)" aria-hidden="true"></i>
                  {{ rsvpLabel(item.rsvpStatus) }}
                </span>
                <button
                  type="button"
                  class="sent-toggle"
                  :class="{ active: item.sent }"
                  @click="toggleSent(item)"
                  :title="item.sent ? 'Marcar como pendiente de envío' : 'Marcar como enviada'"
                >
                  <i :class="item.sent ? 'fa-solid fa-check' : 'fa-solid fa-envelope-open-text'" aria-hidden="true"></i>
                  {{ item.sent ? 'Enviada' : 'Sin enviar' }}
                </button>
              </div>
            </div>

            <!-- Karaoke Song, RSVP Message & Profile Photo if present -->
            <div v-if="item.karaokeSong || item.rsvpMessage || item.hasPhoto" class="guest-details-box">
              <div v-if="item.karaokeSong" class="detail-song-row">
                <span class="detail-song-text">
                  <i class="fa-solid fa-microphone-lines detail-icon" aria-hidden="true"></i>
                  {{ item.karaokeSong }}
                </span>
                <button
                  type="button"
                  class="song-copy-chip"
                  @click="copyText(item.karaokeSong, `g-song-${item.id}`)"
                >
                  <i :class="copiedKey === `g-song-${item.id}` ? 'fa-solid fa-check' : 'fa-solid fa-copy'" aria-hidden="true"></i>
                  {{ copiedKey === `g-song-${item.id}` ? 'Copiada' : 'Copiar' }}
                </button>
              </div>
              <div v-if="item.hasPhoto" class="detail-photo-row">
                <span class="detail-photo-text">
                  <i class="fa-solid fa-camera-retro detail-icon" aria-hidden="true"></i>
                  Foto de perfil lista
                </span>
                <div class="detail-photo-actions">
                  <button
                    type="button"
                    class="song-copy-chip"
                    @click="openPhotoModal(item)"
                  >
                    <i class="fa-solid fa-eye" aria-hidden="true"></i>
                    Ver
                  </button>
                  <a
                    :href="photoDownloadUrl(item)"
                    download
                    class="song-copy-chip photo-dl-link"
                  >
                    <i class="fa-solid fa-download" aria-hidden="true"></i>
                    Descargar
                  </a>
                </div>
              </div>
              <p v-if="item.rsvpMessage" class="detail-msg-text">
                <i class="fa-regular fa-comment detail-icon" aria-hidden="true"></i>
                "{{ item.rsvpMessage }}"
              </p>
            </div>

            <div class="guest-item-actions">
              <button
                type="button"
                class="mini-btn"
                @click="copyText(itemUrl(item), item.id)"
              >
                <i :class="copiedKey === item.id ? 'fa-solid fa-check' : 'fa-solid fa-link'" aria-hidden="true"></i>
                {{ copiedKey === item.id ? 'Link' : 'Link' }}
              </button>

              <button
                type="button"
                class="mini-btn"
                @click="copyText(buildWaMessage(item.name, item.passes, item.id), `${item.id}-msg`)"
              >
                <i :class="copiedKey === `${item.id}-msg` ? 'fa-solid fa-check' : 'fa-solid fa-comment-dots'" aria-hidden="true"></i>
                Msg
              </button>

              <a
                :href="buildWaShareUrl(item.name, item.passes, item.id)"
                target="_blank"
                rel="noopener noreferrer"
                class="mini-btn mini-wa"
                @click="markAsSent(item)"
              >
                <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                WhatsApp
              </a>

              <a
                :href="itemUrl(item)"
                target="_blank"
                rel="noopener noreferrer"
                class="mini-btn mini-view"
                title="Ver invitación"
              >
                <i class="fa-solid fa-eye" aria-hidden="true"></i>
              </a>

              <button
                type="button"
                class="mini-btn mini-del"
                @click="removeGuest(item.id)"
                aria-label="Eliminar invitado"
              >
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
          </li>
        </ul>

        <p v-if="filteredGuests.length === 0" class="helper-text empty-filter">
          No hay invitados que coincidan con ese filtro.
        </p>
      </section>
    </template>

    <!-- TAB 2: KARAOKE -->
    <template v-else>
      <section class="gen-card">
        <div class="list-header">
          <div>
            <h2 class="section-heading">
              <i class="fa-solid fa-microphone-lines heading-icon" aria-hidden="true"></i>
              Lista de Karaoke ({{ karaokeList.length }})
            </h2>
            <p class="helper-text">
              Canciones elegidas por tus invitados al confirmar asistencia.
            </p>
          </div>
        </div>

        <!-- Copy All Actions -->
        <div v-if="karaokeList.length > 0" class="karaoke-bulk-actions">
          <button
            type="button"
            class="btn-action btn-secondary"
            @click="copyText(allSongsOnlyText, 'all-songs-only')"
          >
            <i :class="copiedKey === 'all-songs-only' ? 'fa-solid fa-check' : 'fa-solid fa-copy'" aria-hidden="true"></i>
            {{ copiedKey === 'all-songs-only' ? '¡Canciones copiadas!' : 'Copiar todas' }}
          </button>

          <button
            type="button"
            class="btn-action btn-outline"
            @click="copyText(allSongsWithGuestsText, 'all-songs-guests')"
          >
            <i :class="copiedKey === 'all-songs-guests' ? 'fa-solid fa-check' : 'fa-solid fa-list-check'" aria-hidden="true"></i>
            {{ copiedKey === 'all-songs-guests' ? '¡Lista copiada!' : 'Copiar con nombres' }}
          </button>
        </div>

        <ul v-if="karaokeList.length > 0" class="karaoke-list">
          <li
            v-for="(item, idx) in karaokeList"
            :key="item.id"
            class="karaoke-item"
          >
            <span class="karaoke-index">{{ idx + 1 }}</span>
            <button
              v-if="item.hasPhoto"
              type="button"
              class="karaoke-avatar-btn"
              title="Ver foto de perfil"
              @click="openPhotoModal(item)"
            >
              <img :src="photoUrl(item)" :alt="`Foto de ${item.name}`" class="guest-avatar-img" />
            </button>
            <div class="karaoke-info">
              <p class="karaoke-song-title">{{ item.karaokeSong }}</p>
              <p class="karaoke-guest-sub">Pedida por {{ item.name }}</p>
            </div>
            <div class="karaoke-row-actions">
              <a
                v-if="item.hasPhoto"
                :href="photoDownloadUrl(item)"
                download
                class="mini-dl-photo"
                title="Descargar foto"
              >
                <i class="fa-solid fa-download" aria-hidden="true"></i>
              </a>
              <button
                type="button"
                class="btn-copy-song"
                @click="copyText(item.karaokeSong, `k-song-${item.id}`)"
              >
                <i :class="copiedKey === `k-song-${item.id}` ? 'fa-solid fa-check' : 'fa-solid fa-copy'" aria-hidden="true"></i>
                {{ copiedKey === `k-song-${item.id}` ? 'Copiada' : 'Copiar' }}
              </button>
              <button
                type="button"
                class="mini-del-song"
                title="Quitar canción"
                @click="clearSong(item.id)"
              >
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
          </li>
        </ul>

        <div v-else class="empty-karaoke">
          <p>
            <i class="fa-solid fa-microphone-lines heading-icon" aria-hidden="true"></i>
            Todavía no hay canciones registradas.
          </p>
          <p class="helper-text">
            Cuando tus invitados confirmen asistencia y escriban su canción, aparecerán aquí automáticamente.
          </p>
        </div>
      </section>

      <!-- Manual Karaoke Song Add -->
      <section class="gen-card">
        <h2 class="section-heading">
          <i class="fa-solid fa-plus heading-icon" aria-hidden="true"></i>
          Agregar canción manualmente
        </h2>
        <div class="manual-song-form">
          <div class="field-group">
            <label for="manual-guest">Nombre de quien la canta</label>
            <input
              id="manual-guest"
              v-model="manualSongGuest"
              type="text"
              placeholder="Ej. Nayed"
            />
          </div>
          <div class="field-group">
            <label for="manual-song">Canción</label>
            <input
              id="manual-song"
              v-model="manualSongTitle"
              type="text"
              placeholder="Ej. Karol G - Provenza"
              @keydown.enter.prevent="addManualSong"
            />
          </div>
          <button
            type="button"
            class="btn-add-list"
            :disabled="!manualSongTitle.trim() || isSaving"
            @click="addManualSong"
          >
            <i class="fa-solid fa-microphone-lines" aria-hidden="true"></i>
            Agregar al Karaoke
          </button>
        </div>
      </section>
    </template>

    <!-- Lightbox Modal de Foto -->
    <Transition name="fade">
      <div
        v-if="previewPhotoGuest"
        class="photo-lightbox-backdrop"
        @click.self="closePhotoModal"
      >
        <div class="photo-lightbox-card">
          <button
            type="button"
            class="photo-lightbox-close"
            aria-label="Cerrar"
            @click="closePhotoModal"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>

          <img
            :src="photoUrl(previewPhotoGuest)"
            :alt="`Foto de ${previewPhotoGuest.name}`"
            class="photo-lightbox-img"
          />

          <div class="photo-lightbox-meta">
            <h3 class="photo-lightbox-name">{{ previewPhotoGuest.name }}</h3>
            <p v-if="previewPhotoGuest.karaokeSong" class="photo-lightbox-song">
              <i class="fa-solid fa-microphone-lines" aria-hidden="true"></i>
              {{ previewPhotoGuest.karaokeSong }}
            </p>
          </div>

          <div class="photo-lightbox-actions">
            <a
              :href="photoDownloadUrl(previewPhotoGuest)"
              download
              class="btn-action btn-secondary"
            >
              <i class="fa-solid fa-download" aria-hidden="true"></i>
              Descargar foto
            </a>
            <button
              type="button"
              class="btn-action btn-danger-outline"
              :disabled="isSaving"
              @click="removeGuestPhoto(previewPhotoGuest.id)"
            >
              <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
              Quitar foto
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { buildGuestInvitationUrl } from '../utils/guestUrl';
import type { InvitationRecord, RsvpStatus } from '../lib/store';

const BACKUP_STORAGE_KEY = 'nayed17_guests_backup_v1';

const origin = ref('https://tu-invitacion.com');
const activeTab = ref<'guests' | 'karaoke'>('guests');
const singleName = ref('');
const singlePasses = ref<number | null>(null);
const customPassesInput = ref<number | ''>('');
const batchInput = ref('');
const copiedKey = ref('');
const guestList = ref<InvitationRecord[]>([]);
const searchQuery = ref('');
const statusFilter = ref<'all' | 'si' | 'pending' | 'no'>('all');
const isLoading = ref(false);
const isSaving = ref(false);
const storageError = ref('');
const importSuccess = ref('');
const jsonFileInput = ref<HTMLInputElement | null>(null);
const photoCacheBust = ref(Date.now());
const previewPhotoGuest = ref<InvitationRecord | null>(null);

const manualSongGuest = ref('');
const manualSongTitle = ref('');

const passPresets: Array<{ label: string; value: number | null }> = [
  { label: 'Sin especificar', value: null },
  { label: '1', value: 1 },
  { label: '2', value: 2 },
  { label: '3', value: 3 },
  { label: '4', value: 4 }
];

const filterTabs: Array<{ label: string; value: 'all' | 'si' | 'pending' | 'no' }> = [
  { label: 'Todas', value: 'all' },
  { label: 'Confirmadas', value: 'si' },
  { label: 'Pendientes', value: 'pending' },
  { label: 'No asisten', value: 'no' }
];

const readBackup = (): InvitationRecord[] => {
  try {
    const raw = localStorage.getItem(BACKUP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeBackup = (records: InvitationRecord[]) => {
  try {
    localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
};

const fetchInvitations = async () => {
  isLoading.value = true;
  storageError.value = '';
  try {
    const res = await fetch('/api/invitations', { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) {
      storageError.value = data.message || 'No se pudo cargar la lista de invitaciones.';
      return;
    }
    if (Array.isArray(data.invitations)) {
      if (data.invitations.length === 0) {
        const backup = readBackup();
        if (backup.length > 0) {
          const restoreRes = await fetch('/api/invitations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ restore: backup })
          });
          if (restoreRes.ok) {
            const restoreData = await restoreRes.json();
            if (Array.isArray(restoreData.invitations)) {
              guestList.value = restoreData.invitations;
              return;
            }
          }
          guestList.value = backup;
          return;
        }
      }
      guestList.value = data.invitations;
      photoCacheBust.value = Date.now();
      writeBackup(data.invitations);
    }
  } catch {
    const backup = readBackup();
    if (backup.length > 0) {
      guestList.value = backup;
    } else {
      storageError.value = 'Error de conexión al consultar /api/invitations.';
    }
  } finally {
    isLoading.value = false;
  }
};

watch(
  guestList,
  (val) => {
    if (val.length > 0) {
      writeBackup(val);
    }
  },
  { deep: true }
);

onMounted(() => {
  origin.value = window.location.origin;
  void fetchInvitations();
});

const applyCustomPasses = () => {
  if (typeof customPassesInput.value === 'number' && customPassesInput.value >= 1) {
    singlePasses.value = Math.min(20, Math.floor(customPassesInput.value));
  } else {
    singlePasses.value = null;
  }
};

const singleUrl = computed(() => {
  const name = singleName.value.trim() || 'María José';
  return buildGuestInvitationUrl(origin.value, name, singlePasses.value);
});

const sentCount = computed(() => guestList.value.filter((g) => g.sent).length);
const yesCount = computed(() => guestList.value.filter((g) => g.rsvpStatus === 'si').length);
const noCount = computed(() => guestList.value.filter((g) => g.rsvpStatus === 'no').length);
const pendingCount = computed(() => guestList.value.filter((g) => g.rsvpStatus === 'pending').length);
const photoCount = computed(() => guestList.value.filter((g) => g.hasPhoto).length);

const photoUrl = (item: InvitationRecord) =>
  `/api/photo?id=${encodeURIComponent(item.id)}&v=${photoCacheBust.value}`;

const photoDownloadUrl = (item: InvitationRecord) =>
  `/api/photo?id=${encodeURIComponent(item.id)}&download=1`;

const openPhotoModal = (item: InvitationRecord) => {
  previewPhotoGuest.value = item;
};

const closePhotoModal = () => {
  previewPhotoGuest.value = null;
};

const karaokeList = computed(() =>
  guestList.value.filter((item) => item.karaokeSong && item.karaokeSong.trim().length > 0)
);

const filteredGuests = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return guestList.value.filter((item) => {
    if (statusFilter.value !== 'all' && item.rsvpStatus !== statusFilter.value) return false;
    if (q) {
      const inName = item.name.toLowerCase().includes(q);
      const inSong = item.karaokeSong.toLowerCase().includes(q);
      if (!inName && !inSong) return false;
    }
    return true;
  });
});

const itemUrl = (item: InvitationRecord) =>
  buildGuestInvitationUrl(origin.value, item.name, item.passes, item.id);

const allLinksText = computed(() =>
  guestList.value
    .map((item) => `${item.name}${item.passes ? ` (${item.passes} pases)` : ''}: ${itemUrl(item)}`)
    .join('\n')
);

const allSongsOnlyText = computed(() =>
  karaokeList.value.map((item) => item.karaokeSong.trim()).join('\n')
);

const allSongsWithGuestsText = computed(() =>
  karaokeList.value.map((item) => `${item.karaokeSong.trim()} — ${item.name}`).join('\n')
);

const rsvpLabel = (status: RsvpStatus): string => {
  if (status === 'si') return 'Confirma';
  if (status === 'no') return 'No va';
  return 'Sin confirmar';
};

const rsvpIcon = (status: RsvpStatus): string => {
  if (status === 'si') return 'fa-solid fa-circle-check';
  if (status === 'no') return 'fa-solid fa-circle-xmark';
  return 'fa-solid fa-clock';
};

const buildWaMessage = (name: string, passes: number | null, id?: string) => {
  const cleanName = name.trim();
  const url = buildGuestInvitationUrl(origin.value, cleanName, passes, id);
  const passLine = passes
    ? `🎟️ *Pase válido para:* ${passes} ${passes === 1 ? 'persona' : 'personas'}\n`
    : '';

  return (
    `🪩🎀 *¡Hola, ${cleanName}!*\n\n` +
    `Te invito con muchísimo cariño a celebrar mi *Birthday #17*.\n\n` +
    `📅 *Sábado 5 de Diciembre · 5:00 pm*\n` +
    `📍 *Lugar:* Mi casa\n` +
    `🎤 *Tendremos Karaoke* (al confirmar podrás elegir tu canción)\n` +
    `${passLine}\n` +
    `✨ Abre tu invitación personalizada aquí:\n${url}`
  );
};

const buildWaShareUrl = (name: string, passes: number | null, id?: string) => {
  const msg = buildWaMessage(name, passes, id);
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
};

const copyText = async (text: string, key: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
  copiedKey.value = key;
  setTimeout(() => {
    if (copiedKey.value === key) copiedKey.value = '';
  }, 1800);
};

const addSingleToList = async () => {
  const clean = singleName.value.trim();
  if (!clean) return;
  isSaving.value = true;
  storageError.value = '';
  try {
    const res = await fetch('/api/invitations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: clean, passes: singlePasses.value })
    });
    const data = await res.json();
    if (!res.ok) {
      storageError.value = data.message || data.error || 'No se pudo guardar la invitación.';
      return;
    }
    guestList.value = data.invitations;
    singleName.value = '';
    singlePasses.value = null;
    customPassesInput.value = '';
  } finally {
    isSaving.value = false;
  }
};

const importBatch = async () => {
  const lines = batchInput.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const batch: Array<{
    id?: string;
    name: string;
    passes: number | null;
    sent?: boolean;
    rsvpStatus?: 'pending' | 'si' | 'no';
    karaokeSong?: string;
  }> = [];

  for (const line of lines) {
    const urlMatch = line.match(/https?:\/\/[^\s|]+/i);
    if (urlMatch) {
      const pipeParts = line.split('|');
      const songPart =
        pipeParts.length > 1 ? pipeParts.slice(1).join('|').trim().slice(0, 120) : '';
      const prefixBeforeUrl = line
        .slice(0, urlMatch.index ?? 0)
        .replace(/[:\-\s]+$/, '')
        .trim();

      try {
        const parsedUrl = new URL(urlMatch[0]);
        const id = (parsedUrl.searchParams.get('id') || '').trim().slice(0, 64);
        const urlName = (
          parsedUrl.searchParams.get('invitado') ||
          parsedUrl.searchParams.get('nombre') ||
          parsedUrl.searchParams.get('para') ||
          ''
        ).trim();
        const name = (urlName || prefixBeforeUrl).slice(0, 60);
        if (!name) continue;

        let passes: number | null = null;
        const rawPasses =
          parsedUrl.searchParams.get('pases') || parsedUrl.searchParams.get('personas');
        if (rawPasses) {
          const parsed = Number.parseInt(rawPasses.trim(), 10);
          if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 20) {
            passes = parsed;
          }
        }

        batch.push({
          ...(id ? { id } : {}),
          name,
          passes,
          sent: true,
          ...(songPart ? { rsvpStatus: 'si', karaokeSong: songPart } : {})
        });
        continue;
      } catch {
        // Fallback to standard comma-separated parsing if URL is invalid
      }
    }

    const parts = line.split(',');
    const name = parts[0]?.trim().slice(0, 60);
    if (!name) continue;

    let passes: number | null = null;
    if (parts[1]) {
      const parsed = Number.parseInt(parts[1].trim(), 10);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 20) {
        passes = parsed;
      }
    }
    batch.push({ name, passes });
  }

  if (batch.length === 0) return;

  isSaving.value = true;
  storageError.value = '';
  try {
    const res = await fetch('/api/invitations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batch })
    });
    const data = await res.json();
    if (!res.ok) {
      storageError.value = data.message || data.error || 'No se pudo importar la lista.';
      return;
    }
    guestList.value = data.invitations;
    batchInput.value = '';
  } finally {
    isSaving.value = false;
  }
};

const patchGuest = async (payload: Record<string, unknown>) => {
  storageError.value = '';
  const res = await fetch('/api/invitations', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    storageError.value = data.message || data.error || 'Error al actualizar registro.';
    return;
  }
  guestList.value = data.invitations;
  photoCacheBust.value = Date.now();
};

const removeGuestPhoto = async (id: string) => {
  isSaving.value = true;
  try {
    await patchGuest({ id, photoData: '' });
    if (previewPhotoGuest.value?.id === id) {
      previewPhotoGuest.value = null;
    }
  } finally {
    isSaving.value = false;
  }
};

const toggleSent = (item: InvitationRecord) => {
  void patchGuest({ id: item.id, sent: !item.sent });
};

const markAsSent = (item: InvitationRecord) => {
  if (!item.sent) {
    void patchGuest({ id: item.id, sent: true });
  }
};

const clearSong = (id: string) => {
  void patchGuest({ id, karaokeSong: '' });
};

const addManualSong = async () => {
  const song = manualSongTitle.value.trim();
  if (!song) return;
  const guest = manualSongGuest.value.trim() || 'Invitado';

  isSaving.value = true;
  storageError.value = '';
  try {
    const res = await fetch('/api/invitations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: guest,
        rsvpStatus: 'si',
        karaokeSong: song
      })
    });
    const data = await res.json();
    if (!res.ok) {
      storageError.value = data.message || data.error || 'No se pudo agregar la canción.';
      return;
    }
    guestList.value = data.invitations;
    manualSongGuest.value = '';
    manualSongTitle.value = '';
  } finally {
    isSaving.value = false;
  }
};

const removeGuest = async (id: string) => {
  storageError.value = '';
  const res = await fetch('/api/invitations', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  if (res.ok) {
    guestList.value = data.invitations;
    writeBackup(data.invitations);
  }
};

const clearAllGuests = async () => {
  storageError.value = '';
  try {
    localStorage.removeItem(BACKUP_STORAGE_KEY);
  } catch {
    // Ignore
  }
  const res = await fetch('/api/invitations', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ all: true })
  });
  const data = await res.json();
  if (res.ok) guestList.value = data.invitations;
};

const exportJson = () => {
  const blob = new Blob([JSON.stringify(guestList.value, null, 2)], {
    type: 'application/json;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'nayed17-invitados.json');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const triggerJsonImport = () => {
  importSuccess.value = '';
  storageError.value = '';
  jsonFileInput.value?.click();
};

const handleJsonFileSelect = async (event: Event) => {
  const input = event.target as HTMLInputElement | null;
  const file = input?.files?.[0];
  if (!file) return;

  storageError.value = '';
  importSuccess.value = '';
  isSaving.value = true;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text) as unknown;
    const records = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { invitations?: unknown[] }).invitations)
        ? (parsed as { invitations: unknown[] }).invitations
        : null;

    if (!records || records.length === 0) {
      storageError.value = 'El archivo JSON no contiene una lista válida de invitados.';
      return;
    }

    const res = await fetch('/api/invitations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ importJson: records })
    });
    const data = await res.json();
    if (!res.ok) {
      storageError.value = data.error || data.message || 'No se pudo importar el JSON.';
      return;
    }

    if (Array.isArray(data.invitations)) {
      guestList.value = data.invitations;
    }
    importSuccess.value = `Se cargaron ${data.importedCount ?? records.length} invitaciones desde JSON.`;
    window.setTimeout(() => {
      importSuccess.value = '';
    }, 5000);
  } catch {
    storageError.value = 'No se pudo leer el archivo JSON. Verifica que tenga un formato válido.';
  } finally {
    isSaving.value = false;
    if (input) input.value = '';
  }
};
</script>

<style scoped>
.generator-page {
  min-height: 100dvh;
  background: linear-gradient(180deg, #1b1219 0%, #130c12 100%);
  padding: 18px 14px 44px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #f6edf2;
}

.gen-header {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.header-top-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.back-link {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.76rem;
  font-weight: 600;
  color: #f5b8cd;
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

.header-tools {
  display: flex;
  gap: 6px;
}

.tool-btn {
  padding: 5px 10px;
  border-radius: 99px;
  border: 1px solid rgba(242, 167, 195, 0.35);
  background: rgba(255, 240, 246, 0.08);
  color: #fce7f0;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
}

.tool-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.sr-only-input {
  display: none;
}

.gen-badge {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #f5b8cd;
  background: rgba(242, 167, 195, 0.14);
  border: 1px solid rgba(242, 167, 195, 0.35);
  padding: 4px 12px;
  border-radius: 99px;
}

.gen-title {
  font-family: 'Playfair Display', serif;
  font-size: 1.55rem;
  font-weight: 700;
  color: #ffffff;
}

.gen-subtitle {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.8rem;
  color: #d6c5ce;
  line-height: 1.4;
}

.alert-banner {
  background: #fff3cd;
  color: #664d03;
  border: 1px solid #ffecb5;
  border-radius: 14px;
  padding: 10px 14px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.76rem;
  line-height: 1.4;
}

.success-banner {
  background: rgba(16, 185, 129, 0.16);
  color: #a7f3d0;
  border: 1px solid rgba(52, 211, 153, 0.4);
  border-radius: 14px;
  padding: 10px 14px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.76rem;
  line-height: 1.4;
  display: flex;
  align-items: center;
  gap: 8px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.stat-pill {
  background: rgba(255, 240, 246, 0.08);
  border: 1px solid rgba(242, 167, 195, 0.25);
  border-radius: 12px;
  padding: 8px 4px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-num {
  font-family: 'Playfair Display', serif;
  font-size: 1.15rem;
  font-weight: 700;
  color: #ffffff;
  line-height: 1;
}

.stat-label {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.58rem;
  font-weight: 600;
  color: #e6ced8;
}

.main-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.main-tab {
  padding: 11px 10px;
  border-radius: 14px;
  border: 1px solid rgba(242, 167, 195, 0.3);
  background: rgba(255, 240, 246, 0.07);
  color: #e6ced8;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.main-tab.active {
  background: #ffffff;
  color: #3a2b32;
  border-color: #f5b8cd;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
}

.gen-card {
  background: #ffffff;
  color: #1f2122;
  border-radius: 20px;
  border: 1px solid rgba(212, 127, 160, 0.35);
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25);
}

.section-heading {
  font-family: 'Playfair Display', serif;
  font-size: 1.12rem;
  font-weight: 700;
  color: #3a2b32;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.heading-icon,
.detail-icon {
  color: #b85d80;
}

.helper-text {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.75rem;
  color: #6b5b63;
  line-height: 1.4;
}

.helper-text code {
  background: #fdf2f6;
  color: #9e4b6c;
  padding: 1px 5px;
  border-radius: 4px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.field-group label {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.76rem;
  font-weight: 600;
  color: #4f3a44;
}

.field-group input,
.batch-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #e4d8de;
  border-radius: 12px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.86rem;
  color: #1f2122;
  background: #fdfbfc;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.field-group input:focus,
.batch-textarea:focus {
  border-color: #d47fa0;
  box-shadow: 0 0 0 3px rgba(212, 127, 160, 0.18);
  background: #ffffff;
}

.passes-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.pass-chip {
  padding: 6px 10px;
  border-radius: 99px;
  border: 1px solid #e4d8de;
  background: #fdfbfc;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.74rem;
  font-weight: 600;
  color: #5f6060;
  cursor: pointer;
}

.pass-chip.active {
  border-color: #d47fa0;
  background: #fdf2f6;
  color: #9e4b6c;
}

.pass-custom-input {
  width: 68px !important;
  padding: 6px 8px !important;
  font-size: 0.74rem !important;
  text-align: center;
}

.preview-box {
  background: linear-gradient(135deg, #fff5f8 0%, #f8e6ee 50%, #f4eff2 100%);
  border: 1px dashed rgba(212, 127, 160, 0.55);
  border-radius: 14px;
  padding: 12px 14px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.preview-eyebrow {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #9e4b6c;
}

.preview-script-name {
  font-family: 'Parisienne', 'Alex Brush', cursive;
  font-size: 2rem;
  color: #3a2b32;
  line-height: 1.15;
  word-break: break-word;
}

.preview-passes {
  margin-top: 2px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.68rem;
  font-weight: 600;
  color: #7c3853;
}

.url-preview-box {
  background: #f6f4f5;
  border-radius: 10px;
  padding: 8px 10px;
  overflow-x: auto;
}

.url-code {
  font-family: monospace;
  font-size: 0.72rem;
  color: #5f6060;
  white-space: nowrap;
}

.actions-grid,
.karaoke-bulk-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.btn-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 10px 8px;
  border-radius: 11px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.75rem;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 0.15s, opacity 0.15s;
}

.btn-action:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-secondary {
  background: #fdf2f6;
  border-color: rgba(212, 127, 160, 0.45);
  color: #8c4764;
}

.btn-whatsapp {
  background: #25d366;
  color: #ffffff;
}

.btn-outline {
  background: #ffffff;
  border-color: #dfd4da;
  color: #3a2b32;
}

.btn-add-list {
  width: 100%;
  padding: 12px;
  border-radius: 12px;
  border: none;
  background: linear-gradient(135deg, #2d1c27 0%, #170f15 100%);
  color: #fce7f0;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
}

.btn-add-list:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.list-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.list-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-copy-all {
  padding: 5px 10px;
  border-radius: 99px;
  border: 1px solid rgba(212, 127, 160, 0.45);
  background: #fdf2f6;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.7rem;
  font-weight: 700;
  color: #8c4764;
  cursor: pointer;
}

.btn-clear {
  background: none;
  border: none;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.72rem;
  font-weight: 600;
  color: #b85d80;
  cursor: pointer;
  text-decoration: underline;
}

.filter-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.search-input {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid #e4d8de;
  border-radius: 10px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.82rem;
  color: #1f2122;
  background: #fdfbfc;
  outline: none;
}

.search-input:focus {
  border-color: #d47fa0;
}

.filter-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 5px;
}

.filter-tab {
  padding: 6px 4px;
  border-radius: 99px;
  border: 1px solid #e4d8de;
  background: #ffffff;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.68rem;
  font-weight: 600;
  color: #6b5b63;
  cursor: pointer;
}

.filter-tab.active {
  border-color: #d47fa0;
  background: #fdf2f6;
  color: #9e4b6c;
}

.guest-items,
.karaoke-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.guest-item {
  padding: 12px;
  border-radius: 14px;
  background: #fdfbfc;
  border: 1px solid #ece2e7;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.guest-item.rsvp-si {
  background: #f6fbf8;
  border-color: #bfe8cf;
}

.guest-item.rsvp-no {
  background: #fdf7f8;
  border-color: #f0ccd4;
}

.guest-item-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.guest-identity {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.guest-avatar-btn,
.karaoke-avatar-btn {
  padding: 0;
  border: 2px solid rgba(212, 127, 160, 0.55);
  border-radius: 50%;
  background: #ffffff;
  overflow: hidden;
  cursor: pointer;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(158, 75, 108, 0.16);
  transition: transform 0.15s;
}

.guest-avatar-btn {
  width: 40px;
  height: 40px;
}

.karaoke-avatar-btn {
  width: 38px;
  height: 38px;
}

.guest-avatar-btn:hover,
.karaoke-avatar-btn:hover {
  transform: scale(1.06);
}

.guest-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
  display: block;
}

.guest-item-info {
  display: flex;
  align-items: baseline;
  gap: 7px;
  flex-wrap: wrap;
}

.guest-item-name {
  font-family: 'Parisienne', 'Alex Brush', cursive;
  font-size: 1.55rem;
  color: #3a2b32;
  line-height: 1.1;
}

.guest-item-passes {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.68rem;
  font-weight: 600;
  color: #8c4764;
  background: #fdf2f6;
  padding: 2px 7px;
  border-radius: 99px;
}

.badge-stack {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

.rsvp-badge {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.66rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 99px;
}

.badge-si {
  background: #d7f3e2;
  color: #146c37;
}

.badge-no {
  background: #fde2e8;
  color: #9f2d4b;
}

.badge-pending {
  background: #f2eef0;
  color: #6b5b63;
}

.sent-toggle {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.64rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 99px;
  border: 1px solid #dfd4da;
  background: #ffffff;
  color: #6b5b63;
  cursor: pointer;
}

.sent-toggle.active {
  border-color: #25d366;
  color: #167c3c;
}

.guest-details-box {
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(212, 127, 160, 0.25);
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.detail-song-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.detail-song-text {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.76rem;
  font-weight: 700;
  color: #4f2a3a;
}

.song-copy-chip {
  padding: 3px 9px;
  border-radius: 99px;
  border: 1px solid rgba(212, 127, 160, 0.45);
  background: #fdf2f6;
  color: #8c4764;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.66rem;
  font-weight: 700;
  cursor: pointer;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  text-decoration: none;
}

.detail-photo-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-photo-text {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.74rem;
  font-weight: 600;
  color: #4f2a3a;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.detail-photo-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.photo-dl-link {
  background: #ffffff;
}

.detail-msg-text {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.72rem;
  font-style: italic;
  color: #6b5b63;
}

.guest-item-actions {
  display: flex;
  gap: 6px;
}

.mini-btn {
  flex: 1;
  padding: 8px 5px;
  border-radius: 9px;
  border: 1px solid #e4d8de;
  background: #ffffff;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.72rem;
  font-weight: 600;
  color: #3a2b32;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.mini-wa {
  background: #25d366;
  border-color: #25d366;
  color: #ffffff;
}

.mini-view {
  flex: 0 0 34px;
}

.mini-del {
  flex: 0 0 32px;
  color: #9e4b6c;
}

.empty-filter,
.empty-karaoke {
  text-align: center;
  padding: 14px 8px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.84rem;
  color: #4f3a44;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.karaoke-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 12px;
  border-radius: 14px;
  background: #fdf7fa;
  border: 1px solid rgba(212, 127, 160, 0.35);
}

.karaoke-index {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #2d1c27;
  color: #fce7f0;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.74rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.karaoke-info {
  flex: 1;
  min-width: 0;
}

.karaoke-song-title {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.84rem;
  font-weight: 700;
  color: #2d1c27;
  word-break: break-word;
}

.karaoke-guest-sub {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.72rem;
  color: #8c4764;
  margin-top: 2px;
}

.karaoke-row-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.btn-copy-song {
  padding: 7px 10px;
  border-radius: 9px;
  border: 1px solid rgba(212, 127, 160, 0.5);
  background: #ffffff;
  color: #8c4764;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

.mini-del-song,
.mini-dl-photo {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px solid #e4d8de;
  background: #ffffff;
  color: #9e4b6c;
  font-size: 0.75rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
}

.mini-dl-photo {
  border-color: rgba(212, 127, 160, 0.5);
  color: #8c4764;
}

.manual-song-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.photo-lightbox-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(19, 12, 18, 0.85);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  z-index: 9999;
}

.photo-lightbox-card {
  position: relative;
  width: 100%;
  max-width: 390px;
  background: #ffffff;
  color: #1f2122;
  border-radius: 22px;
  border: 1px solid rgba(212, 127, 160, 0.4);
  padding: 20px 18px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
}

.photo-lightbox-close {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: #f9eef2;
  color: #7c3853;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.photo-lightbox-img {
  width: 100%;
  max-height: 56dvh;
  object-fit: contain;
  border-radius: 14px;
  background: #f8f4f6;
}

.photo-lightbox-meta {
  text-align: center;
}

.photo-lightbox-name {
  font-family: 'Parisienne', 'Alex Brush', cursive;
  font-size: 1.9rem;
  color: #3a2b32;
  line-height: 1.1;
}

.photo-lightbox-song {
  margin-top: 4px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.78rem;
  font-weight: 600;
  color: #8c4764;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.photo-lightbox-actions {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.btn-danger-outline {
  background: #fff1f2;
  border-color: #fecdd3;
  color: #9f1239;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
