# SvegliAle! 🐾⚜️ (Edizione Bright)

Progressive Web App (PWA) sveglia personalizzata per **Ale** — *Futura Veterinaria & Capo Scout di Reparto* — pronta per **GitHub Pages** (`https://lucamoni.github.io/svegliale/`).

## Funzionalità principali
- **Orologio Live Bright:** Orario in tempo reale, data in italiano, calcolo intelligente della prossima sveglia (con conto alla rovescia) e **Serie Buongiorno** (`🔥 giorni di fila`).
- **Gestione Sveglie:** Creazione, modifica, eliminazione (con *Annulla* rapido), giorni ripetibili o una tantum, suonerie Web Audio API con anteprima e 3 missioni di spegnimento:
  - **🏷️ Tag NFC** (singolo o sequenza multi-tag da 2 o 3 tag + sblocco emergenza tenendo premuto 3 sec).
  - **🧠 Memory Vet & Scout** (griglia 4x3 con 🐶, 🩺, 📚, ⚜️, 🏕️, 🧭).
  - **✨ Semplice** (pulsante diretto).
- **Modalità Comodino (`Vado a dormire`):** Schermo scuro con Screen Wake Lock API (ripristino automatico al ritorno in app) e indicatore della prossima sveglia.
- **Integrazione Ibrida iPhone (Orologio nativo + Comandi Rapidi):** Sincronizzazione diretta con l'app Orologio nativa di iOS per garantire il suono al 100% anche con schermo spento o telefono in silenzioso.
- **Schermata Buongiorno Ale!:** Al completamento della missione (o all'apertura da Tag NFC `?nfc=stop`), mostra una frase motivazionale Vet & Scout e aggiorna la serie di risvegli.

## Struttura del progetto
```text
svegliale/
├── index.html          # Struttura pagina, modali e overlay
├── manifest.json       # Configurazione PWA e icona iPhone
├── sw.js               # Service Worker offline (cache: svegliale-bright-v4)
├── css/
│   └── style.css       # Design Bright + fix UI iOS Safari
├── js/
│   ├── app.js          # Orologio, CRUD sveglie, sync iOS, streak, Wake Lock
│   ├── audio.js        # Suonerie Web Audio API + sblocco iOS Safari
│   ├── nfc.js          # Tag NFC multi-tag, contatore collegati, emergenza
│   └── memory.js       # Gioco Memory Vet & Scout (Fisher-Yates)
└── assets/
    └── icons/
        └── icon.png    # Icona personalizzata
```

## Setup su iPhone (Comandi Rapidi + Tag NFC)

### 1. Comando Rapido "Spegni sveglia" (già pronto)
1. Apri SvegliAle! → **🎁 Setup NFC & Comandi** → tocca **⚡ Aggiungi Comando "Spegni sveglia"** (`https://www.icloud.com/shortcuts/e51704df9d1842cbaefc47294ceeafab`).
2. In **Comandi Rapidi → Automazione → + → NFC**, avvicina l'iPhone al Tag NFC, seleziona **Esegui immediatamente** e collega **Spegni sveglia**.

### 2. Comando Rapido "Imposta SvegliAle" (per sincronizzare con l'app Orologio)
1. Apri **Comandi Rapidi → +** e chiamalo esattamente **`Imposta SvegliAle`**.
2. Aggiungi **Crea sveglia** usando *Input comando rapido* come orario ed etichetta `SvegliAle!`.
3. Aggiungi **Imposta volume** al `100%`.
4. Da quel momento, salvando una sveglia in SvegliAle! (con la spunta attiva) o toccando **📲 iPhone** su una card, la sveglia verrà creata anche nell'app Orologio nativa.

## Aggiornare la PWA su iPhone
Dopo un aggiornamento importante: elimina la vecchia icona dalla Home di iPhone, apri `https://lucamoni.github.io/svegliale/` su Safari, ricarica e tocca **Condividi → Aggiungi alla schermata Home**.
