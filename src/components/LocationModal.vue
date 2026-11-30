<template>
  <div>
    <!-- Interactive Location Trigger matching Canva Pin + "Mi casa" -->
    <div 
      class="location-trigger" 
      role="button" 
      tabindex="0" 
      @click="isOpen = true"
      @keydown.enter="isOpen = true"
      title="Toca para ver la ubicación"
    >
      <div class="pin-icon-wrap">
        <svg class="location-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="12" cy="9" r="2.7" stroke-linecap="round" stroke-linejoin="round"/>
          <ellipse cx="12" cy="21" rx="5.5" ry="1.6" stroke-linecap="round"/>
        </svg>
      </div>
      <span class="location-text">Mi casa</span>
    </div>

    <!-- Location Modal Backdrop -->
    <Transition name="fade">
      <div v-if="isOpen" class="loc-modal-backdrop" @click.self="isOpen = false">
        <div class="loc-modal-card">
          <button class="loc-close-btn" @click="isOpen = false" aria-label="Cerrar">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>

          <div class="loc-icon-bubble">
            <svg viewBox="0 0 24 24" class="bubble-pin" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="12" cy="9" r="3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>

          <h3 class="loc-title">Ubicación del Compartir</h3>
          <p class="loc-place-name">Mi casa</p>
          <p class="loc-desc">
            Sábado 5 de Diciembre · 5:00 pm. Toca abajo para abrir la ubicación:
          </p>

          <div class="map-actions">
            <a 
              :href="locationUrl" 
              target="_blank" 
              rel="noopener noreferrer" 
              class="map-btn open-location"
            >
              <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
              <span>Abrir Ubicación</span>
            </a>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const isOpen = ref(false);

// Preserved from main as requested
const locationUrl = 'https://maps.app.goo.gl/2YRbVZ77zuzh4L7CA';
</script>

<style scoped>
.location-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2.2cqw;
  cursor: pointer;
  padding: 1cqw 3.2cqw;
  border-radius: 99px;
  transition: all 0.25s ease;
  user-select: none;
  background: transparent;
}

.location-trigger:hover {
  background: rgba(255, 255, 255, 0.55);
  box-shadow: 0 4px 14px rgba(158, 75, 108, 0.14);
  transform: translateY(-1px);
}

.pin-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
}

.location-pin {
  width: 7.4cqw;
  height: 7.4cqw;
  color: #1f2122;
  stroke: #1f2122;
}

.location-text {
  font-family: 'Playfair Display', 'Bodoni Moda', serif;
  font-size: 7.5cqw;
  font-weight: 500;
  color: #1f2122;
  letter-spacing: 0.01em;
  line-height: 1;
}

/* Modal Styling */
.loc-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(19, 12, 18, 0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
}

.loc-modal-card {
  position: relative;
  width: 100%;
  max-width: 380px;
  background: #ffffff;
  border-radius: 24px;
  border: 1px solid rgba(212, 127, 160, 0.35);
  padding: 28px 22px;
  text-align: center;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
  animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.loc-close-btn {
  position: absolute;
  top: 14px;
  right: 14px;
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

.loc-icon-bubble {
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: #fdf2f6;
  border: 1px solid rgba(212, 127, 160, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
}

.bubble-pin {
  width: 30px;
  height: 30px;
  color: #b85d80;
}

.loc-title {
  font-family: 'Playfair Display', serif;
  font-size: 1.4rem;
  color: #1f2122;
  margin-bottom: 4px;
}

.loc-place-name {
  font-family: 'Parisienne', 'Playfair Display', serif;
  font-size: 1.75rem;
  color: #9e4b6c;
  margin-bottom: 10px;
}

.loc-desc {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.85rem;
  color: #666666;
  line-height: 1.45;
  margin-bottom: 22px;
}

.map-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.map-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 13px;
  border-radius: 12px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
  transition: transform 0.2s, box-shadow 0.2s;
}

.map-btn.open-location {
  background: linear-gradient(135deg, #2a1b24 0%, #170f15 100%);
  color: #f9d8e5;
  border: 1px solid rgba(242, 167, 195, 0.65);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.25), 0 0 12px rgba(212, 127, 160, 0.25);
  letter-spacing: 0.04em;
}

.map-btn.open-location:hover {
  background: #1f131b;
  border-color: #f5b8cd;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35), 0 0 18px rgba(212, 127, 160, 0.45);
  transform: translateY(-2px);
}

@keyframes popIn {
  from { opacity: 0; transform: scale(0.92); }
  to { opacity: 1; transform: scale(1); }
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
