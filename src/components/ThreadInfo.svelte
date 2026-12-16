<script lang="ts">
  import { t, getLang } from '../lib/i18n';
  /** Durchmesser des Schlauchgewindes unter dem Schlauchfeld (Schlauchadapter, Nebenluft-Regler) */
  import { threadDiameters, pitchLayout, PITCH_LIMITS, THREAD } from '../lib/osvac/thread';
  import NumberField from './NumberField.svelte';
  import Field from './Field.svelte';
  import { app } from '../lib/app.svelte';
  /** hand: Auswahl Links-/Rechtsgewinde und Steigung zeigen (bei der Magnetplatte steht sie im eigenen Formular) */
  let { hose, hand = true }: { hose: number; hand?: boolean } = $props();
  const td = $derived(threadDiameters(hose, hand ? app.hosePitch : THREAD.pitch));
  const pl = $derived(hand && app.hosePitch !== THREAD.pitch ? pitchLayout(app.hosePitch) : null);
  const mm1 = (v: number) => v.toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
</script>

{#if hand}
<div class="seg wide thread-hand" role="radiogroup" aria-label={t('Drehrichtung des Schlauchgewindes', 'Hand of the hose thread')}>
  <button type="button" role="radio" aria-checked={app.hoseHand === 'left'} class:sel={app.hoseHand === 'left'} onclick={() => (app.hoseHand = 'left')}>{t('Linksgewinde', 'Left-hand thread')}</button>
  <button type="button" role="radio" aria-checked={app.hoseHand === 'right'} class:sel={app.hoseHand === 'right'} onclick={() => (app.hoseHand = 'right')}>{t('Rechtsgewinde', 'Right-hand thread')}</button>
</div>
<p class="hint">{app.hoseHand === 'left' ? t('Standard, wie im Original.', 'Default, as in the original.') : t('Für Schläuche, deren Spirale rechtsherum gewickelt ist.', 'For hoses whose spiral is wound clockwise.')} {t('Den Schlauch senkrecht halten und von außen auf die Spirale schauen: Steigt sie nach links an, ist es ein Linksgewinde, nach rechts ein Rechtsgewinde.', 'Hold the hose upright and look at the spiral from outside: if it rises to the left, it is a left-hand thread; to the right, a right-hand thread.')}</p>
<div class="thread-pitch">
  <Field label={t('Steigung', 'Pitch')} help={app.helpTexts.hosePitch}>
    <NumberField bind:value={app.hosePitch} min={PITCH_LIMITS[0]} max={PITCH_LIMITS[1]} step={0.1} label={t('Steigung des Schlauchgewindes', 'Pitch of the hose thread')} />
  </Field>
</div>
<p class="hint">{pl
  ? t(`Eigene Steigung: ${mm1(pl.turns)} Umdrehungen, Schlauchteil ${mm1(pl.ext)} mm länger als im Original.`, `Own pitch: ${mm1(pl.turns)} turns, hose part ${mm1(pl.ext)} mm longer than in the original.`)
  : t('Standard, wie im Original. Für Schläuche mit weiter auseinander liegender Spirale den gemessenen Abstand eintragen.', 'Default, as in the original. For hoses with a wider-spaced spiral, enter the measured distance.')}</p>
{/if}
<div class="thread-info">
  <table>
    <thead><tr><th>{t('Gewinde', 'Thread')}</th><th>{t('am Eingang', 'at the entry')}</th><th>{t('hinten', 'at the back')}</th></tr></thead>
    <tbody>
      <tr><td>{t('Gewindegrund Ø', 'Thread root Ø')}</td><td><strong>{mm1(td.rootEntry)} mm</strong></td><td>{mm1(td.rootBack)} mm</td></tr>
      <tr><td>{t('Rippen innen Ø', 'Ribs inner Ø')}</td><td>{mm1(td.tipEntry)} mm</td><td>{mm1(td.tipBack)} mm</td></tr>
    </tbody>
  </table>
  <p>{t('Der Schlauch passt, wenn sein Außendurchmesser höchstens so groß ist wie der Gewindegrund am Eingang.', 'The hose fits if its outer diameter is no larger than the thread root at the entry.')}</p>
</div>
