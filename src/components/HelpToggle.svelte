<script lang="ts">
  import { t } from '../lib/i18n';
  /**
   * „?“-Knopf, der eine Erklärung aus app.helpTexts ein- und ausblendet (Text mit HelpText an passender Stelle).
   * Mit `text`: Beschriftung davor; das letzte Wort und das „?“ brechen nie auseinander (in jeder Sprache).
   */
  import { app } from '../lib/app.svelte';
  import { splitLast } from '../lib/lastword';
  let { id, text }: { id: string; text?: string } = $props();
  const parts = $derived(text ? splitLast(text) : null);
</script>

{#snippet btn()}<button type="button" class="help-btn" class:on={app.helpOpen[id]} aria-expanded={!!app.helpOpen[id]} aria-label={t('Erklärung', 'Explanation')} onclick={() => (app.helpOpen[id] = !app.helpOpen[id])}>?</button>{/snippet}
{#if parts}{parts[0]}<span class="nw">{parts[1]}&nbsp;{@render btn()}</span>{:else}{@render btn()}{/if}
