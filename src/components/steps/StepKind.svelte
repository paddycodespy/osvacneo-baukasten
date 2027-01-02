<script lang="ts">
  import { t } from '../../lib/i18n';
  /** Schritt 1: Adaptertyp wählen */
  import { app } from '../../lib/app.svelte';
  import { VISIBLE_KINDS as KINDS, KIND_GROUPS } from '../../lib/osvac/catalog';
  import KindIcon from '../KindIcon.svelte';
  import ResetLink from '../ResetLink.svelte';
  import { reveal } from '../../lib/reveal';

  /** Rückfrage vor „Neu anfangen“ */
  let asking = $state(false);

  /** Zerlegt "MxxFyy" in hervorgehobene Kennbuchstaben (M, F, H) und Platzhalter */
  const codeParts = (code: string) => code.split(/([MFH](?=[xy]{2}|$|-))/).filter(Boolean).map((p) => ({ t: p, key: /^[MFH]$/.test(p) }));
</script>

<h2>{t('Verbindung', 'Connection')}</h2>
<div class="kinds" role="radiogroup" aria-label={t('Adaptertyp', 'Adapter type')}>
  {#each KINDS as k, i}
    {#if i === 0 || KINDS[i - 1].group !== k.group}
      <div class="kind-group" role="presentation">{KIND_GROUPS.find((g) => g.id === k.group)?.title}</div>
    {/if}
    <button class="kind" class:sel={k.id === app.kindId} role="radio" aria-checked={k.id === app.kindId} disabled={!k.available} onclick={() => (app.kindId = k.id)}>
      <KindIcon top={k.ends.top} bottom={k.ends.bottom} />
      <span class="kind-text">
        <strong>{k.title}</strong>
        <small>{k.available ? k.description : t('Folgt in der nächsten Version.', 'Coming in the next version.')}</small>
      </span>
      {#if !k.freeform && !k.gate && !k.helper && !k.cap && !k.drill && !k.trunk && !k.sweep && !k.bleed && !k.magnet && !k.holder}
        <span class="kind-code" aria-label={k.code}>
          {#each codeParts(k.code) as part}
            {#if part.key}<b class="ck">{part.t}</b>{:else}<span class="cx">{part.t}</span>{/if}
          {/each}
        </span>
      {/if}
    </button>
  {/each}
</div>
{#if asking}
  <div class="confirm" role="alertdialog" aria-label={t('Neu anfangen', 'Start over')} use:reveal>
    <p>{t('Alle Eingaben gehen verloren: Typ, Größen, Passung und Freiform-Aufbau. Das Druckbett und fertige Dateien bleiben.', 'All inputs will be lost: type, sizes, fit and freeform layout. The print bed and finished files are kept.')}</p>
    <div class="confirm-btns">
      <button type="button" class="ghost sm" onclick={() => (asking = false)}>{t('Behalten', 'Keep')}</button>
      <button type="button" class="next sm" onclick={() => { app.resetAll(); asking = false; }}>{t('Neu anfangen', 'Start over')}</button>
    </div>
  </div>
{:else}
  <ResetLink show={app.changed} label={t('Neu anfangen: alle Eingaben auf den Anfang', 'Start over: reset all inputs')} onclick={() => (asking = true)} />
{/if}

<style>
  .kind-group { margin: 14px 0 0; font-size: 14px; font-weight: 600; color: var(--slate-2); }
  .kind-group:first-child { margin-top: 0; }
</style>
