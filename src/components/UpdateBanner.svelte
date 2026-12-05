<script lang="ts">
  /**
   * Leiste unter der Kopfzeile, wenn es eine neuere Version gibt (lib/update.svelte.ts).
   * Der Link öffnet die Release-Seite: im Browser in einem neuen Tab, im Programm im Standardbrowser (lib/desktop.ts).
   */
  import { update } from '../lib/update.svelte';
  import { t } from '../lib/i18n';
</script>

{#if update.available}
  <div class="update-bar" role="status" data-testid="update-bar">
    <svg class="update-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11" /><path d="m7 10 5 5 5-5" /><path d="M5 19.5h14" /></svg>
    <p class="update-text">
      <strong>{t(`Neue Version ${update.available.version} verfügbar.`, `New version ${update.available.version} available.`)}</strong>
      <span>{t(`Du hast ${__APP_VERSION__}.`, `You have ${__APP_VERSION__}.`)}</span>
    </p>
    <div class="update-actions">
      <a class="update-get" href={update.available.url} target="_blank" rel="noopener" onclick={() => update.later()}>{t('Update herunterladen', 'Download update')}</a>
      <button type="button" class="update-later" onclick={() => update.later()}>{t('Später', 'Later')}</button>
      <button type="button" class="update-skip" onclick={() => update.skip()}>{t('Diese Version überspringen', 'Skip this version')}</button>
    </div>
  </div>
{/if}

<style>
  .update-bar {
    flex: none;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 16px;
    padding: 8px 36px;
    background: var(--sky-l);
    border-bottom: 1px solid var(--line);
    color: var(--graphite);
    font-size: 14px;
  }
  .update-ico { flex: none; width: 20px; height: 20px; color: var(--sky-d); }
  .update-text { margin: 0; flex: 1 1 260px; }
  .update-text span { color: var(--grey); margin-left: 6px; }
  .update-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; }
  .update-get {
    display: inline-block;
    padding: 6px 14px;
    border-radius: 6px;
    background: var(--sky);
    color: var(--on-sky);
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
  }
  .update-get:hover { background: var(--sky-d); }
  .update-later,
  .update-skip {
    padding: 4px 2px;
    border: 0;
    background: none;
    color: var(--graphite);
    font: inherit;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
    white-space: nowrap;
  }
  .update-skip { color: var(--grey); }
  @media (max-width: 860px) {
    .update-bar { padding: 8px 18px; }
  }
</style>
