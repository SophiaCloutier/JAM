<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { copy } from './copy';
import Pigeon from './Pigeon.vue';
import { mosaicPalette } from './palette';

/**
 * The home screen's "Request a JAM" tile: a mosaic frame with a pigeon strolling past a postcard.
 * Clicking it sends the pigeon off with the postcard, then opens the request page.
 *
 * Everything is laid out on a 586 x 240 design. A wider tile gets more mosaic columns and stretches
 * horizontal positions to fit; a narrower one scales the whole design (and the flight) down together.
 */
defineProps<{ status?: string }>();
const router = useRouter();

const DESIGN_W = 586,
  DESIGN_H = 240;
/** Mosaic tiles, in a fixed order so the pattern is the same on every render. */
const COLORS = mosaicPalette.map(swatch => swatch.color);
const SEEDS: [number, number][] = [
  [48, 192], [66, 196], [112, 193], [196, 195], [238, 191], [249, 196], [262, 193], [318, 195], [356, 192], [371, 197], [428, 194],
];
// Click flight, in design coordinates. The postcard's offset from the pigeon keeps its corner at the beak.
const GRAB = { x: 270, y: 62, cardDx: 121, cardY: 74, cardRotate: -10 };
const AWAY = { x: 760, y: -240, cardDx: 94, cardY: -189, cardRotate: 16 };
const TRAIL = [340, 120, 460, -20, 600, -90, 760, -180];
const IDLE = { pigeonX: 20, pigeonY: 104, cardX: 380, cardY: 62, cardRotate: 6 };

const tile = ref<HTMLButtonElement>(),
  walker = ref<HTMLElement>(),
  flyer = ref<HTMLElement>(),
  card = ref<HTMLElement>();
/** Width available for the tile, in screen px. */
const available = ref(DESIGN_W);
/** Uniform scale: below 1 only when the tile is narrower than the design. */
const scale = computed(() => Math.min(1, available.value / DESIGN_W));
/** Stage width in design px, and how much horizontal positions stretch to fill it. */
const width = computed(() => Math.max(DESIGN_W, available.value));
const kx = computed(() => width.value / DESIGN_W);
const X = (x: number) => x * kx.value;

const tiles = computed(() => {
  const columns = Math.floor((width.value - 6) / 20);
  // Distribute spare width across columns so both outer gutters stay exactly 3px.
  const cellWidth = (width.value - 3) / columns;
  const left = 3;
  const out: { x: number; width: number; y: number; color: string }[] = [];
  let seed = 11;
  for (let r = 0; r < 12; r++)
    for (let c = 0; c < columns; c++) {
      seed = (seed * 16807) % 2147483647; // advance for every cell, even skipped ones
      if (r > 1 && r < 10 && c > 1 && c < columns - 2) continue;
      out.push({ x: left + c * cellWidth, width: cellWidth - 3, y: 1.5 + r * 20, color: COLORS[seed % COLORS.length] });
    }
  return out;
});
const trailPath = computed(() => {
  const [a, b, c, d, e, f, g, h] = TRAIL;
  return `M${X(a)} ${b} C${X(c)} ${d} ${X(e)} ${f} ${X(g)} ${h}`;
});

const flying = ref(false),
  trail = ref(false),
  /** Where the overlay sits on screen while the pigeon flies. */
  origin = ref({ left: 0, top: 0 });
let busy = false;
const timers: ReturnType<typeof setTimeout>[] = [];
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const place = (x: number, y: number, extra = '') => `translate(${x}px, ${y}px)${extra ? ` ${extra}` : ''}`;
function follow() {
  const rect = tile.value!.getBoundingClientRect();
  origin.value = { left: rect.left, top: rect.top };
}

