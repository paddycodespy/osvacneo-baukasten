import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import { initDesktopLinks } from './lib/desktop'
import { saveTarget } from './lib/save.svelte'
import { theme } from './lib/theme.svelte'
import { lang } from './lib/lang.svelte'
import { update } from './lib/update.svelte'

// helles oder dunkles Schema (Standard hell)
theme.init()
// Sprache: gemerkte Wahl, sonst Systemsprache (Deutsch → Deutsch, sonst Englisch)
lang.init()

// als Windows-Programm: Links im Standardbrowser bzw. zweiten Fenster öffnen
initDesktopLinks()
// gewählter Ordner für die Downloads
void saveTarget.init()
// neue Version auf GitHub? (Hinweis mit Link zur Release-Seite)
update.init()

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
