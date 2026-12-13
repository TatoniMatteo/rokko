# Rokko UX v2 — riferimenti operativi

Workspace = profilo Chrome: ID immutabile, sessione persistente, cookie/storage/account isolati tra workspace, condivisi per default nelle app del medesimo workspace. Mantieni le sessioni storiche e le eccezioni isolate senza migrazione implicita; nessuna copia di cookie. Provider diversi possono richiedere login separati. Configurazioni globali, workspace, app distinte. Local first.

## Design
Usare MUI con token in tokens.json, Inter con fallback locale, tema chiaro/scuro, superfici flat, barra 64px adattabile ai quattro lati già supportati. Focus visibile, contrasto AA, target 44px, tooltip con etichetta, tastiera, reduced motion. Nessun comando importante esclusivamente nel menu destro. Stato vuoto, caricamento, errore, offline, successo e permessi mancanti con azioni contestuali. Le pagine web restano dominanti: niente dashboard invasiva o duplicazione di toolbar. Icone originali SVG monocromatiche 24x24, currentColor, tratto 1.75 in icons/; preservare logo e icone brand esistenti. Non sostituire i loghi dei servizi con queste icone funzionali. I file screens/ sono wireframe strutturali, non screenshot del prodotto; applicare i requisiti nelle issue per dettagli e comportamento.

## Estensioni
Registro locale unico, scope tutti (anche futuri) o selezione workspace, disabilitazione, storage separato per partizione. Nessuna estensione nel renderer privilegiato. Caricamento Electron limitato alle API effettivamente supportate; Bitwarden è riferimento, non compatibilità garantita. Non indebolire sandbox, contextIsolation o webSecurity; nessuna esposizione di password a Rokko. Sorgente locale unpacked esplicitamente autorizzata come percorso iniziale; store diretto e aggiornamenti automatici solo se supportati con provenienza verificabile. Documentazione: https://www.electronjs.org/docs/latest/api/extensions e https://www.electronjs.org/docs/latest/api/extensions-api.

## Asset
- [home](icons/home.svg)
- [workspace](icons/workspace.svg)
- [apps](icons/apps.svg)
- [add](icons/add.svg)
- [search](icons/search.svg)
- [settings](icons/settings.svg)
- [account](icons/account.svg)
- [split](icons/split.svg)
- [suspend](icons/suspend.svg)
- [resources](icons/resources.svg)
- [notifications](icons/notifications.svg)
- [privacy](icons/privacy.svg)
- [import](icons/import.svg)
- [pin](icons/pin.svg)
- [refresh](icons/refresh.svg)
- [more](icons/more.svg)
- [extensions](icons/extensions.svg)
- [copy](icons/copy.svg)
- [window](icons/window.svg)
- [help](icons/help.svg)
- [close](icons/close.svg)
- [check](icons/check.svg)
- [chevron](icons/chevron.svg)
- [back](icons/back.svg)
- [briefcase](icons/briefcase.svg)
- [code](icons/code.svg)
- [keyboard](icons/keyboard.svg)
- [palette](icons/palette.svg)
- [warning](icons/warning.svg)
- [trash](icons/trash.svg)
- [globe](icons/globe.svg)

## Wireframe
- [Home del workspace](screens/home.svg)
- [Selettore workspace](screens/workspace.svg)
- [Crea un workspace](screens/create-workspace.svg)
- [Aggiungi applicazione](screens/add-app.svg)
- [Ricerca universale](screens/search.svg)
- [Impostazioni](screens/settings.svg)
- [Prestazioni](screens/resources.svg)
- [Il tuo spazio, a modo tuo](screens/onboarding.svg)
- [Estensioni](screens/extensions.svg)
- [Aggiungi estensione](screens/extension-install.svg)
- [Visualizzazione affiancata](screens/split.svg)
- [Menu applicazione](screens/app-menu.svg)
