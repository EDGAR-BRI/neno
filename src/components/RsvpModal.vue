<template>
  <div class="rsvp-wrapper">
    <!-- Trigger Button -->
    <button class="rsvp-trigger-btn" @click="isOpen = true; saveFeedback = ''; saveError = ''">
      <span class="btn-shimmer"></span>
      <span class="btn-icon" aria-hidden="true">
        <i class="fa-solid fa-envelope-open-text"></i>
      </span>
      <span class="btn-text">{{ hasConfirmedBefore ? 'Actualizar mi respuesta' : 'Confirmar Asistencia' }}</span>
    </button>

    <!-- Modal Backdrop -->
    <Transition name="fade">
      <div v-if="isOpen" class="modal-backdrop" @click.self="isOpen = false">
        <div class="modal-content">
          <button class="close-btn" @click="isOpen = false" aria-label="Cerrar">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>

          <div class="modal-header">
            <span class="modal-badge">R.S.V.P. · NAYED 17</span>
            <h2 class="modal-title">
              {{ guestName ? `¿Nos acompañas, ${guestName}?` : '¿Nos acompañas?' }}
            </h2>
            <p class="modal-subtitle">
              Confirma tu asistencia para celebrar juntos mis 17 años.
            </p>
            <p v-if="guestPasses" class="modal-passes">
              <i class="fa-solid fa-ticket" aria-hidden="true"></i>
              Tu invitación incluye {{ guestPasses }} {{ guestPasses === 1 ? 'pase' : 'pases' }}
            </p>
          </div>

          <form @submit.prevent="sendWhatsApp" class="rsvp-form">
            <div v-if="!hasUrlGuestName" class="form-group">
              <label for="rsvp-name">Tu Nombre</label>
              <input
                id="rsvp-name"
                v-model="guestName"
                type="text"
                placeholder="Ej. María José"
              />
            </div>

            <div class="form-group">
              <label>¿Asistirás al compartir?</label>
              <div class="status-options">
                <button
                  type="button"
                  class="status-btn"
                  :class="{ active: attendanceStatus === 'si' }"
                  @click="attendanceStatus = 'si'"
                >
                  <i class="fa-solid fa-champagne-glasses" aria-hidden="true"></i>
                  ¡Sí, ahí estaré!
                </button>
                <button
                  type="button"
                  class="status-btn"
                  :class="{ active: attendanceStatus === 'no' }"
                  @click="attendanceStatus = 'no'; songError = ''"
                >
                  <i class="fa-regular fa-face-sad-tear" aria-hidden="true"></i>
                  No podré ir
                </button>
              </div>
            </div>

            <div v-if="attendanceStatus === 'si'" class="karaoke-box">
              <div class="karaoke-head">
                <span class="karaoke-icon" aria-hidden="true">
                  <i class="fa-solid fa-microphone-lines"></i>
                </span>
                <div>
                  <p class="karaoke-title">¡Tendremos Karaoke!</p>
                  <p class="karaoke-sub">Agrega una canción de tu elección para cantarla juntos.</p>
                </div>
              </div>
              <div class="form-group">
                <label for="rsvp-song">
                  Canción para el Karaoke <span class="required-mark" aria-hidden="true">*</span>
                </label>
                <input
                  id="rsvp-song"
                  v-model="karaokeSong"
                  type="text"
                  maxlength="120"
                  :required="attendanceStatus === 'si'"
                  placeholder="Ej. Karol G - Provenza / Shakira - Antología"
                  @input="songError = ''"
                />
                <p v-if="songError" class="field-error" role="alert">{{ songError }}</p>
              </div>
            </div>

            <div v-if="attendanceStatus === 'si'" class="photo-box">
              <div class="photo-head">
                <span class="photo-icon" aria-hidden="true">
                  <i class="fa-solid fa-camera-retro"></i>
                </span>
                <div>
                  <p class="photo-title">
                    Foto para una sorpresa
                    <i class="fa-solid fa-gift photo-gift-icon" aria-hidden="true"></i>
                  </p>
                  <p class="photo-sub">
                    Sube una foto estilo perfil donde se vea bien tu cara (de frente y con buena luz). ¡Es para una sorpresa en el cumpleaños! Se optimiza automáticamente.
                  </p>
                </div>
              </div>

              <div class="photo-picker-row">
                <div class="photo-avatar-frame">
                  <img
                    v-if="photoPreviewUrl"
                    :src="photoPreviewUrl"
                    alt="Vista previa de tu foto de perfil"
                    class="photo-avatar-img"
                  />
                  <div v-else class="photo-avatar-placeholder" aria-hidden="true">
                    <i class="fa-solid fa-user"></i>
                  </div>
                </div>

                <div class="photo-controls">
                  <input
                    ref="photoInput"
                    type="file"
                    accept="image/*"
                    class="sr-only-input"
                    @change="handlePhotoSelect"
                  />
                  <button
                    type="button"
                    class="photo-upload-btn"
                    :disabled="isCompressingPhoto || isSubmittingWa || isSavingOnly"
                    @click="triggerPhotoPicker"
                  >
                    <i
                      :class="isCompressingPhoto ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-cloud-arrow-up'"
                      aria-hidden="true"
                    ></i>
                    {{
                      isCompressingPhoto
                        ? 'Optimizando...'
                        : photoPreviewUrl
                          ? 'Cambiar foto'
                          : 'Subir foto de perfil'
                    }}
                  </button>

                  <div v-if="photoPreviewUrl" class="photo-meta-row">
                    <span class="photo-ready-tag">
                      <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
                      {{ photoSizeKb ? `Foto lista · ${photoSizeKb} KB` : 'Foto guardada' }}
                    </span>
                    <button
                      type="button"
                      class="photo-remove-btn"
                      :disabled="isCompressingPhoto || isSubmittingWa || isSavingOnly"
                      @click="clearPhoto"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              </div>

              <p v-if="photoError" class="field-error" role="alert">{{ photoError }}</p>
            </div>

            <div class="form-group">
              <label for="message">Mensaje para Nayed (opcional)</label>
              <textarea
                id="message"
                v-model="customMessage"
                rows="2"
                placeholder="¡Felices 17, Nayed! Qué emoción celebrar contigo..."
              ></textarea>
            </div>

            <button
              type="submit"
              class="submit-whatsapp-btn"
              :disabled="isSubmittingWa || isCompressingPhoto || isSavingOnly"
            >
              <i
                :class="isSubmittingWa ? 'fa-solid fa-spinner fa-spin wa-icon' : 'fa-brands fa-whatsapp wa-icon'"
                aria-hidden="true"
              ></i>
              {{ isSubmittingWa ? 'Guardando y abriendo WhatsApp...' : 'Confirmar por WhatsApp' }}
            </button>

            <button
              type="button"
              class="submit-save-btn"
              :disabled="isSavingOnly || isCompressingPhoto || isSubmittingWa"
              @click="saveResponseOnly"
            >
              <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
              {{ isSavingOnly ? 'Guardando...' : 'Solo guardar / actualizar respuesta' }}
            </button>

            <p v-if="saveFeedback" class="save-feedback" role="status">
              <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
              {{ saveFeedback }}
            </p>
            <p v-if="saveError" class="save-error" role="alert">
              <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
              {{ saveError }}
            </p>
          </form>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { getGuestFromUrl } from '../utils/guestUrl';
