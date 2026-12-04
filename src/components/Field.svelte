<script lang="ts">
  import { t } from '../lib/i18n';
  /**
   * Eingabefeld mit Beschriftung und optionaler Erklärung: Das „?“ neben der Beschriftung blendet einen kurzen Text
   * ein und aus. So bleibt die Oberfläche ruhig, die Erklärung ist trotzdem einen Klick entfernt.
   */
  import type { Snippet } from 'svelte';
  import { splitLast } from '../lib/lastword';

  let { label, help, children }: { label: string; help?: string; children: Snippet } = $props();
  let open = $state(false);
  const parts = $derived(splitLast(label));
</script>

<div class="field">
  <!-- letztes Wort und „?“ in einem nicht trennbaren Stück: das „?“ steht nie allein in der nächsten Zeile -->
  <span class="field-label">{#if help}{parts[0]}<span class="nw">{parts[1]}&nbsp;<button type="button" class="help-btn" class:on={open} aria-expanded={open} aria-label={t(`Erklärung zu ${label}`, `Explanation for ${label}`)} onclick={() => (open = !open)}>?</button></span>{:else}{label}{/if}</span>
  {#if help && open}<p class="help-text">{help}</p>{/if}
  {@render children()}
</div>
