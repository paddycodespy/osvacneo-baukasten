<script lang="ts">
  import { t } from '../../lib/i18n';
  /** Schritt 2 beim Schlauchverbinder (Schlauch ↔ Schlauch): Kabelausgang, beide Schläuche */
  import { app, fmt, LABELS } from '../../lib/app.svelte';
  import ThreadInfo from '../ThreadInfo.svelte';
  import NumberField from '../NumberField.svelte';
  import Field from '../Field.svelte';
  import ResetLink from '../ResetLink.svelte';
  import { LINK_LIMITS } from '../../lib/osvac/link';

  const k = $derived(app.link);
  const presets = LABELS.hoseDiameterInner.presets;
  /** Anteil des Schlauchquerschnitts, den das Kabel belegt */
  const share = $derived((k.cableD / app.input.hoseDiameterInner) ** 2);
</script>

<h2>{t('Größen', 'Sizes')}</h2>
<p class="lead">
  {t('Verbindet zwei Schläuche fest miteinander. Die Zahl ist der Innendurchmesser in Millimetern, jede Seite hat eigene Werte.', 'Firmly connects two hoses. The number is the inner diameter in millimetres; each side has its own values.')}
</p>

<h3 class="sub">{t('Kabelausgang', 'Cable outlet')}</h3>
<div class="checks">
  <label><input type="checkbox" bind:checked={app.link.cable} /> {t('Mit Ausgang für ein Netzkabel', 'With outlet for a power cable')}</label>
</div>
<p class="hint">{k.cable
  ? t('Das Kabel läuft innen im langen Schlauch und kommt hier schräg heraus. Am anderen Ende des langen Schlauchs, nahe am Sauger, sitzt das gleiche Teil umgekehrt.', 'The cable runs inside the long hose and comes out here at an angle. At the other end of the long hose, near the vacuum, the same part is fitted the other way round.')
  : t('Einfacher Verbinder ohne seitliche Öffnung.', 'Plain connector without a side opening.')}</p>
{#if k.cable}
  <div class="grid2">
    <Field label={t('Kabel-Ø', 'Cable Ø')} help={t('Dicke des Netzkabels, mit dem Messschieber gemessen. Der Ausgang ist 0,4 mm weiter; eine Schlauchschelle oder ein Kabelbinder drückt ihn ans Kabel.', 'Thickness of the power cable, measured with calipers. The outlet is 0.4 mm wider; a hose clamp or cable tie presses it onto the cable.')}>
      <NumberField bind:value={app.link.cableD} min={LINK_LIMITS.cableD[0]} max={LINK_LIMITS.cableD[1]} step={0.1} label={t('Durchmesser des Kabels', 'Diameter of the cable')} />
    </Field>
  </div>
  <p class="hint">{t(`Das Kabel belegt ${fmt(share * 100, 0)} % vom Querschnitt des langen Schlauchs.`, `The cable takes up ${fmt(share * 100, 0)} % of the cross-section of the long hose.`)}{#if share > 0.15}{t(' Das bremst die Absaugung spürbar; besser einen dickeren Schlauch nehmen.', ' That noticeably restricts the suction; better use a wider hose.')}{/if}</p>
{/if}

<h3 class="sub">{k.cable ? t('Unten: langer Schlauch (H)', 'Bottom: long hose (H)') : t('Unten: Schlauch A (H)', 'Bottom: hose A (H)')}</h3>
<div class="dia-row">
  <div class="chips">{#each presets as v}<button type="button" class="chip" class:sel={app.input.hoseDiameterInner === v} onclick={() => app.setDia('hoseDiameterInner', v)}>{v}</button>{/each}</div>
  <NumberField value={app.input.hoseDiameterInner} min={LINK_LIMITS.hoseB[0]} max={LINK_LIMITS.hoseB[1]} step={0.1} label={t('Innendurchmesser des unteren Schlauchs', 'Inner diameter of the bottom hose')} oncommit={(v) => app.setDia('hoseDiameterInner', v)} />
</div>
<ThreadInfo hose={app.input.hoseDiameterInner} />

<h3 class="sub">{k.cable ? t('Oben: kurzer Schlauch (H)', 'Top: short hose (H)') : t('Oben: Schlauch B (H)', 'Top: hose B (H)')}</h3>
<div class="dia-row">
  <div class="chips">{#each presets as v}<button type="button" class="chip" class:sel={k.hoseB === v} onclick={() => (app.link.hoseB = v)}>{v}</button>{/each}</div>
  <NumberField bind:value={app.link.hoseB} min={LINK_LIMITS.hoseB[0]} max={LINK_LIMITS.hoseB[1]} step={0.1} label={t('Innendurchmesser des oberen Schlauchs', 'Inner diameter of the top hose')} />
</div>
<ThreadInfo hose={k.hoseB} sideB />

<p class="hint sum">{t(`Der Verbinder wird ${fmt(app.linkSize.height)} mm hoch.`, `The connector is ${fmt(app.linkSize.height)} mm tall.`)}</p>
<ResetLink show={!app.linkIsDefault} label={t('Größen auf Standard zurücksetzen', 'Reset sizes to default')} onclick={() => app.resetLink()} />

<style>
  .dia-row { margin-top: 6px; }
  .sum { margin-top: 18px; }
</style>
