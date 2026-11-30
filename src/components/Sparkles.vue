<template>
  <div class="sparkles-container" aria-hidden="true">
    <div
      v-for="sparkle in sparkles"
      :key="sparkle.id"
      class="sparkle-item"
      :style="{
        top: sparkle.top,
        left: sparkle.left,
        animationDelay: sparkle.delay,
        animationDuration: sparkle.duration,
        transform: `scale(${sparkle.scale})`
      }"
    >
      <svg viewBox="0 0 24 24" class="sparkle-svg" :class="sparkle.color">
        <path
          d="M12,0 L14.5,9.5 L24,12 L14.5,14.5 L12,24 L9.5,14.5 L0,12 L9.5,9.5 Z"
        />
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

interface Sparkle {
  id: number;
  top: string;
  left: string;
  delay: string;
  duration: string;
  scale: number;
  color: 'rose' | 'silver' | 'white';
}

const sparkles = ref<Sparkle[]>([]);

onMounted(() => {
  // Coordinates aligned with pink glitter stars, 4-point sparkles, and disco balls in nayed-bg.png
  sparkles.value = [
    // Top-left glitter & 4-point sparkles
    { id: 1, top: '4%', left: '5%', delay: '0.1s', duration: '2.4s', scale: 0.75, color: 'white' },
    { id: 2, top: '7%', left: '16%', delay: '0.7s', duration: '2.9s', scale: 1.0, color: 'rose' },
    { id: 3, top: '13%', left: '9%', delay: '1.3s', duration: '2.5s', scale: 0.7, color: 'silver' },

    // Top-center small pink star
    { id: 4, top: '7%', left: '50%', delay: '0.4s', duration: '2.6s', scale: 0.8, color: 'rose' },

    // Top-right pink disco ball
    { id: 5, top: '6%', left: '80%', delay: '0.2s', duration: '2.2s', scale: 0.85, color: 'white' },
    { id: 6, top: '12%', left: '90%', delay: '1.1s', duration: '2.7s', scale: 0.9, color: 'rose' },

    // Right edge medium disco ball
    { id: 7, top: '30%', left: '91%', delay: '0.5s', duration: '2.3s', scale: 0.85, color: 'white' },
    { id: 8, top: '36%', left: '94%', delay: '1.6s', duration: '2.8s', scale: 0.65, color: 'rose' },

    // Middle left & right glitter stars
    { id: 9, top: '46%', left: '10%', delay: '0.3s', duration: '2.5s', scale: 0.9, color: 'rose' },
    { id: 10, top: '47%', left: '89%', delay: '1.0s', duration: '2.4s', scale: 0.85, color: 'silver' },

    // Bottom-left disco ball with bow
    { id: 11, top: '77%', left: '13%', delay: '0.6s', duration: '2.6s', scale: 0.95, color: 'white' },
    { id: 12, top: '88%', left: '22%', delay: '1.4s', duration: '2.2s', scale: 1.05, color: 'white' },

    // Bottom-right stars & glitter cluster
    { id: 13, top: '69%', left: '88%', delay: '0.8s', duration: '2.7s', scale: 0.8, color: 'rose' },
    { id: 14, top: '84%', left: '51%', delay: '0.2s', duration: '2.9s', scale: 0.8, color: 'rose' },
    { id: 15, top: '90%', left: '67%', delay: '1.2s', duration: '2.5s', scale: 0.9, color: 'silver' },
    { id: 16, top: '81%', left: '90%', delay: '0.9s', duration: '3.0s', scale: 0.95, color: 'white' }
  ];
});
</script>

<style scoped>
.sparkles-container {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 5;
}

.sparkle-item {
  position: absolute;
  animation: sparkleTwinkle ease-in-out infinite;
  will-change: transform, opacity;
}

.sparkle-svg {
  width: 20px;
  height: 20px;
  filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.85));
}

.sparkle-svg.rose path {
  fill: #f7b6cf;
}

.sparkle-svg.silver path {
  fill: #e8eef7;
}

.sparkle-svg.white path {
  fill: #ffffff;
}

@keyframes sparkleTwinkle {
  0%, 100% {
    opacity: 0.15;
    transform: scale(0.55) rotate(0deg);
  }
  50% {
    opacity: 1;
    transform: scale(1.2) rotate(45deg);
    filter: drop-shadow(0 0 10px rgba(255, 255, 255, 1));
  }
}
</style>
