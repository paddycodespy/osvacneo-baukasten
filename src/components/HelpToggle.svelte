<script lang="ts">
  import { t } from '../lib/i18n';
  /** „?“-Knopf, der eine Erklärung aus app.helpTexts ein- und ausblendet (Text mit HelpText an passender Stelle). */
  import { app } from '../lib/app.svelte';
  let { id }: { id: string } = $props();
</script>

<button type="button" class="help-btn" class:on={app.helpOpen[id]} aria-expanded={!!app.helpOpen[id]} aria-label={t('Erklärung', 'Explanation')} onclick={() => (app.helpOpen[id] = !app.helpOpen[id])}>?</button>
