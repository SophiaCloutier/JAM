<script setup lang="ts">
/** The Request tile's pigeon. `.ground` parts show while walking, `.air` parts while flying. */
defineProps<{ flying?: boolean }>();
</script>
<template>
  <svg
    class="pigeon"
    :class="{ flying }"
    width="120"
    height="100"
    viewBox="0 0 120 100"
    aria-hidden="true"
    style="overflow: visible"
  >
    <g stroke="#C4574E" stroke-width="3.5" stroke-linecap="round" fill="none">
      <g class="ground leg-a"><path d="M50 74 L48 93 L58 94 M48 93 L42 95" /></g>
      <g class="ground leg-b"><path d="M64 74 L66 93 L76 94 M66 93 L60 95" /></g>
      <path class="air" d="M50 76 L36 86 M62 76 L50 89" />
    </g>
    <g stroke="#1F3A57" stroke-width="2" stroke-linejoin="round">
      <path d="M36 50 L3 66 L8 76 L42 70 Z" fill="#4B5266" />
      <path d="M28 55 C34 36 62 32 79 44 C93 54 88 74 70 79 C50 85 31 74 28 55 Z" fill="#9AA3B8" />
      <g class="head">
        <path d="M64 46 C72 36 72 22 84 17 L98 28 C92 38 94 52 82 62 Z" fill="#66738A" />
        <path d="M70 42 C77 44 86 42 93 37 L90 47 C83 52 74 51 68 48 Z" fill="#4F8271" stroke="none" />
        <path d="M68 49 C75 53 84 52 90 48 L85 57 C79 60 72 58 66 53 Z" fill="#7A5C8C" stroke="none" />
        <circle cx="87" cy="23" r="13" fill="#7C879E" />
        <path d="M98 21 L113 29 L98 31 Z" fill="#35303A" />
        <ellipse cx="100" cy="22" rx="4" ry="2.5" fill="#FDF7E8" stroke="none" />
        <circle cx="90" cy="21" r="4.5" fill="#F0962E" stroke="none" />
        <circle cx="91" cy="21" r="2" fill="#17131A" stroke="none" />
      </g>
      <g class="ground">
        <path d="M37 52 C52 42 75 48 78 62 C62 74 42 70 18 68 Z" fill="#727C94" />
        <path d="M40 62 L52 70 M51 59 L63 69" fill="none" />
      </g>
      <g class="air wing">
        <path
          d="M70 55 C60 32 40 8 10 0 C18 16 16 18 26 26 C22 30 28 36 36 38 C34 46 46 58 56 62 Z"
          fill="#727C94"
        />
      </g>
    </g>
  </svg>
</template>
