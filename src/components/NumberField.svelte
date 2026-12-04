<script lang="ts">
  import { getContext } from 'svelte';
  import { t, getLang } from '../lib/i18n';
  /**
   * Zahlenfeld mit eigenen Pfeiltasten (mit Abstand zum Wert, in allen Browsern gleich).
   * Textfeld statt type=number, damit das Dezimalzeichen der Sprache erscheint (deutsch 0,2, englisch 0.2);
   * Eingabe mit Komma oder Punkt (ohne Tausendertrennung), Pfeiltasten hoch/runter ändern den Wert um eine Stufe.
   */
  let {
    value = $bindable(),
    min,
    max,
    step = 1,
    unit = 'mm',
    label,
    oncommit,
  }: {
    value: number;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    label: string;
    oncommit?: (v: number) => void;
  } = $props();

  /** Markierung aus einer Meldung („… auf … setzen“): rot bei Fehler, gelb bei Hinweis */
  const flag = getContext<((label: string) => 'error' | 'warn' | null) | undefined>('fieldFlag');
  const state = $derived(flag?.(label) ?? null);

  const decimals = $derived((String(step).split('.')[1] ?? '').length);
  const show = (v: number) => (Number.isFinite(v) ? v.toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: Math.max(decimals, 2), useGrouping: false }) : '');

  function commit(v: number, el?: HTMLInputElement) {
    if (!Number.isFinite(v)) {
      if (el) el.value = show(value); // ungültige Eingabe verwerfen
      return;
    }
    if (min !== undefined) v = Math.max(min, v);
    if (max !== undefined) v = Math.min(max, v);
    v = Number(v.toFixed(decimals));
    value = v;
    oncommit?.(v);
    // Feld zeigt immer den übernommenen Wert, auch wenn er begrenzt wurde und sich dadurch nicht geändert hat
    if (el) el.value = show(v);
  }
</script>

<span class="num-in nf" class:flag-error={state === 'error'} class:flag-warn={state === 'warn'}>
  <input
    type="text"
    inputmode="decimal"
    value={show(value)}
    aria-label={label}
    onchange={(e) => { const el = e.currentTarget as HTMLInputElement; commit(el.value.trim() === '' ? NaN : +el.value.trim().replace(',', '.'), el); }}
    onkeydown={(e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const el = e.currentTarget as HTMLInputElement;
      const cur = +el.value.trim().replace(',', '.');
      commit((Number.isFinite(cur) ? cur : value) + (e.key === 'ArrowUp' ? step : -step), el);
    }}
  />
  <span class="unit">{unit}</span>
  <span class="spin">
    <button type="button" tabindex="-1" aria-label={t(`${label} erhöhen`, `Increase ${label}`)} onclick={() => commit(value + step)}>
      <svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 5 5 1 9 5" /></svg>
    </button>
    <button type="button" tabindex="-1" aria-label={t(`${label} verringern`, `Decrease ${label}`)} onclick={() => commit(value - step)}>
      <svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1 5 5 9 1" /></svg>
    </button>
  </span>
</span>

<style>
  .nf { padding-right: 4px; }
  .spin {
    display: flex;
    flex-direction: column;
    margin-left: 10px;
    border-left: 1px solid var(--line);
    padding-left: 4px;
  }
  .spin button {
    display: grid;
    place-items: center;
    width: 22px;
    height: 15px;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: none;
    color: var(--grey);
  }
  .spin button:hover { color: var(--sky-d); }
  .spin svg { width: 10px; height: 6px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
</style>
