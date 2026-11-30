<template>
  <div class="generator-page">
    <header class="gen-header">
      <a href="/" class="back-link">← Ver invitación general</a>
      <span class="gen-badge">NAYED 17 · INVITADOS</span>
      <h1 class="gen-title">Invitaciones Personalizadas</h1>
      <p class="gen-subtitle">
        Crea enlaces únicos con el nombre de cada invitado y envíalos en un toque por WhatsApp.
      </p>
    </header>

    <!-- Single Guest Quick Builder -->
    <section class="gen-card">
      <h2 class="section-heading">✨ Crear invitación rápida</h2>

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
        <span class="preview-eyebrow">✦ Invitación especial para ✦</span>
        <p class="preview-script-name">
          {{ singleName.trim() || 'María José' }}
        </p>
        <span v-if="singlePasses" class="preview-passes">
          🎟️ Pase válido para {{ singlePasses }} {{ singlePasses === 1 ? 'persona' : 'personas' }}
        </span>
      </div>

      <!-- Generated URL Display -->
      <div class="url-preview-box">
        <code class="url-code">{{ singleUrl }}</code>
      </div>

      <!-- Quick Actions -->
      <div class="actions-grid">
        <button
          type="button"
          class="btn-action btn-secondary"
          :disabled="!singleName.trim()"
          @click="copyText(singleUrl, 'single-url')"
        >
          {{ copiedKey === 'single-url' ? '✓ ¡Enlace copiado!' : '🔗 Copiar enlace' }}
        </button>

        <button
          type="button"
          class="btn-action btn-secondary"
          :disabled="!singleName.trim()"
          @click="copyText(buildWaMessage(singleName, singlePasses), 'single-msg')"
        >
          {{ copiedKey === 'single-msg' ? '✓ ¡Mensaje copiado!' : '💬 Copiar mensaje' }}
        </button>

        <a
          v-if="singleName.trim()"
          :href="buildWaShareUrl(singleName, singlePasses)"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-action btn-whatsapp"
        >
          📲 Enviar por WhatsApp
        </a>
        <button
          v-else
          type="button"
          class="btn-action btn-whatsapp"
          disabled
        >
          📲 Enviar por WhatsApp
        </button>

        <a
          v-if="singleName.trim()"
          :href="singleUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-action btn-outline"
        >
          👁️ Abrir vista previa
        </a>
        <button
          v-else
          type="button"
          class="btn-action btn-outline"
          disabled
        >
          👁️ Abrir vista previa
        </button>
      </div>

      <button
        type="button"
        class="btn-add-list"
        :disabled="!singleName.trim()"
        @click="addSingleToList"
      >
        + Guardar en mi lista de invitados
      </button>
    </section>

    <!-- Batch Paste Import -->
    <section class="gen-card">
      <h2 class="section-heading">📋 Agregar varios invitados a la vez</h2>
      <p class="helper-text">
        Escribe un nombre por línea. Si quieres indicar pases, agrega una coma y el número (ej. <code>Sofía, 2</code>).
      </p>

      <textarea
        v-model="batchInput"
        rows="4"
        class="batch-textarea"
        placeholder="Sofía&#10;Valentina, 2&#10;Familia Pérez, 4"
      ></textarea>

      <button
        type="button"
        class="btn-add-list"
        :disabled="!batchInput.trim()"
        @click="importBatch"
      >
        ✨ Generar enlaces de la lista
      </button>
    </section>

    <!-- Saved Guest List -->
    <section v-if="guestList.length > 0" class="gen-card">
      <div class="list-header">
        <div>
          <h2 class="section-heading">🎀 Lista guardada ({{ guestList.length }})</h2>
          <p class="helper-text">
            Enviadas: {{ sentCount }} de {{ guestList.length }}
          </p>
        </div>
        <div class="list-header-actions">
          <button
            type="button"
            class="btn-copy-all"
            @click="copyText(allLinksText, 'all-links')"
          >
            {{ copiedKey === 'all-links' ? '✓ Copiados' : '📋 Copiar todos' }}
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
          placeholder="Buscar invitado..."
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
          :class="{ sent: item.sent }"
        >
          <div class="guest-item-top">
            <div class="guest-item-info">
              <span class="guest-item-name">{{ item.name }}</span>
              <span v-if="item.passes" class="guest-item-passes">
                {{ item.passes }} {{ item.passes === 1 ? 'pase' : 'pases' }}
              </span>
            </div>

            <button
              type="button"
              class="sent-toggle"
              :class="{ active: item.sent }"
              @click="toggleSent(item.id)"
              :title="item.sent ? 'Marcar como pendiente' : 'Marcar como enviada'"
            >
              {{ item.sent ? '✓ Enviada' : 'Pendiente' }}
            </button>
          </div>

          <div class="guest-item-actions">
            <button
              type="button"
              class="mini-btn"
              @click="copyText(itemUrl(item), item.id)"
            >
              {{ copiedKey === item.id ? '✓ Link' : '🔗 Link' }}
            </button>

            <button
              type="button"
              class="mini-btn"
              @click="copyText(buildWaMessage(item.name, item.passes), `${item.id}-msg`)"
            >
              {{ copiedKey === `${item.id}-msg` ? '✓ Msg' : '💬 Msg' }}
            </button>

            <a
              :href="buildWaShareUrl(item.name, item.passes)"
              target="_blank"
              rel="noopener noreferrer"
              class="mini-btn mini-wa"
              @click="markAsSent(item.id)"
            >
              📲 WhatsApp
            </a>

            <a
              :href="itemUrl(item)"
              target="_blank"
              rel="noopener noreferrer"
              class="mini-btn mini-view"
              title="Ver invitación"
            >
              👁️
            </a>

            <button
              type="button"
              class="mini-btn mini-del"
              @click="removeGuest(item.id)"
              aria-label="Eliminar invitado"
            >
              ✕
            </button>
          </div>
        </li>
      </ul>

      <p v-if="filteredGuests.length === 0" class="helper-text empty-filter">
        No hay invitados que coincidan con ese filtro.
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { buildGuestInvitationUrl } from '../utils/guestUrl';

