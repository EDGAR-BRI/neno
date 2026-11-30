<template>
  <Transition name="banner-reveal">
    <aside v-if="guest.name" class="guest-banner" aria-label="Invitación personalizada">
      <div class="banner-shimmer"></div>
      <div class="banner-inner">
        <div class="banner-eyebrow">
          <i class="fa-solid fa-star sparkle-dot" aria-hidden="true"></i>
          <span>Invitación especial para</span>
          <i class="fa-solid fa-star sparkle-dot" aria-hidden="true"></i>
        </div>

        <p class="guest-name-script">{{ guest.name }}</p>

        <div v-if="guest.passes" class="passes-pill">
          <i class="fa-solid fa-ticket" aria-hidden="true"></i>
          <span>
            Pase válido para {{ guest.passes }}
            {{ guest.passes === 1 ? 'persona' : 'personas' }}
          </span>
        </div>
      </div>
    </aside>
  </Transition>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getGuestFromUrl, type GuestInfo } from '../utils/guestUrl';

const guest = ref<GuestInfo>({ name: '', passes: null });

onMounted(() => {
  guest.value = getGuestFromUrl();
  if (guest.value.name) {
    document.title = `Nayed 17 · Invitación para ${guest.value.name}`;
  }
});
</script>

<style scoped>
.guest-banner {
  position: relative;
  width: 100%;
  background: linear-gradient(135deg, #fff5f8 0%, #f8e6ee 50%, #f4eff2 100%);
  border-bottom: 1px solid rgba(212, 127, 160, 0.35);
  padding: 12px 18px 14px;
  text-align: center;
  overflow: hidden;
  box-shadow: 0 6px 20px rgba(158, 75, 108, 0.12);
}

.banner-shimmer {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    110deg,
    transparent 20%,
    rgba(255, 255, 255, 0.7) 50%,
    transparent 80%
  );
  transform: translateX(-100%);
  animation: bannerSheen 4.5s ease-in-out infinite;
  pointer-events: none;
}

@keyframes bannerSheen {
  0% { transform: translateX(-100%); }
  40%, 100% { transform: translateX(120%); }
}

.banner-inner {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.banner-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-sans);
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #9e4b6c;
}

.sparkle-dot {
  color: #d47fa0;
  font-size: 0.7rem;
}

.guest-name-script {
  font-family: 'Parisienne', 'Alex Brush', cursive;
  font-size: clamp(2rem, 8vw, 2.55rem);
  font-weight: 400;
  line-height: 1.15;
  color: #3a2b32;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.85);
  padding: 2px 6px;
  word-break: break-word;
}

.passes-pill {
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(212, 127, 160, 0.45);
  font-family: var(--font-sans);
  font-size: 0.7rem;
  font-weight: 600;
  color: #7c3853;
  letter-spacing: 0.04em;
}

.banner-reveal-enter-active {
  transition: opacity 0.4s ease, transform 0.4s ease;
}
.banner-reveal-enter-from {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