import { compressProfilePhoto } from '../utils/imageCompress';

const MY_RSVP_STORAGE_PREFIX = 'nayed17_my_rsvp_v1:';

interface StoredLocalRsvp {
  id: string;
  name: string;
  passes: number | null;
  status: 'si' | 'no';
  song: string;
  message: string;
  hasPhoto?: boolean;
  savedAt: string;
}

const isOpen = ref(false);
const guestId = ref('');
const guestName = ref('');
const hasUrlGuestName = ref(false);
const guestPasses = ref<number | null>(null);
const attendanceStatus = ref<'si' | 'no'>('si');
const karaokeSong = ref('');
const songError = ref('');
const customMessage = ref('');
const isSavingOnly = ref(false);
const isSubmittingWa = ref(false);
const saveFeedback = ref('');
const saveError = ref('');
const hasConfirmedBefore = ref(false);

const photoInput = ref<HTMLInputElement | null>(null);
const hasExistingPhoto = ref(false);
const photoCacheBust = ref(Date.now());
const pendingPhotoData = ref<string | null>(null);
const removeExistingPhoto = ref(false);
const photoSizeKb = ref<number | null>(null);
const isCompressingPhoto = ref(false);
const photoError = ref('');

const photoPreviewUrl = computed(() => {
  if (pendingPhotoData.value) {
    return pendingPhotoData.value;
  }
  if (hasExistingPhoto.value && !removeExistingPhoto.value && guestId.value) {
    return `/api/photo?id=${encodeURIComponent(guestId.value)}&v=${photoCacheBust.value}`;
  }
  return '';
});

