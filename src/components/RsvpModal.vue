<template>
  <div class="rsvp-wrapper">
    <!-- Trigger Button -->
    <button class="rsvp-trigger-btn" @click="isOpen = true">
      <span class="btn-shimmer"></span>
      <span class="btn-icon">🎀</span>
      <span class="btn-text">Confirmar Asistencia</span>
    </button>

    <!-- Modal Backdrop -->
    <Transition name="fade">
      <div v-if="isOpen" class="modal-backdrop" @click.self="isOpen = false">
        <div class="modal-content">
          <button class="close-btn" @click="isOpen = false" aria-label="Cerrar">
            ✕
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
              🎟️ Tu invitación incluye {{ guestPasses }} {{ guestPasses === 1 ? 'pase' : 'pases' }}
            </p>
          </div>

          <form @submit.prevent="sendWhatsApp" class="rsvp-form">
            <div class="form-group">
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
                  <span>🎉</span> ¡Sí, ahí estaré!
                </button>
                <button
                  type="button"
                  class="status-btn"
                  :class="{ active: attendanceStatus === 'no' }"
                  @click="attendanceStatus = 'no'"
                >
                  <span>🥺</span> No podré ir
                </button>
              </div>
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

            <button type="submit" class="submit-whatsapp-btn">
              <svg viewBox="0 0 24 24" class="wa-icon">
                <path
                  fill="currentColor"
                  d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.28-2.42 5.84-1.56 1.56-3.64 2.42-5.83 2.42-1.46 0-2.88-.39-4.13-1.13l-.3-.18-3.08.81.82-3-.2-.31c-.81-1.3-1.24-2.81-1.24-4.45 0-4.54 3.7-8.24 8.24-8.24m4.52 11.59c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.12-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.13.17 1.78 2.72 4.31 3.81.6.26 1.07.42 1.44.54.61.19 1.16.17 1.6.1.49-.07 1.47-.6 1.68-1.18.21-.59.21-1.09.14-1.19-.06-.1-.22-.17-.47-.29"
                />
              </svg>
              Confirmar por WhatsApp
            </button>
          </form>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getGuestFromUrl } from '../utils/guestUrl';

const isOpen = ref(false);
const guestName = ref('');
const guestPasses = ref<number | null>(null);
const attendanceStatus = ref<'si' | 'no'>('si');
const customMessage = ref('');

onMounted(() => {
  const info = getGuestFromUrl();
  if (info.name) guestName.value = info.name;
  if (info.passes) guestPasses.value = info.passes;
});

const sendWhatsApp = () => {
  const isGoing = attendanceStatus.value === 'si';
  let text = `🪩 *CONFIRMACIÓN · 17 DE NAYED*\n\n`;

  if (guestName.value.trim()) {
    text += `👤 *Invitado:* ${guestName.value.trim()}\n`;
  }
  if (guestPasses.value) {
    text += `🎟️ *Pases:* ${guestPasses.value} ${guestPasses.value === 1 ? 'persona' : 'personas'}\n`;
  }

  text += `✨ *Respuesta:* ${
    isGoing
      ? '¡Hola Nayed! Confirmo con mucho gusto mi asistencia a tus 17 🥳🎀'
      : '¡Hola Nayed! Lamentablemente no podré asistir esta vez 🥺'
  }\n`;

  if (customMessage.value.trim()) {
    text += `💌 *Mensaje:* ${customMessage.value.trim()}\n`;
  }

  text += `\n📅 *Evento:* Sábado 5 de Diciembre · 5:00 pm\n📍 *Lugar:* Mi casa (https://maps.app.goo.gl/2YRbVZ77zuzh4L7CA)`;

  const rawPhone = (import.meta.env.PUBLIC_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const waUrl = rawPhone
    ? `https://api.whatsapp.com/send?phone=${rawPhone}&text=${encodeURIComponent(text)}`
    : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(waUrl, '_blank');
  isOpen.value = false;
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

.submit-whatsapp-btn:hover {
  background: #20ba59;
  transform: translateY(-1px);
}

.wa-icon {
  width: 22px;
  height: 22px;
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