async function go() {
  if (busy) return;
  busy = true;
  if (reduceMotion()) return void router.push('/request');
  // Start the flight from wherever the strolling pigeon is right now.
  const now = new DOMMatrixReadOnly(getComputedStyle(walker.value!).transform.replace('none', '') || undefined);
  const startX = X(IDLE.pigeonX) + now.m41,
    facing = now.a < 0 ? -1 : 1;
  follow();
  window.addEventListener('scroll', follow, { passive: true });
  flying.value = true;
  await nextTick();
  const fill = 'forwards' as const;
  flyer.value!.animate(
    [
      { transform: place(startX, IDLE.pigeonY, `scaleX(${facing})`) },
      { transform: place(X(GRAB.x), GRAB.y, 'scaleX(1)') },
    ],
    { duration: 600, easing: 'ease-in-out', fill },
  );
  card.value!.animate(
    [
      { transform: place(X(IDLE.cardX), IDLE.cardY, `rotate(${IDLE.cardRotate}deg)`) },
      { transform: place(X(GRAB.x) + GRAB.cardDx, GRAB.cardY, `rotate(${GRAB.cardRotate}deg)`) },
    ],
    { duration: 600, easing: 'ease-in-out', fill },
  );
  timers.push(
    setTimeout(() => {
      trail.value = true;
      const away = { duration: 1000, easing: 'ease-in', fill };
      flyer.value?.animate(
        [{ transform: place(X(GRAB.x), GRAB.y, 'scaleX(1)') }, { transform: place(X(AWAY.x), AWAY.y, 'scaleX(1)') }],
        away,
      );
      card.value?.animate(
        [
          { transform: place(X(GRAB.x) + GRAB.cardDx, GRAB.cardY, `rotate(${GRAB.cardRotate}deg)`) },
          { transform: place(X(AWAY.x) + AWAY.cardDx, AWAY.cardY, `rotate(${AWAY.cardRotate}deg)`) },
        ],
        away,
      );
    }, 700),
    setTimeout(() => void router.push('/request'), 1900),
  );
}

let observer: ResizeObserver;
onMounted(() => {
  available.value = tile.value!.clientWidth;
  observer = new ResizeObserver(([entry]) => (available.value = entry.contentRect.width));
  observer.observe(tile.value!);
});
onUnmounted(() => {
  timers.forEach(clearTimeout);
  observer?.disconnect();
  window.removeEventListener('scroll', follow);
});
</script>
<template>
  <button ref="tile" class="mosaic-tile" type="button" :style="{ height: `${DESIGN_H * scale}px`, '--tile-scale': scale }" @click="go">
    <span class="mosaic-stage" :style="{ width: `${width}px`, transform: `scale(${scale})`, '--kx': kx }">
      <svg class="mosaic" :width="width" :height="DESIGN_H" aria-hidden="true">
        <rect v-for="(t, i) in tiles" :key="i" :x="t.x" :y="t.y" :width="t.width" height="17" rx="3" :fill="t.color" />
        <ellipse
          v-for="([x, y], i) in SEEDS"
          :key="`seed-${i}`"
          :cx="X(x)"
          :cy="y"
          rx="4"
          ry="2.5"
          fill="#FDF0CC"
          stroke="#33361F"
          stroke-width="1"
        />
      </svg>
      <span class="mosaic-title" :style="{ left: `${X(56)}px` }"
        >{{ copy.home.request.label }}<span v-if="status" class="tile-status">{{ status }}</span></span
      >
      <span class="mosaic-hint" :style="{ left: `${X(56)}px` }">{{ copy.home.request.hint }}</span>
      <span
        v-if="!flying"
        class="postcard"
        aria-hidden="true"
        :style="{ transform: place(X(IDLE.cardX), IDLE.cardY, `rotate(${IDLE.cardRotate}deg)`) }"
      >
        <span class="postcard-stamp"></span>
        <span class="postcard-text">{{ copy.home.request.postcard[0] }}<br />{{ copy.home.request.postcard[1] }}</span>
      </span>
      <span v-if="!flying" ref="walker" class="pigeon-walker" :style="{ left: `${X(IDLE.pigeonX)}px`, top: `${IDLE.pigeonY}px` }">
        <Pigeon />
      </span>
    </span>
  </button>
  <!-- While flying, the pigeon and postcard move to an overlay above the page so the tile can't clip them. -->
  <Teleport to="body">
    <div v-if="flying" class="flight-overlay" aria-hidden="true">
      <div
        class="flight-stage"
        :style="{ left: `${origin.left}px`, top: `${origin.top}px`, width: `${width}px`, transform: `scale(${scale})` }"
      >
        <svg v-if="trail" class="flight-trail" :width="width" :height="DESIGN_H">
          <path :d="trailPath" />
        </svg>
        <span ref="card" class="postcard" :style="{ transform: place(X(IDLE.cardX), IDLE.cardY, `rotate(${IDLE.cardRotate}deg)`) }">
          <span class="postcard-stamp"></span>
          <span class="postcard-text">{{ copy.home.request.postcard[0] }}<br />{{ copy.home.request.postcard[1] }}</span>
        </span>
        <span ref="flyer" class="pigeon-flyer"><Pigeon flying /></span>
      </div>
    </div>
  </Teleport>
</template>
