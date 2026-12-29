---
name: create-endpoint
description: Crea un endpoint API del backend secondo l'architettura esagonale, con validazione, documentazione Swagger e test. Usala quando l'utente chiede un nuovo endpoint, un'API o una route, o quando un task ne richiede uno.
---

# Creare un endpoint API

Segui questi passi in ordine. Le regole complete sono in `.claude/rules/backend.md` e `unit-testing.md`.

## 1. Cerca prima di creare

- Leggi `backend/src/adapters/inbound/http/app.ts` e `openapi.ts`.
- Se un endpoint fa già il lavoro, usalo. Modificare un'API esistente richiede il permesso dell'utente.

## 2. Dominio e caso d'uso, con TDD

- Segui il TDD di `.claude/rules/unit-testing.md`, sezione «Metodo TDD».
- Le regole di business e i loro errori stanno in `backend/src/domain/`, il caso d'uso in `backend/src/application/`.
- Tutto ciò che è esterno (database, posta) è un'interfaccia in `backend/src/ports/`.

## 3. Adattatori

- Implementa la porta in `backend/src/adapters/outbound/`, solo con query parametrizzate.
- Aggiungi la route in `backend/src/adapters/inbound/http/`. Valida lì body, query e params, prima di chiamare il caso d'uso.
- Traduci gli errori del dominio nei codici HTTP e restituisci un codice stabile, mai uno stack trace o un messaggio del database.
- Se cambia la struttura del database, serve una migrazione: vedi `.claude/rules/backend.md`, sezione «Database».

## 4. Swagger

- Aggiungi l'endpoint a `openapi.ts`: parametri, body e ogni codice di risposta.

## 5. Test

- Per la route, almeno un test del caso corretto e uno con input non valido.
- Un test unitario per ogni nuovo adattatore in uscita, con un client finto.

## 6. Controllo

- Lancia `npm run test:unit` e `npm run lint` e riporta il risultato vero.
- Se un comando fallisce, segnalalo come problema, mai come successo.
