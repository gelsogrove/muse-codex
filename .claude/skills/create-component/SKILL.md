---
name: create-component
description: Crea un componente React riutilizzabile nel frontend, con stili, traduzioni, test ed export. Usala quando l'utente chiede un nuovo componente, un elemento di interfaccia riutilizzabile o una variante di un componente esistente.
---

# Creare un componente React

Segui questi passi in ordine. Le regole complete sono in `.claude/rules/frontend.md`.

## 1. Cerca prima di creare

- Leggi `frontend/src/components/index.ts`, se esiste.
- Se un componente fa già il lavoro, usalo. Se gli manca solo una variante, aggiungi una prop tipizzata invece di duplicarlo. In entrambi i casi fermati qui: non creare un componente nuovo.

## 2. Scegli la posizione

- Usato, o usabile, da più aree: `frontend/src/components/<Nome>/`.
- Usato da una sola pagina: accanto alla pagina, non in `components/`.

Scrivi la scelta e il motivo nel riepilogo.

## 3. Crea i file

- `<Nome>.tsx`: un componente funzionale con Hook. Un componente per file, nome in PascalCase.
- `<Nome>.test.tsx`: i test (passo 6), nello stesso lavoro.
- `<Nome>.module.scss`: solo se il componente ha bisogno di stile. Usa soltanto le variabili di `frontend/src/styles/abstracts/`, nessun valore scritto a mano. Se SCSS non è ancora predisposto (mancano il pacchetto `sass` o quella cartella), fermati e chiedi prima di predisporlo.

## 4. Definisci le prop

- Un tipo esplicito per ogni prop. `any` è vietato.
- Le varianti (dimensione, stato) sono prop tipizzate.
- Il contenuto variabile arriva da `children` o da slot espliciti.
- Commenti JSDoc in inglese sulle prop pubbliche.
- shadcn/ui si usa solo nell'area admin: un componente usato dall'area pubblica non deve importarlo.

## 5. Testi

- Nessun testo scritto direttamente nel componente.
- Area visitatori: ogni testo visibile ha una chiave di traduzione, per esempio `booking.form.email`. Aggiungi la chiave a tutti e cinque i file di `frontend/src/i18n/` (`it`, `en`, `es`, `fr`, `de`). Una chiave mancante in una lingua è un errore. Se `frontend/src/i18n/` non esiste ancora, fermati e chiedi prima di predisporla.
- Area admin e area dell'operatore: solo italiano, senza file di traduzione.
- I componenti condivisi ricevono i testi tramite prop.

## 6. Accessibilità e test

- Usa l'elemento HTML semantico giusto; aggiungi un ruolo ARIA o un'etichetta solo quando l'elemento non li fornisce già.
- I componenti interattivi (pulsanti, campi, menu) gestiscono focus e tastiera al loro interno.
- Test: almeno una verifica per ogni variante principale. I componenti interattivi hanno anche un test del comportamento da tastiera; quelli senza interazione no.
- Seleziona gli elementi per ruolo o testo visibile, mai per classe CSS.

## 7. Export

- Se il componente è condiviso, aggiungilo a `frontend/src/components/index.ts`. Le altre aree importano solo da lì.

## 8. Controllo

- Lancia `npm run test:unit` e `npm run lint` e riporta il risultato vero.
- Se manca uno script, o Jest non trova il nuovo file di test, segnalalo come problema, mai come successo.
- Se la modifica tocca prop o API condivise, lancia `/review`.
