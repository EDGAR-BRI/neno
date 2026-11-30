<template>
  <Transition name="tiktok-hint" type="transition">
    <button
      v-if="showIndicator"
      type="button"
      class="tiktok-scroll-pill"
      aria-label="Desliza hacia arriba para ver más detalles y confirmar asistencia"
      @click="scrollToDetails"
    >
      <span class="chevrons-stack" aria-hidden="true">
        <svg class="chevron chevron-1" viewBox="0 0 24 14" fill="none">
          <path d="M3 11L12 3L21 11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <svg class="chevron chevron-2" viewBox="0 0 24 14" fill="none">
          <path d="M3 11L12 3L21 11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <span class="scroll-label">Desliza</span>
    </button>
  </Transition>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

const showIndicator = ref(false);
let fallbackTimer = 0;

const updateVisibilityOnScroll = () => {
  // Hide as soon as the guest starts scrolling down to read details
  if (window.scrollY > 90) {
    showIndicator.value = false;
  }
};

const scrollToDetails = () => {
  showIndicator.value = false;
  const target = document.getElementById('interactive-panel');
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    window.scrollBy({ top: window.innerHeight * 0.75, behavior: 'smooth' });
  }
};

const revealIfTop = () => {
  if (fallbackTimer) {
    clearTimeout(fallbackTimer);
    fallbackTimer = 0;
  }
  if (window.scrollY <= 90) {
    showIndicator.value = true;
  }
};

onMounted(() => {
  window.addEventListener('scroll', updateVisibilityOnScroll, { passive: true });
  window.addEventListener('star-intro-finished', revealIfTop);

  // Fallback in case intro was already skipped or completed quickly
  fallbackTimer = window.setTimeout(revealIfTop, 1650);
});

onUnmounted(() => {
  window.removeEventListener('scroll', updateVisibilityOnScroll);
  window.removeEventListener('star-intro-finished', revealIfTop);
  if (fallbackTimer) clearTimeout(fallbackTimer);
});
</script>

<style scoped>
.tiktok-scroll-pill {
  position: fixed;
  bottom: max(18px, env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 18px 9px;
  border-radius: 999px;
  background: rgba(24, 15, 22, 0.76);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(245, 184, 205, 0.5);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35), 0 0 14px rgba(212, 127, 160, 0.28);
  color: #fce7f0;
  cursor: pointer;
  user-select: none;
  animation: pillFloat 2s ease-in-out infinite;
}

.tiktok-scroll-pill:hover {
  background: rgba(34, 20, 30, 0.88);
  border-color: #f5b8cd;
}

.chevrons-stack {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 0;
  margin-bottom: 1px;
}

.chevron {
  width: 16px;
  height: 9px;
  color: #f5b8cd;
}

.chevron-1 {
  animation: tiktokSwipe 1.35s ease-in-out infinite;
}

.chevron-2 {
  margin-top: -3px;
  animation: tiktokSwipe 1.35s ease-in-out 0.22s infinite;
}

.scroll-label {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #ffffff;
}

@keyframes tiktokSwipe {
  0%, 100% {
    opacity: 0.28;
    transform: translateY(2px);
  }
  50% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

@keyframes pillFloat {
  0%, 100% {
    transform: translateX(-50%) translateY(0);
  }
  50% {
    transform: translateX(-50%) translateY(-4px);
  }
}

.tiktok-hint-enter-active,
.tiktok-hint-leave-active {
  transition: opacity 0.35s ease, transform 0.35s ease;
}

.tiktok-hint-enter-from,
.tiktok-hint-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(12px);
}
</style>
