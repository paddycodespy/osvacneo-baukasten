<script lang="ts">
  import { t, getLang } from '../lib/i18n';
  /** Durchmesser des Schlauchgewindes unter dem Schlauchfeld (Schlauchadapter, Nebenluft-Regler) */
  import { threadDiameters, pitchLayout, PITCH_LIMITS, THREAD } from '../lib/osvac/thread';
  import NumberField from './NumberField.svelte';
  import Field from './Field.svelte';
  import { app } from '../lib/app.svelte';
  /** hand: Auswahl Links-/Rechtsgewinde und Steigung zeigen (bei der Magnetplatte steht sie im eigenen Formular) */
  /** sideB: obere Seite des Schlauchverbinders (eigene Drehrichtung und Steigung) */
  let { hose, hand = true, sideB = false }: { hose: number; hand?: boolean; sideB?: boolean } = $props();
  const dir = $derived(sideB ? app.link.handB : app.hoseHand);
  const pitch = $derived(sideB ? app.link.pitchB : app.hosePitch);
  const setDir = (v: 'left' | 'right') => void (sideB ? (app.link.handB = v) : (app.hoseHand = v));
  const setPitch = (v: number) => void (sideB ? (app.link.pitchB = v) : (app.hosePitch = v));
  /** Zusatz für die Beschriftungen, wenn es zwei Gewinde gibt */
  const of = $derived(app.kind.link ? (sideB ? t(' (oben)', ' (top)') : t(' (unten)', ' (bottom)')) : '');
  const td = $derived(threadDiameters(hose, hand ? pitch : THREAD.pitch));
  const pl = $derived(hand && pitch !== THREAD.pitch ? pitchLayout(pitch) : null);
  const mm1 = (v: number) => v.toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
</script>

{#if hand}
<div class="seg wide thread-hand" role="radiogroup" aria-label={t('Drehrichtung des Schlauchgewindes', 'Hand of the hose thread') + of}>
  <button type="button" role="radio" aria-checked={dir === 'left'} class:sel={dir === 'left'} onclick={() => setDir('left')}>{t('Linksgewinde', 'Left-hand thread')}</button>
  <button type="button" role="radio" aria-checked={dir === 'right'} class:sel={dir === 'right'} onclick={() => setDir('right')}>{t('Rechtsgewinde', 'Right-hand thread')}</button>
</div>
<p class="hint">{dir === 'left' ? t('Standard, wie im Original.', 'Default, as in the original.') : t('Für Schläuche, deren Spirale rechtsherum gewickelt ist.', 'For hoses whose spiral is wound clockwise.')} {t('Den Schlauch senkrecht halten und von außen auf die Spirale schauen: Steigt sie nach links an, ist es ein Linksgewinde, nach rechts ein Rechtsgewinde.', 'Hold the hose upright and look at the spiral from outside: if it rises to the left, it is a left-hand thread; to the right, a right-hand thread.')}</p>
<div class="thread-pitch">
  <Field label={t('Steigung', 'Pitch')} help={app.helpTexts.hosePitch}>
    <NumberField value={pitch} oncommit={setPitch} min={PITCH_LIMITS[0]} max={PITCH_LIMITS[1]} step={0.1} label={t('Steigung des Schlauchgewindes', 'Pitch of the hose thread') + of} />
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
{#if hand && !sideB && app.hasSwivel}
<label class="inline-check skirt-check"><input type="checkbox" bind:checked={app.swivelTurns} /> {t('Schlauch drehbar (Drehring)', 'Hose can turn (swivel ring)')}</label>
<p class="hint">{app.swivelTurns
  ? t('Der Schlauch dreht sich im Adapter mit und verdrillt sich nicht so leicht.', 'The hose turns inside the adapter and does not twist so easily.')
  : t('Fest: Statt des Drehrings sitzt ein massives Stück ohne Spalt im Adapter. Der Schlauch kann sich darin nicht drehen.', 'Fixed: a solid piece without a gap replaces the swivel ring. The hose cannot turn in the adapter.')}</p>
{/if}
{#if hand && !sideB && app.hasSkirt}
<label class="inline-check skirt-check"><input type="checkbox" bind:checked={app.skirt} /> {t('Knickschutz am Schlauchende', 'Kink guard at the hose end')}</label>
<p class="hint">{app.skirt
  ? t('Trichter unter dem Gewinde wie im Original: Der Schlauch knickt am Adapter nicht so leicht ab.', 'Flared sleeve below the thread as in the original: the hose does not kink at the adapter so easily.')
  : t('Ohne Trichter: Der Adapter wird etwa 20 mm kürzer, das Gewinde endet unten wie beim Stecker mit Schlauch.', 'Without the sleeve: the adapter gets about 20 mm shorter, the thread ends at the bottom as on the plug with hose.')}</p>
{/if}
