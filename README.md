# SvegliAle! 🐾⚜️ (Edizione Bright)

Progressive Web App (PWA) sveglia personalizzata per una **futura veterinaria** e **Capo Scout di Reparto**, con struttura modulare pronta per **GitHub Pages**.

## Struttura del progetto
```
svegliale/
├── index.html          # Struttura pagina e modali
├── manifest.json       # Configurazione PWA e icona iPhone
├── sw.js               # Service Worker (cache offline)
├── css/
│   └── style.css       # Design Bright + fix margini iPhone
├── js/
│   ├── app.js          # Orologio, sveglie, notifiche, Wake Lock
│   ├── audio.js        # Suonerie Web Audio API
│   ├── nfc.js          # Gestione Tag NFC, contatore e URL
│   └── memory.js       # Gioco Memory Vet & Scout
└── assets/
    └── icons/
        └── icon.png    # Icona personalizzata
```

## Come pubblicarla su GitHub Pages
1. Estrai questo archivio ZIP.
2. Carica tutti i file e le cartelle (`index.html`, `manifest.json`, `sw.js`, `README.md`, `css/`, `js/`, `assets/`) nella root del tuo repository GitHub pubblico.
3. Vai in **Settings → Pages**, seleziona il branch **main** e la cartella **/ (root)**, poi clicca **Save**.
4. Apri il link HTTPS su Safari (iPhone) → **Condividi** → **Aggiungi alla schermata Home**.

## Setup Regalo NFC (iPhone)
1. Sul tuo iPhone, apri **Comandi Rapidi** e crea il comando **"Spegni Sveglia"** (con azione *Disattiva sveglia* + *Apri URL* `https://TUO-USERNAME.github.io/svegliale/?nfc=stop`).
2. Condividi il comando e copia il **link iCloud**.
3. Incolla il link iCloud dentro `index.html` al posto di `https://www.icloud.com/shortcuts/INCOLLA_QUI_IL_TUO_LINK`.
