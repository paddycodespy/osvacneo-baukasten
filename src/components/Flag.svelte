<script lang="ts">
  /**
   * Flagge der Sprache (als Grafik: Flaggen-Emojis zeigt Windows nur als Buchstaben).
   * de: Deutschland, en: Vereinigtes Königreich.
   */
  import type { Lang } from '../lib/i18n';
  let { lang }: { lang: Lang } = $props();
</script>

{#if lang === 'de'}
  <svg class="flag" viewBox="0 0 5 3" aria-hidden="true">
    <rect width="5" height="1" y="0" fill="#000" />
    <rect width="5" height="1" y="1" fill="#dd0000" />
    <rect width="5" height="1" y="2" fill="#ffce00" />
  </svg>
{:else}
  <svg class="flag" viewBox="0 0 60 30" aria-hidden="true">
    <clipPath id="flag-uk-s"><path d="M0,0 v30 h60 v-30 z" /></clipPath>
    <clipPath id="flag-uk-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
    <g clip-path="url(#flag-uk-s)">
      <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#flag-uk-t)" stroke="#c8102e" stroke-width="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#c8102e" stroke-width="6" />
    </g>
  </svg>
{/if}

<style>
  .flag { display: block; width: 22px; height: 14px; border-radius: 2px; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35); }
</style>
