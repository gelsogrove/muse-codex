---
name: create-component
description: Crea un componente React riutilizzabile nel frontend, con stili, traduzioni, test ed export. Usala quando l'utente chiede un nuovo componente, un elemento di interfaccia riutilizzabile o una variante di un componente esistente.
---

# Creare un componente React

Segui questi passi in ordine. Le regole complete sono in `.claude/rules/frontend.md`.

## 1. Cerca prima di creare

- Leggi `frontend/src/components/index.ts`, se esiste.
- Se un componente fa già il lavoro, usalo. Se gli manca solo una variante, aggiungi una prop tipizzata invece di duplicarlo. In entrambi i casi non creare un componente nuovo. Se lo usi così com'è, fermati qui; se aggiungi una prop, continua dal passo 4, «Definisci le prop».

## 2. Scegli la posizione

- Usato, o usabile, da più aree: `frontend/src/components/<Nome>/`.
- Usato da una sola pagina: accanto alla pagina, non in `components/`.

Scrivi la scelta e il motivo nel riepilogo.

## 3. Crea i file

- `<Nome>.tsx`: un componente funzionale, con gli Hook di React (`useState`, `useEffect`…), che non c'entrano con gli hook di Claude Code. Un componente per file, nome in PascalCase.
- `<Nome>.test.tsx`: i test (passo 6), nello stesso lavoro. Ogni componente riutilizzabile ha i test; uno usato da una sola pagina li ha solo se ha logica o comportamenti significativi.
- `<Nome>.module.scss`: solo se il componente ha bisogno di stile. Usa soltanto le variabili di `frontend/src/styles/abstracts/`, nessun valore scritto a mano. Se manca una variabile, aggiungila lì.

## 4. Definisci le prop

- Un tipo esplicito per ogni prop. `any` è vietato.
- Le varianti (dimensione, stato) sono prop tipizzate.
- Il contenuto variabile arriva da `children` o da slot espliciti.
- Commenti JSDoc in inglese sulle prop pubbliche.

## 5. Testi

Le regole su testi e traduzioni sono in `.claude/rules/frontend.md`, sezione «Lingue (i18n)».

- Nell'area visitatori e nei componenti condivisi nessun testo è scritto direttamente nel componente.
- I componenti condivisi ricevono i testi tramite prop.
- Area visitatori: per ogni testo visibile aggiungi la chiave di traduzione a tutti e cinque i file di `backend/src/shared/`.
- Area amministrativa e area dell'operatore: solo italiano, senza file di traduzione.

## 6. Accessibilità e test

- Usa l'elemento HTML semantico giusto; aggiungi un ruolo ARIA o un'etichetta solo quando l'elemento non li fornisce già.
- I componenti interattivi (pulsanti, campi, menu) gestiscono focus e tastiera al loro interno.
- Test: almeno una verifica per ogni variante principale. I componenti interattivi hanno anche un test del comportamento da tastiera; quelli senza interazione no.
- La logica di business va in funzioni o hook separati dal componente e si scrive con il TDD: vedi `.claude/rules/unit-testing.md`, sezione «Metodo TDD».
- Seleziona gli elementi per ruolo o testo visibile, mai per classe CSS.

## 7. Export

- Se il componente è condiviso, aggiungilo a `frontend/src/components/index.ts`. Le altre aree importano solo da lì.

## 8. Controllo

- Lancia `npm run test:unit` e `npm run lint` e riporta il risultato vero.
- Se manca uno script, o Jest non trova il nuovo file di test, segnalalo come problema, mai come successo.
- Se la modifica tocca prop o API condivise: se lavori per l'orchestratore, segnalalo nel riepilogo (la review la lancia lui); se la skill è usata direttamente, lancia `/review`.
