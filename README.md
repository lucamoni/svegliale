# SvegliAle! 🐾⚜️

Progressive Web App (PWA) sveglia personalizzata per **Ale** (*Futura Veterinaria & Capo Scout di Reparto*), progettata per iPhone e pubblicata su **GitHub Pages** (`https://lucamoni.github.io/svegliale/`).

## Novità della versione v5 (Design Pulito iOS-style)
- **Navigazione pulita a 3 tab (`⏰ Sveglie`, `🌙 Comodino`, `🏷️ Tag NFC`):** zero confusione nella schermata principale.
- **Card sveglie in stile iOS:** tocca direttamente una sveglia per modificarla o eliminarla, con preset rapidi dei giorni (`Lun–Ven`, `Weekend`, `Tutti`, `1 volta`) e **Annulla** rapido dopo l'eliminazione.
- **Calcolo reale della prossima sveglia:** mostra giorno, ora e conto alla rovescia effettivo.
- **Modalità Comodino OLED:** schermo nero con cifre calde, *Wake Lock* con ripristino automatico e tasto **🌑 Soffuso** per ridurre la luminosità al buio.
- **Tag NFC & Buongiorno Ale!:** collegamento rapido al Comando Rapido **Spegni sveglia**, supporto multi-tag (1, 2 o 3 tag), barra progressiva di emergenza da 3 secondi e schermata celebrativa *Buongiorno Ale!* con serie di risvegli (`🔥`).

## Setup su iPhone (una sola volta)
1. **Spegni sveglia (Tag NFC):** apri la scheda **🏷️ Tag NFC** dentro SvegliAle!, tocca **⚡ Aggiungi Comando "Spegni sveglia"** (`https://www.icloud.com/shortcuts/e51704df9d1842cbaefc47294ceeafab`), poi in **Comandi Rapidi → Automazione → + → NFC** imposta **Esegui immediatamente** collegando **Spegni sveglia**.
2. **Imposta SvegliAle (schermo bloccato):** nella stessa scheda **🏷️ Tag NFC**, tocca **📲 Aggiungi Comando "Imposta SvegliAle"** (`https://www.icloud.com/shortcuts/5feb9cb7b4324888bab7123761de2c16`). Da quel momento ogni sveglia salvata in SvegliAle! si imposta anche nell'app Orologio nativa con volume suoneria al 100%.

## Aggiornare la PWA su iPhone
Elimina la vecchia icona dalla Home, apri `https://lucamoni.github.io/svegliale/` su Safari, ricarica la pagina e tocca **Condividi → Aggiungi alla schermata Home**.