function getLocalRsvpStorageKey(id: string, name: string): string {
  const keyPart = id.trim() || name.trim().toLowerCase().replace(/\s+/g, ' ');
  return keyPart ? `${MY_RSVP_STORAGE_PREFIX}${keyPart}` : '';
}

function readLocalRsvp(id: string, name: string): StoredLocalRsvp | null {
  try {
    const key = getLocalRsvpStorageKey(id, name);
    if (!key) return null;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLocalRsvp>;
    if (parsed.status !== 'si' && parsed.status !== 'no') return null;
    return {
      id: typeof parsed.id === 'string' ? parsed.id : id,
      name: typeof parsed.name === 'string' ? parsed.name : name,
      passes: typeof parsed.passes === 'number' ? parsed.passes : null,
      status: parsed.status,
      song: typeof parsed.song === 'string' ? parsed.song : '',
      message: typeof parsed.message === 'string' ? parsed.message : '',
      hasPhoto: Boolean(parsed.hasPhoto),
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : ''
    };
  } catch {
    return null;
  }
}

function writeLocalRsvp(record: StoredLocalRsvp) {
  try {
    const key = getLocalRsvpStorageKey(record.id, record.name);
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

function triggerPhotoPicker() {
  photoError.value = '';
  photoInput.value?.click();
}

async function handlePhotoSelect(event: Event) {
  const input = event.target as HTMLInputElement | null;
  const file = input?.files?.[0];
  if (!file) return;

  photoError.value = '';
  saveError.value = '';
  isCompressingPhoto.value = true;

  try {
    const compressed = await compressProfilePhoto(file);
    pendingPhotoData.value = compressed.dataUrl;
    photoSizeKb.value = compressed.sizeKb;
    removeExistingPhoto.value = false;
  } catch (err: unknown) {
    photoError.value =
      err instanceof Error ? err.message : 'No se pudo procesar la foto. Intenta con otra.';
  } finally {
    isCompressingPhoto.value = false;
    if (input) input.value = '';
  }
}

function clearPhoto() {
  pendingPhotoData.value = null;
  photoSizeKb.value = null;
  photoError.value = '';
  if (hasExistingPhoto.value) {
    removeExistingPhoto.value = true;
  }
}

onMounted(async () => {
  const info = getGuestFromUrl();
  if (info.id) guestId.value = info.id;
  if (info.name) {
    guestName.value = info.name;
    hasUrlGuestName.value = true;
  }
  if (info.passes) guestPasses.value = info.passes;

  const savedLocal = readLocalRsvp(info.id, info.name);
  if (savedLocal) {
    hasConfirmedBefore.value = true;
    attendanceStatus.value = savedLocal.status;
    karaokeSong.value = savedLocal.song;
    customMessage.value = savedLocal.message;
    if (savedLocal.hasPhoto && (info.id || savedLocal.id)) {
      hasExistingPhoto.value = true;
    }
  }

  if (info.id || (savedLocal && (info.name || savedLocal.name))) {
    try {
      const res = await fetch('/api/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          syncFromLink: {
            id: info.id || savedLocal?.id || undefined,
            name: info.name || savedLocal?.name || '',
            passes: info.passes ?? savedLocal?.passes ?? null,
            ...(savedLocal
              ? {
                  status: savedLocal.status,
                  song: savedLocal.song,
                  message: savedLocal.message
                }
              : {})
          }
        })
      });
      if (res.ok) {
        const data = (await res.json()) as {
          invitation?: {
            id?: string;
            rsvpStatus?: 'pending' | 'si' | 'no';
            karaokeSong?: string;
            rsvpMessage?: string;
            hasPhoto?: boolean;
          } | null;
        };
        const inv = data?.invitation;
        if (inv) {
          if (inv.id && !guestId.value) {
            guestId.value = inv.id;
          }
          if (typeof inv.hasPhoto === 'boolean') {
            hasExistingPhoto.value = inv.hasPhoto;
            if (inv.hasPhoto) {
              photoCacheBust.value = Date.now();
            }
          }
          if (!savedLocal && (inv.rsvpStatus === 'si' || inv.rsvpStatus === 'no')) {
            hasConfirmedBefore.value = true;
            attendanceStatus.value = inv.rsvpStatus;
            karaokeSong.value = inv.karaokeSong || '';
            customMessage.value = inv.rsvpMessage || '';
          }
        }
      }
    } catch {
      // No bloquear la página si falla la sincronización en segundo plano
    }
  }
});

