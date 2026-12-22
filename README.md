# SvegliAle! 🐾⚜️

Progressive Web App (PWA) sveglia personalizzata per una **futura veterinaria** e **Capo Scout di Reparto**.

## Struttura del progetto
```
svegliale/
├── index.html
├── manifest.json
├── sw.js
└── assets/
    └── icons/
        └── icon.png
```

## Come pubblicarla su GitHub Pages
1. Estrai questo archivio ZIP.
2. Carica i file (`index.html`, `manifest.json`, `sw.js`, `README.md` e la cartella `assets/`) nella root del tuo repository GitHub pubblico.
3. Vai in **Settings → Pages**, seleziona il branch **main** e la cartella **/ (root)**, poi clicca **Save**.
4. Apri il link HTTPS su Safari (iPhone) → **Condividi** → **Aggiungi alla schermata Home**.

## Setup NFC (0 tocchi su iPhone)
1. Apri **SvegliAle!** dalla Home dell'iPhone.
2. Tocca **Setup NFC & Comandi** e copia l'URL per il tuo tag (es. `?nfc=stop`, `?nfc=bagno`, ecc.).
3. Apri l'app **Comandi** → **Automazione** → **+** → **NFC** → **Scansiona** → attiva **Esegui immediatamente** → **Avanti** → aggiungi l'azione **Apri URL** e incolla il link copiato.
