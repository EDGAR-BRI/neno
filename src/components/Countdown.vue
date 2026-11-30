<template>
  <div class="countdown-card">
    <div class="countdown-header">
      <i class="fa-solid fa-star sparkle-icon" aria-hidden="true"></i>
      <span class="countdown-title">FALTAN PARA LOS 17 DE NAYED</span>
      <i class="fa-solid fa-star sparkle-icon" aria-hidden="true"></i>
    </div>

    <div v-if="isPartyDay" class="party-day-banner">
      <i class="fa-solid fa-cake-candles" aria-hidden="true"></i>
      ¡Hoy celebramos los 17 de Nayed!
      <i class="fa-solid fa-champagne-glasses" aria-hidden="true"></i>
    </div>

    <div v-else class="countdown-grid">
      <div class="time-block">
        <div class="time-val">{{ formatNumber(timeLeft.days) }}</div>
        <div class="time-label">Días</div>
      </div>
      <div class="time-separator">:</div>
      <div class="time-block">
        <div class="time-val">{{ formatNumber(timeLeft.hours) }}</div>
        <div class="time-label">Horas</div>
      </div>
      <div class="time-separator">:</div>
      <div class="time-block">
        <div class="time-val">{{ formatNumber(timeLeft.minutes) }}</div>
        <div class="time-label">Min</div>
      </div>
      <div class="time-separator">:</div>
      <div class="time-block">
        <div class="time-val">{{ formatNumber(timeLeft.seconds) }}</div>
        <div class="time-label">Seg</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const timeLeft = ref<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
const isPartyDay = ref(false);
let timerInterval: number | undefined;

// Target date: Saturday December 5, 2026 at 17:00 (5:00 PM)
const TARGET_DATE = new Date(2026, 11, 5, 17, 0, 0); // Month 11 = December

const updateCountdown = () => {
  const now = new Date();
  const difference = TARGET_DATE.getTime() - now.getTime();

  if (difference <= 0) {
    isPartyDay.value = true;
    timeLeft.value = { days: 0, hours: 0, minutes: 0, seconds: 0 };
    return;
  }

  isPartyDay.value = false;
  const days = Math.floor(difference / (1000 * 60 * 60 * 24));
  const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((difference / 1000 / 60) % 60);
  const seconds = Math.floor((difference / 1000) % 60);

  timeLeft.value = { days, hours, minutes, seconds };
};

const formatNumber = (num: number): string => {
  return num < 10 ? `0${num}` : `${num}`;
};

onMounted(() => {
  updateCountdown();
  timerInterval = window.setInterval(updateCountdown, 1000);
});

onUnmounted(() => {
  if (timerInterval) clearInterval(timerInterval);
});
</script>

<style scoped>
.countdown-card {
  width: 100%;
  padding: 16px 18px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.96) 0%, rgba(253, 242, 246, 0.94) 100%);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-radius: 20px;
  border: 1px solid rgba(212, 127, 160, 0.45);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.2), inset 0 1px 2px rgba(255, 255, 255, 0.95);
  text-align: center;
}

.countdown-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 12px;
}

.sparkle-icon {
  font-size: 0.78rem;
  color: #c87b99;
}

.countdown-title {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #8c4764;
  text-transform: uppercase;
}

.party-day-banner {
  font-family: 'Parisienne', 'Playfair Display', serif;
  font-size: 1.55rem;
  color: #9e4b6c;
  padding: 8px 4px;
}

.countdown-grid {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.time-block {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 9px 4px;
  background: linear-gradient(180deg, #ffffff 0%, #f9eef2 100%);
  border-radius: 12px;
  border: 1px solid rgba(212, 127, 160, 0.24);
  box-shadow: 0 2px 8px rgba(158, 75, 108, 0.08);
}

.time-val {
  font-family: 'Playfair Display', 'Bodoni Moda', serif;
  font-size: 1.6rem;
  font-weight: 700;
  color: #3f383c;
  line-height: 1.1;
  font-feature-settings: "tnum";
  font-variant-numeric: tabular-nums;
}

.time-label {
  font-family: 'Montserrat', sans-serif;
  font-size: 0.62rem;
  font-weight: 600;
  color: #9e4b6c;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-top: 3px;
}

.time-separator {
  font-family: 'Playfair Display', serif;
  font-size: 1.4rem;
  font-weight: 600;
  color: #c87b99;
  padding-bottom: 12px;
}
</style>
