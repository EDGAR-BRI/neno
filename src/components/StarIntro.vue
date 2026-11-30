<template>
  <div
    v-if="isVisible"
    class="star-intro-overlay"
    :class="{ 'fade-out': isFading, 'solid-backdrop': !isCanvasReady }"
    @click="dismissIntro"
    @touchstart.passive="dismissIntro"
  >
    <canvas ref="canvasRef" class="intro-canvas" aria-hidden="true"></canvas>

    <div class="center-sparkle" :class="{ 'sparkle-fade': hasZoomStarted }">
      <span class="sparkle-icon" aria-hidden="true">
        <i class="fa-solid fa-star"></i>
      </span>
      <p v-if="guestName" class="intro-guest-name">{{ guestName }}</p>
    </div>

    <div class="tap-hint" :class="{ 'hint-fade': hasZoomStarted }">
      Toca para abrir
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { getGuestFromUrl } from '../utils/guestUrl';

const isVisible = ref(true);
const isCanvasReady = ref(false);
const hasZoomStarted = ref(false);
const isFading = ref(false);
const guestName = ref('');
const canvasRef = ref<HTMLCanvasElement | null>(null);

let rafId = 0;
let startTimer = 0;
let finishTimer = 0;
let loadCleanup: (() => void) | null = null;

// Precomputed 5-point star unit coordinates (counter-clockwise for evenodd cutout)
const STAR_UNIT_POINTS: ReadonlyArray<[number, number]> = Array.from({ length: 10 }, (_, i) => {
  const angle = -Math.PI / 2 - (i * Math.PI) / 5; // counter-clockwise from top point
  const radius = i % 2 === 0 ? 1 : 0.42;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
});

const easeInExpo = (t: number): number => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // Smooth start that accelerates seamlessly as the star opens past the card
  return t < 0.35
    ? 0.18 * Math.pow(t / 0.35, 2)
    : 0.18 + 0.82 * Math.pow((t - 0.35) / 0.65, 2.4);
};