interface RsvpPayload {
  id?: string;
  name: string;
  passes: number | null;
  status: 'si' | 'no';
  song: string;
  message: string;
  photoData?: string;
}

function validateAndBuildPayload(): RsvpPayload | null {
  const isGoing = attendanceStatus.value === 'si';
  const cleanName = guestName.value.trim();
  const cleanSong = isGoing ? karaokeSong.value.trim() : '';
  const cleanMessage = customMessage.value.trim();

  if (isGoing && !cleanSong) {
    songError.value = 'Por favor escribe la canción que quieres cantar en el karaoke.';
    return null;
  }
  songError.value = '';
  photoError.value = '';
  saveError.value = '';
  saveFeedback.value = '';

  let photoData: string | undefined;
  if (isGoing) {
    if (pendingPhotoData.value) {
      photoData = pendingPhotoData.value;
    } else if (removeExistingPhoto.value) {
      photoData = '';
    }
  }

  writeLocalRsvp({
    id: guestId.value,
    name: cleanName,
    passes: guestPasses.value,
    status: attendanceStatus.value,
    song: cleanSong,
    message: cleanMessage,
    hasPhoto: isGoing ? Boolean(photoPreviewUrl.value) : hasExistingPhoto.value,
    savedAt: new Date().toISOString()
  });

  return {
    id: guestId.value || undefined,
    name: cleanName,
    passes: guestPasses.value,
    status: attendanceStatus.value,
    song: cleanSong,
    message: cleanMessage,
    ...(photoData !== undefined ? { photoData } : {})
  };
}

function applySavedServerState(
  payload: RsvpPayload,
  invitation?: { id?: string; hasPhoto?: boolean } | null
) {
  if (invitation?.id) {
    guestId.value = invitation.id;
  }
  if (typeof invitation?.hasPhoto === 'boolean') {
    hasExistingPhoto.value = invitation.hasPhoto;
    pendingPhotoData.value = null;
    removeExistingPhoto.value = false;
    photoSizeKb.value = null;
    if (invitation.hasPhoto) {
      photoCacheBust.value = Date.now();
    }
  }
  writeLocalRsvp({
    id: guestId.value,
    name: payload.name,
    passes: payload.passes,
    status: payload.status,
    song: payload.song,
    message: payload.message,
    hasPhoto: Boolean(invitation?.hasPhoto ?? photoPreviewUrl.value),
    savedAt: new Date().toISOString()
  });
}

const saveResponseOnly = async () => {
  const payload = validateAndBuildPayload();
  if (!payload) return;

  isSavingOnly.value = true;
  try {
    const res = await fetch('/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = (await res.json()) as {
      error?: string;
      invitation?: { id?: string; hasPhoto?: boolean };
    };
    if (!res.ok) {
      saveError.value = data.error || 'No se pudo guardar tu respuesta. Intenta de nuevo.';
      return;
    }

    applySavedServerState(payload, data.invitation);
    hasConfirmedBefore.value = true;
    saveFeedback.value = data.invitation?.hasPhoto
      ? '¡Listo! Tu respuesta, canción y foto quedaron guardadas.'
      : '¡Listo! Tu respuesta y canción quedaron guardadas.';
  } catch {
    saveError.value = 'Error de conexión al guardar. Verifica tu internet e intenta de nuevo.';
  } finally {
    isSavingOnly.value = false;
  }
};

