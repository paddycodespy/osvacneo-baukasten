<script lang="ts">
  import { t } from '../lib/i18n';
  /** Kehrdüse eingebaut, von vorne: HT50-Rohr, Schieber (zu) mit Trittflächen, Trichter, Öffnung am Boden mit Breite B, wahlweise Gitter */
  let { grid = false }: { grid?: boolean } = $props();
</script>

<svg class="sfig" viewBox="0 0 300 190" role="img" aria-label={t(`Skizze Kehrdüse von vorne: Breite B der Öffnung${grid ? ', davor das Gitter' : ''}, rechte Trittfläche öffnet, linke schließt`, `Floor sweep sketch from the front: width B of the opening${grid ? ', grille in front' : ''}, right tread opens, left tread closes`)}>
  <path d="M128 2 V44 M172 2 V44" class="pipe" />
  <!-- Rückwand, Trichter, Wangen -->
  <path d="M86 70 H214 V84 L252 120 V160 H48 V120 L86 84 Z" class="part" />
  <path d="M125 78 H175 L249 136 H51 Z" class="part" />
  <rect x="52" y="136" width="196" height="24" class="mouth" />
  <!-- Muffe, Platte mit Trittflächen (zu) -->
  <path d="M122 36 H178 V58 H184 V78 H116 V58 H122 Z" class="part" />
  <path d="M96 30 H104 V66 H238 V30 H246 V72 H96 Z" class="plate" />
  {#if grid}
    <rect x="53" y="130" width="194" height="7" class="comb" />
    {#each [53, 81, 109, 137, 165, 193, 221, 243] as x}<rect {x} y="137" width="4" height="23" class="comb" />{/each}
  {/if}
  <line x1="10" y1="161" x2="290" y2="161" class="floor" />
  <!-- Trittrichtung -->
  <path d="M276 50 H254 M260 45 L254 50 L260 55" class="dim" />
  <path d="M66 50 H88 M82 45 L88 50 L82 55" class="dim" />
  <text x="252" y="22" class="mute">{t('auf', 'open')}</text>
  <text x="62" y="22" class="mute">{t('zu', 'close')}</text>
  <text x="137" y="20" class="mute">HT50</text>
  <line x1="52" y1="174" x2="248" y2="174" class="dim" />
  <path d="M52 169 V179 M248 169 V179" class="dim" />
  <text x="146" y="188" class="key">B</text>
</svg>

<style>
  .sfig { width: 100%; max-width: 340px; height: auto; display: block; background: var(--mist); border-radius: 8px; margin: 10px 0 14px; }
  .part { fill: var(--red-l); stroke: var(--red); stroke-width: 1.4; }
  .mouth { fill: var(--graphite); opacity: 0.75; }
  .plate { fill: var(--red); }
  .comb { fill: var(--sky); stroke: var(--card); stroke-width: 0.6; }
  .pipe { fill: none; stroke: var(--graphite); stroke-width: 1.2; stroke-dasharray: 4 3; }
  .floor { stroke: var(--slate-2); stroke-width: 2; }
  .dim { fill: none; stroke: var(--sky-d); stroke-width: 1.4; }
  .key { font-family: var(--body); font-size: 12px; font-weight: 700; fill: var(--sky-d); }
  .mute { font-family: var(--body); font-size: 12px; font-weight: 500; fill: var(--slate); }
</style>