interface SavedGuest {
  id: string;
  name: string;
  passes: number | null;
  sent: boolean;
}

const STORAGE_KEY = 'nayed17_guests_v1';

const origin = ref('https://tu-invitacion.com');
const singleName = ref('');
const singlePasses = ref<number | null>(null);
const customPassesInput = ref<number | ''>('');
const batchInput = ref('');
const copiedKey = ref('');
const guestList = ref<SavedGuest[]>([]);
const searchQuery = ref('');
const statusFilter = ref<'all' | 'pending' | 'sent'>('all');

const filterTabs: Array<{ label: string; value: 'all' | 'pending' | 'sent' }> = [
  { label: 'Todas', value: 'all' },
  { label: 'Pendientes', value: 'pending' },
  { label: 'Enviadas', value: 'sent' }
];

const passPresets: Array<{ label: string; value: number | null }> = [
  { label: 'Sin especificar', value: null },
  { label: '1', value: 1 },
  { label: '2', value: 2 },
  { label: '3', value: 3 },
  { label: '4', value: 4 }
];

onMounted(() => {
  origin.value = window.location.origin;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        guestList.value = parsed;
      }
    }
  } catch {
    // Ignore invalid storage
  }
});

watch(
  guestList,
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
    } catch {
      // Ignore storage quota errors
    }
  },
  { deep: true }
);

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

const filteredGuests = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return guestList.value.filter((item) => {
    if (statusFilter.value === 'pending' && item.sent) return false;
    if (statusFilter.value === 'sent' && !item.sent) return false;
    if (q && !item.name.toLowerCase().includes(q)) return false;
    return true;
  });
});

const itemUrl = (item: SavedGuest) =>
  buildGuestInvitationUrl(origin.value, item.name, item.passes);

const allLinksText = computed(() =>
  guestList.value
    .map((item) => `${item.name}${item.passes ? ` (${item.passes} pases)` : ''}: ${itemUrl(item)}`)
    .join('\n')
);

const buildWaMessage = (name: string, passes: number | null) => {
  const cleanName = name.trim();
  const url = buildGuestInvitationUrl(origin.value, cleanName, passes);
  const passLine = passes
    ? `🎟️ *Pase válido para:* ${passes} ${passes === 1 ? 'persona' : 'personas'}\n`
    : '';

  return (
    `🪩🎀 *¡Hola, ${cleanName}!*\n\n` +
    `Te invito con muchísimo cariño a celebrar mi *Birthday #17*.\n\n` +
    `📅 *Sábado 5 de Diciembre · 5:00 pm*\n` +
    `📍 *Lugar:* Mi casa\n` +
    `${passLine}\n` +
    `✨ Abre tu invitación personalizada aquí:\n${url}`
  );
};

const buildWaShareUrl = (name: string, passes: number | null) => {
  const msg = buildWaMessage(name, passes);
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
};

const copyText = async (text: string, key: string) => {
  try {
    await navigator.clipboard.writeText(text);
    copiedKey.value = key;
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = '';
    }, 1800);
  } catch {
    // Fallback for restricted contexts
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    copiedKey.value = key;
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = '';
    }, 1800);
  }
};

const createGuestId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const addSingleToList = () => {
  const clean = singleName.value.trim();
  if (!clean) return;

  guestList.value.unshift({
    id: createGuestId(),
    name: clean.slice(0, 60),
    passes: singlePasses.value,
    sent: false
  });
  singleName.value = '';
  singlePasses.value = null;
  customPassesInput.value = '';
};