const drawFrame = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  starRadius: number,
  rotation = 0
) => {
  ctx.clearRect(0, 0, w, h);

  const cosR = Math.cos(rotation);
  const sinR = Math.sin(rotation);
  const cx = w * 0.5;
  const cy = h * 0.5;

  const traceStar = () => {
    for (let i = 0; i < 10; i++) {
      const [ux, uy] = STAR_UNIT_POINTS[i];
      const rx = ux * cosR - uy * sinR;
      const ry = ux * sinR + uy * cosR;
      const px = cx + rx * starRadius;
      const py = cy + ry * starRadius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  ctx.beginPath();
  // Outer curtain clockwise
  ctx.rect(0, 0, w, h);

  // Inner star counter-clockwise (creates crisp cutout via evenodd without expensive SVG masks)
  if (starRadius > 0.5) {
    traceStar();
  }

  ctx.fillStyle = '#130c12';
  ctx.fill('evenodd');

  if (starRadius > 1.5) {
    ctx.beginPath();
    traceStar();
    ctx.strokeStyle = '#f2a7c3';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
};

const cleanupTimers = () => {
  if (rafId) cancelAnimationFrame(rafId);
  if (startTimer) clearTimeout(startTimer);
  if (finishTimer) clearTimeout(finishTimer);
  if (loadCleanup) loadCleanup();
  rafId = 0;
  startTimer = 0;
  finishTimer = 0;
  loadCleanup = null;
};

const finishIntro = () => {
  cleanupTimers();
  isVisible.value = false;
  window.dispatchEvent(new CustomEvent('star-intro-finished'));
};

const dismissIntro = () => {
  if (!isVisible.value || isFading.value) return;
  isFading.value = true;
  cleanupTimers();
  finishTimer = window.setTimeout(finishIntro, 240);
};

const startIntroTimeline = async () => {
  cleanupTimers();
  await nextTick();

  const canvas = canvasRef.value;
  if (!canvas) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    finishIntro();
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Reduced motion preference: quick crossfade without zoom
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    drawFrame(ctx, w, h, 0);
    isCanvasReady.value = true;
    startTimer = window.setTimeout(() => {
      isFading.value = true;
      finishTimer = window.setTimeout(finishIntro, 260);
    }, 250);
    return;
  }

  // Initial solid curtain with spinning center star loader
  drawFrame(ctx, w, h, 0, 0);
  isCanvasReady.value = true;
  const maxRadius = (Math.hypot(w * 0.5, h * 0.5) / 0.42) * 1.12;
  const duration = 1150;

  const beginStarExpansion = () => {
    hasZoomStarted.value = true;
    const animStart = performance.now();

    const tick = (now: number) => {
      const elapsed = now - animStart;
      const progress = Math.min(elapsed / duration, 1);
      const radius = maxRadius * easeInExpo(progress);
      const rotation = progress * Math.PI * 0.65;

      drawFrame(ctx, w, h, radius, rotation);

      if (progress >= 0.88 && !isFading.value) {
        isFading.value = true;
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finishTimer = window.setTimeout(finishIntro, 180);
      }
    };

    rafId = requestAnimationFrame(tick);
  };

  const scheduleAfterDelay = () => {
    startTimer = window.setTimeout(beginStarExpansion, 260);
  };

  if (document.readyState === 'complete') {
    scheduleAfterDelay();
  } else {
    let triggered = false;
    const triggerOnce = () => {
      if (triggered) return;
      triggered = true;
      if (loadCleanup) {
        loadCleanup();
        loadCleanup = null;
      }
      scheduleAfterDelay();
    };

    const maxWaitTimer = window.setTimeout(triggerOnce, 900);
    window.addEventListener('load', triggerOnce, { once: true });
    loadCleanup = () => {
      clearTimeout(maxWaitTimer);
      window.removeEventListener('load', triggerOnce);
    };
  }
};

const handleReplay = () => {
  isVisible.value = true;
  isCanvasReady.value = false;
  isFading.value = false;
  hasZoomStarted.value = false;
  startIntroTimeline();
};

onMounted(() => {
  guestName.value = getGuestFromUrl().name;
  window.addEventListener('replay-star-intro', handleReplay);
  startIntroTimeline();
});

onUnmounted(() => {
  cleanupTimers();
  window.removeEventListener('replay-star-intro', handleReplay);
});
</script>

<style scoped>
.star-intro-overlay {
  position: fixed;
  inset: 0;
  z-index: 99999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  transition: opacity 0.24s ease-out;
  will-change: opacity;
}

.star-intro-overlay.solid-backdrop {
  background-color: #130c12;
}

.star-intro-overlay.fade-out {
  opacity: 0;
  pointer-events: none;
}

.intro-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}

.center-sparkle {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  font-size: 2.15rem;
  color: #f5b8cd;
  transition: opacity 0.22s ease, transform 0.22s ease;
  pointer-events: none;
}

.sparkle-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  animation: starLoaderSpin 1.15s linear infinite;
  will-change: transform;
}

@keyframes starLoaderSpin {
  0% {
    transform: rotate(0deg) scale(0.92);
  }
  50% {
    transform: rotate(180deg) scale(1.08);
  }
  100% {
    transform: rotate(360deg) scale(0.92);
  }
}

@media (prefers-reduced-motion: reduce) {
  .sparkle-icon {
    animation: none;
  }
}

.intro-guest-name {
  font-family: 'Parisienne', 'Alex Brush', cursive;
  font-size: 1.7rem;
  color: #fff0f6;
  text-shadow: 0 2px 10px rgba(212, 127, 160, 0.7);
}

.center-sparkle.sparkle-fade {
  opacity: 0;
  transform: scale(1.3);
}

.tap-hint {
  position: absolute;
  bottom: 24px;
  font-family: 'Montserrat', sans-serif;
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(255, 240, 246, 0.6);
  background: rgba(19, 12, 18, 0.65);
  border: 1px solid rgba(242, 167, 195, 0.25);
  padding: 5px 12px;
  border-radius: 99px;
  pointer-events: none;
  transition: opacity 0.25s ease;
}

.tap-hint.hint-fade {
  opacity: 0;
}
</style>
