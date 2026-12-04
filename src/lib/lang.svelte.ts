/**
 * Sprache der Oberfläche. Beim ersten Start aus der Systemsprache (Deutsch → Deutsch, sonst Englisch), danach die
 * zuletzt gewählte (im Browser gemerkt, wie das Farbschema).
 */
import { setLang, setTracker, systemLang, type Lang } from './i18n'

const KEY = 'osvacneo-lang'

function stored(): Lang | null {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'de' || v === 'en' ? v : null
  } catch {
    return null
  }
}

class LangState {
  current = $state<Lang>('de')

  /** früh aufrufen (main.ts), vor dem ersten Zeichnen */
  init() {
    this.apply(stored() ?? systemLang(typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : undefined))
    setTracker(() => void this.current)
  }

  private apply(l: Lang) {
    this.current = l
    setLang(l)
    document.documentElement.lang = l
    document.title = l === 'en' ? 'osVAC neo Kit' : 'osVAC neo Baukasten'
  }

  set(l: Lang) {
    this.apply(l)
    try {
      localStorage.setItem(KEY, l)
    } catch {
      /* ohne Speicher gilt die Wahl nur bis zum Neuladen */
    }
  }

  toggle() {
    this.set(this.current === 'de' ? 'en' : 'de')
  }
}

export const lang = new LangState()
