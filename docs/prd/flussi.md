# Flussi

I termini sono definiti in [modello.md](modello.md).

## Il visitatore prenota una visita

Il visitatore apre il calendario e vede gli slot prenotabili. Sceglie uno slot, inserisce i dati del referente e il numero di partecipanti, e completa il pagamento simulato. Il sistema controlla che i partecipanti siano nei limiti e che lo slot abbia ancora una guida libera e posto entro il limite di visite contemporanee. Se tutto è in regola, salva la prenotazione, assegna una guida e mostra a video il riepilogo con il QR code e il nome della guida. Se lo slot si è esaurito nel frattempo, la prenotazione non viene accettata.

## Il gruppo entra alla visita

All'ingresso il referente mostra il QR code. L'amministratore lo scansiona dal telefono, e il sistema indica se il gruppo può passare: la prenotazione deve essere confermata, nella data e nello slot giusti, con il pagamento risolto. Se qualcosa non torna, il sistema lo segnala e non fa passare il gruppo.

## L'amministratore gestisce una prenotazione

L'amministratore apre l'area amministrativa e l'elenco delle prenotazioni. Può creare una nuova prenotazione, oppure sceglierne una esistente per modificarla, cambiarne la guida o cancellarla. Il sistema controlla la disponibilità: se lo slot non ha guide libere, rifiuta l'operazione senza eccezioni. Se il numero di partecipanti è fuori dai limiti, mostra un avviso e l'amministratore può confermare esplicitamente per procedere.

## L'amministratore gestisce guide e disponibilità

L'amministratore aggiunge, modifica o disattiva una guida, e imposta in quali slot è disponibile. Se la guida disattivata ha prenotazioni future, il sistema prova a riassegnarle ad altre guide libere. Se per uno slot non c'è alternativa, rifiuta la disattivazione e indica gli slot interessati.

## L'amministratore configura i limiti

L'amministratore modifica il minimo e il massimo di partecipanti e il limite di visite contemporanee. I nuovi valori valgono per le nuove prenotazioni.