const importBatch = () => {
  const lines = batchInput.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const imported: SavedGuest[] = [];
  for (const line of lines) {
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

    imported.push({
      id: createGuestId(),
      name,
      passes,
      sent: false
    });
  }

  if (imported.length > 0) {
    guestList.value = [...imported, ...guestList.value];
    batchInput.value = '';
  }
};

const toggleSent = (id: string) => {
  const target = guestList.value.find((g) => g.id === id);
  if (target) target.sent = !target.sent;
};

const markAsSent = (id: string) => {
  const target = guestList.value.find((g) => g.id === id);
  if (target) target.sent = true;
};

const removeGuest = (id: string) => {
  guestList.value = guestList.value.filter((g) => g.id !== id);
};

const clearAllGuests = () => {
  guestList.value = [];
};
</script>

<style scoped>
.generator-page {
  min-height: 100dvh;
  background: linear-gradient(180deg, #1b1219 0%, #130c12 100%);
  padding: 20px 16px 40px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: #f6edf2;
}

.gen-header {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.back-link {
  align-self: flex-start;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.78rem;
  font-weight: 600;
  color: #f5b8cd;
  text-decoration: none;
  margin-bottom: 4px;
}

.back-link:hover {
  text-decoration: underline;
}

.gen-badge {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.68rem;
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
  font-size: 1.65rem;
  font-weight: 700;
  color: #ffffff;
}

.gen-subtitle {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.82rem;
  color: #d6c5ce;
  line-height: 1.45;
}

.gen-card {
  background: #ffffff;
  color: #1f2122;
  border-radius: 20px;
  border: 1px solid rgba(212, 127, 160, 0.35);
  padding: 18px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25);
}

.section-heading {
  font-family: 'Playfair Display', serif;
  font-size: 1.15rem;
  font-weight: 700;
  color: #3a2b32;
}

.helper-text {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.76rem;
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
  gap: 6px;
}

.field-group label {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.78rem;
  font-weight: 600;
  color: #4f3a44;
}

.field-group input,
.batch-textarea {
  width: 100%;
  padding: 11px 13px;
  border: 1px solid #e4d8de;
  border-radius: 12px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.88rem;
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
  padding: 7px 11px;
  border-radius: 99px;
  border: 1px solid #e4d8de;
  background: #fdfbfc;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.76rem;
  font-weight: 600;
  color: #5f6060;
  cursor: pointer;
  transition: all 0.2s;
}

.pass-chip.active {
  border-color: #d47fa0;
  background: #fdf2f6;
  color: #9e4b6c;
}

.pass-custom-input {
  width: 72px !important;
  padding: 6px 8px !important;
  font-size: 0.76rem !important;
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
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #9e4b6c;
}

.preview-script-name {
  font-family: 'Parisienne', 'Alex Brush', cursive;
  font-size: 2.1rem;
  color: #3a2b32;
  line-height: 1.15;
  word-break: break-word;
}

.preview-passes {
  margin-top: 2px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.7rem;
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
  font-size: 0.74rem;
  color: #5f6060;
  white-space: nowrap;
}

.actions-grid {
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
  font-size: 0.76rem;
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

.btn-action:not(:disabled):hover {
  transform: translateY(-1px);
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
  transition: opacity 0.2s, transform 0.15s;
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
  display: flex;
  gap: 6px;
}

.filter-tab {
  flex: 1;
  padding: 6px 8px;
  border-radius: 99px;
  border: 1px solid #e4d8de;
  background: #ffffff;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.72rem;
  font-weight: 600;
  color: #6b5b63;
  cursor: pointer;
}

.filter-tab.active {
  border-color: #d47fa0;
  background: #fdf2f6;
  color: #9e4b6c;
}

.empty-filter {
  text-align: center;
  padding: 8px 0;
}

.guest-items {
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
  gap: 10px;
}

.guest-item.sent {
  background: #f6fbf8;
  border-color: #bfe8cf;
}

.guest-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.guest-item-info {
  display: flex;
  align-items: baseline;
  gap: 8px;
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
  font-size: 0.7rem;
  font-weight: 600;
  color: #8c4764;
  background: #fdf2f6;
  padding: 2px 8px;
  border-radius: 99px;
}

.sent-toggle {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 99px;
  border: 1px solid #dfd4da;
  background: #ffffff;
  color: #6b5b63;
  cursor: pointer;
}

.sent-toggle.active {
  background: #e3f7eb;
  border-color: #25d366;
  color: #167c3c;
}

.guest-item-actions {
  display: flex;
  gap: 6px;
}

.mini-btn {
  flex: 1;
  padding: 8px 6px;
  border-radius: 9px;
  border: 1px solid #e4d8de;
  background: #ffffff;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.74rem;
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
  flex: 0 0 36px;
}

.mini-del {
  flex: 0 0 34px;
  color: #9e4b6c;
}
</style>