const sendWhatsApp = async () => {
  const payload = validateAndBuildPayload();
  if (!payload) return;

  const isGoing = payload.status === 'si';
  const hasPhotoAttached = isGoing && Boolean(photoPreviewUrl.value);

  isSubmittingWa.value = true;
  try {
    const res = await fetch('/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = (await res.json()) as {
      error?: string;
      invitation?: { id?: string; hasPhoto?: boolean };
    };
    if (!res.ok) {
      saveError.value = data.error || 'No se pudo guardar tu confirmación. Intenta de nuevo.';
      return;
    }

    applySavedServerState(payload, data.invitation);
    hasConfirmedBefore.value = true;

    let text = `🪩 *CONFIRMACIÓN · 17 DE NAYED*\n\n`;

    if (payload.name) {
      text += `👤 *Invitado:* ${payload.name}\n`;
    }
    if (payload.passes) {
      text += `🎟️ *Pases:* ${payload.passes} ${payload.passes === 1 ? 'persona' : 'personas'}\n`;
    }

    text += `✨ *Respuesta:* ${
      isGoing
        ? '¡Hola Nayed! Confirmo con mucho gusto mi asistencia a tus 17 🥳🎀'
        : '¡Hola Nayed! Lamentablemente no podré asistir esta vez 🥺'
    }\n`;

    if (payload.song) {
      text += `🎤 *Canción Karaoke:* ${payload.song}\n`;
    }

    if (hasPhotoAttached) {
      text += `📸 *Foto sorpresa:* ¡Lista y subida!\n`;
    }

    if (payload.message) {
      text += `💌 *Mensaje:* ${payload.message}\n`;
    }

    text += `\n📅 *Evento:* Sábado 5 de Diciembre · 5:00 pm\n📍 *Lugar:* Mi casa (https://maps.app.goo.gl/2YRbVZ77zuzh4L7CA)`;

    const rawPhone = (import.meta.env.PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');
    const waUrl = rawPhone
      ? `https://api.whatsapp.com/send?phone=${rawPhone}&text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;

    const win = window.open(waUrl, '_blank');
    if (!win) {
      window.location.href = waUrl;
    }
    isOpen.value = false;
  } catch {
    saveError.value = 'Error de conexión al guardar tu foto y respuesta. Intenta de nuevo.';
  } finally {
    isSubmittingWa.value = false;
  }
};
</script>

<style scoped>
.rsvp-wrapper {
  width: 100%;
}

.rsvp-trigger-btn {
  position: relative;
  width: 100%;
  padding: 16px 24px;
  background: linear-gradient(135deg, #2d1c27 0%, #170f15 100%);
  color: #fce7f0;
  border: 1px solid rgba(242, 167, 195, 0.75);
  border-radius: 999px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.92rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35), 0 0 18px rgba(212, 127, 160, 0.3);
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.rsvp-trigger-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45), 0 0 26px rgba(242, 167, 195, 0.5);
  border-color: #f5b8cd;
}

.rsvp-trigger-btn:active {
  transform: translateY(1px);
}

.btn-icon {
  font-size: 1.2rem;
}

.btn-shimmer {
  position: absolute;
  top: 0;
  left: -100%;
  width: 60%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 224, 238, 0.28) 50%,
    transparent 100%
  );
  transform: skewX(-25deg);
  animation: btnGleam 3.5s infinite;
}

@keyframes btnGleam {
  0% { left: -100%; }
  35%, 100% { left: 160%; }
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(19, 12, 18, 0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 9999;
  padding: 0;
}

@media (min-width: 480px) {
  .modal-backdrop {
    align-items: center;
    padding: 20px;
  }
}

.modal-content {
  position: relative;
  width: 100%;
  max-width: 440px;
  background: #ffffff;
  border-radius: 28px 28px 0 0;
  padding: 28px 24px 34px;
  box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.4);
  max-height: 90dvh;
  overflow-y: auto;
  animation: slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

@media (min-width: 480px) {
  .modal-content {
    border-radius: 24px;
    border: 1px solid rgba(212, 127, 160, 0.3);
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
    animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }
}

.close-btn {
  position: absolute;
  top: 16px;
  right: 18px;
  background: #f9eef2;
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  font-size: 16px;
  color: #7c3853;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-header {
  text-align: center;
  margin-bottom: 20px;
}

.modal-badge {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #9e4b6c;
  background: #fdf2f6;
  border: 1px solid rgba(212, 127, 160, 0.3);
  padding: 4px 12px;
  border-radius: 99px;
  display: inline-block;
  margin-bottom: 8px;
}

.modal-title {
  font-family: 'Playfair Display', serif;
  font-size: 1.5rem;
  color: #1f2122;
  margin-bottom: 6px;
}

.modal-subtitle {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.84rem;
  color: #666;
  line-height: 1.4;
}

.modal-passes {
  display: inline-block;
  margin-top: 8px;
  padding: 4px 10px;
  border-radius: 99px;
  background: #fdf2f6;
  color: #8c4764;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.76rem;
  font-weight: 600;
}

.rsvp-form {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
}

.form-group label {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.8rem;
  font-weight: 600;
  color: #3a2b32;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #e4d8de;
  border-radius: 12px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.9rem;
  color: #1f2122;
  background: #fdfbfc;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  border-color: #d47fa0;
  box-shadow: 0 0 0 3px rgba(212, 127, 160, 0.18);
  background: #fff;
}

.status-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.status-btn {
  padding: 12px 8px;
  border: 1.5px solid #eadde3;
  border-radius: 12px;
  background: #fff;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.85rem;
  font-weight: 600;
  color: #555;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s;
}

.status-btn.active {
  border-color: #d47fa0;
  background: #fdf2f6;
  color: #9e4b6c;
}

.karaoke-box {
  background: linear-gradient(135deg, #fff5f9 0%, #fdf2f6 100%);
  border: 1px solid rgba(212, 127, 160, 0.4);
  border-radius: 14px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.karaoke-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  text-align: left;
}

.karaoke-icon {
  font-size: 1.2rem;
  line-height: 1.2;
  color: #b85d80;
  margin-top: 2px;
}

.karaoke-title {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.82rem;
  font-weight: 700;
  color: #8c3d5d;
  margin-bottom: 2px;
}

.karaoke-sub,
.photo-sub {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.74rem;
  color: #6b535e;
  line-height: 1.35;
}

.photo-box {
  background: linear-gradient(135deg, #fff8fb 0%, #fdf2f6 100%);
  border: 1px dashed rgba(212, 127, 160, 0.55);
  border-radius: 14px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.photo-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  text-align: left;
}

.photo-icon {
  font-size: 1.15rem;
  line-height: 1.2;
  color: #b85d80;
  margin-top: 2px;
}

.photo-title {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.82rem;
  font-weight: 700;
  color: #8c3d5d;
  margin-bottom: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.photo-gift-icon {
  color: #d47fa0;
}

.photo-picker-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.photo-avatar-frame {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  border: 2.5px solid rgba(212, 127, 160, 0.55);
  background: #ffffff;
  overflow: hidden;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(158, 75, 108, 0.14);
}

.photo-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
  display: block;
}

.photo-avatar-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f9eef2;
  color: #c88ba3;
  font-size: 1.9rem;
}

.photo-controls {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 7px;
}

.sr-only-input {
  display: none;
}

.photo-upload-btn {
  padding: 9px 14px;
  border-radius: 10px;
  border: 1px solid rgba(184, 93, 128, 0.45);
  background: #ffffff;
  color: #7c3853;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.78rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.15s;
}

.photo-upload-btn:hover:not(:disabled) {
  background: #fbe8f0;
  transform: translateY(-1px);
}

.photo-upload-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.photo-meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.photo-ready-tag {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.72rem;
  font-weight: 600;
  color: #166534;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.photo-remove-btn {
  background: none;
  border: none;
  padding: 0;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.72rem;
  font-weight: 600;
  color: #9f1239;
  text-decoration: underline;
  cursor: pointer;
}

.photo-remove-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.required-mark {
  color: #c0395b;
  font-weight: 700;
}

.field-error {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.74rem;
  font-weight: 600;
  color: #c0395b;
  margin-top: 2px;
}

.submit-whatsapp-btn {
  width: 100%;
  padding: 14px;
  background: #25d366;
  color: #fff;
  border: none;
  border-radius: 14px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.95rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(37, 211, 102, 0.35);
  margin-top: 6px;
  transition: transform 0.2s, background-color 0.2s;
}

.submit-whatsapp-btn:hover:not(:disabled) {
  background: #20ba59;
  transform: translateY(-1px);
}

.submit-whatsapp-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.wa-icon {
  font-size: 1.25rem;
  line-height: 1;
}

.submit-save-btn {
  width: 100%;
  padding: 12px 14px;
  background: #fdf2f6;
  color: #6d2f48;
  border: 1px solid rgba(184, 93, 128, 0.38);
  border-radius: 14px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.85rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.2s;
}

.submit-save-btn:hover:not(:disabled) {
  background: #fbe4ee;
  transform: translateY(-1px);
}

.submit-save-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.save-feedback,
.save-error {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.78rem;
  font-weight: 600;
  border-radius: 10px;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.save-feedback {
  background: #ecfdf5;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.save-error {
  background: #fff1f2;
  color: #9f1239;
  border: 1px solid #fecdd3;
}

@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

@keyframes scaleIn {
  from { transform: scale(0.92); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
