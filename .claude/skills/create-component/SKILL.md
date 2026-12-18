---
name: create-component
description: Crea un componente React riutilizzabile nel frontend, con stile, traduzioni, test e export. Usala quando l'utente chiede un nuovo componente, un elemento d'interfaccia riusabile o una variante di un componente esistente.
---

# Creare un componente React

Segui questi passi nell'ordine. Le regole complete sono in `.claude/rules/frontend.md`.

## 1. Cerca prima di creare

- Leggi `frontend/src/components/index.ts`.
- Se esiste un componente che fa già il lavoro, usalo. Se gli manca una variante, aggiungi una prop tipizzata invece di duplicarlo. In entrambi i casi, fermati qui: non creare un file nuovo.

## 2. Scegli dove metterlo

- Usato o usabile da più aree: `frontend/src/components/<Nome>/`.
- Usato in una sola pagina: accanto alla pagina, non in `components/`.

Dillo esplicitamente nel riepilogo, con la motivazione.

## 3. Crea i file

Per ogni componente, una cartella con:

- `<Nome>.tsx`: il componente, funzionale, con hook. Un solo componente per file, nome in PascalCase.
- `<Nome>.module.scss`: lo stile, solo con variabili da `abstracts/`. Niente valori scritti a mano.
- `<Nome>.test.tsx`: i test (vedi passo 6).

## 4. Definisci le props

- Tipi espliciti per ogni prop. Vietato `any`.
- Le varianti (dimensione, stato) sono prop tipizzate.
- Il contenuto variabile passa con `children` o con slot espliciti.
- Commenti JSDoc in inglese sulle props pubbliche.
- Nessun testo fisso: le etichette arrivano da fuori o dalle chiavi di traduzione.

## 5. Traduzioni

- Ogni testo visibile ha una chiave, tipo `booking.form.email`.
- Aggiungi la chiave in tutti e cinque i file di `frontend/src/i18n/` (`it`, `en`, `es`, `fr`, `de`). Una chiave mancante in una lingua è un errore.

## 6. Accessibilità e test

- Ruolo ARIA, label associata, gestione del focus e della tastiera dentro il componente.
- Nel test: almeno una verifica per ogni variante principale, e una verifica del comportamento da tastiera.
- Seleziona gli elementi per ruolo o testo visibile, mai per classe CSS.

## 7. Esporta

- Se il componente è condiviso, aggiungi l'export a `frontend/src/components/index.ts`. Le altre aree importano solo da lì.

## 8. Verifica

- Esegui `npm run test:unit` e `npm run lint`. Riporta l'esito reale.
- Se la modifica tocca props o API condivise, usa `/review` prima di dichiararla pronta.
