<template>
  <button
    v-if="isSupported"
    type="button"
    class="fullscreen-btn"
    :class="{ active: isFullscreen }"
    :aria-label="isFullscreen ? 'Salir de pantalla completa' : 'Ver en pantalla completa'"
    :title="isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'"
    @click="toggleFullscreen"
  >
    <i
      :class="isFullscreen ? 'fa-solid fa-compress' : 'fa-solid fa-expand'"
      aria-hidden="true"
    ></i>
  </button>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebkitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

const isSupported = ref(false);
const isFullscreen = ref(false);
let autoArmed = true;

const getFullscreenElement = (): Element | null => {
  const doc = document as WebkitDocument;
  return document.fullscreenElement || doc.webkitFullscreenElement || null;
};

const syncFullscreenState = () => {
  isFullscreen.value = Boolean(getFullscreenElement());
};

const enterFullscreen = async () => {
  if (getFullscreenElement()) return;
  const el = document.documentElement as WebkitElement;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
    }
  } catch {
    // Browser blocked fullscreen request (e.g. non-gesture or restricted iframe)
  }
};

const exitFullscreen = async () => {
  const doc = document as WebkitDocument;
  try {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit errors
  }
};

const toggleFullscreen = () => {
  autoArmed = false;
  if (getFullscreenElement()) {
    void exitFullscreen();
  } else {
    void enterFullscreen();
  }
};

const handleFirstInteraction = (event: Event) => {
  if (!autoArmed || getFullscreenElement()) return;
  const target = event.target as HTMLElement | null;
  if (target) {
    if (target.closest('.fullscreen-btn')) return;
    if (target.closest('a, input, textarea, select')) return;
  }
  autoArmed = false;
  removeFirstInteractionListeners();
  void enterFullscreen();
};

const removeFirstInteractionListeners = () => {
  window.removeEventListener('click', handleFirstInteraction, true);
  window.removeEventListener('touchend', handleFirstInteraction, true);
};

onMounted(() => {
  const el = document.documentElement as WebkitElement;
  isSupported.value = Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
  if (!isSupported.value) return;

  syncFullscreenState();
  document.addEventListener('fullscreenchange', syncFullscreenState);
  document.addEventListener('webkitfullscreenchange', syncFullscreenState);

  window.addEventListener('click', handleFirstInteraction, { capture: true, passive: true });
  window.addEventListener('touchend', handleFirstInteraction, { capture: true, passive: true });
});

onUnmounted(() => {
  removeFirstInteractionListeners();
  document.removeEventListener('fullscreenchange', syncFullscreenState);
  document.removeEventListener('webkitfullscreenchange', syncFullscreenState);
});
</script>

<style scoped>
.fullscreen-btn {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  right: max(12px, env(safe-area-inset-right));
  z-index: 45;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(245, 184, 205, 0.45);
  background: rgba(24, 15, 22, 0.72);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: #fce7f0;
  font-size: 0.9rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
}

.fullscreen-btn:hover {
  transform: scale(1.06);
  border-color: #f5b8cd;
  background: rgba(34, 20, 30, 0.88);
}

.fullscreen-btn.active {
  border-color: #f5b8cd;
  color: #f5b8cd;
}
</style>
