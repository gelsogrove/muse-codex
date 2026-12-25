# Flussi

I termini sono definiti nel [glossario](glossario.md).

## Il visitatore prenota una visita

Il visitatore sceglie la lingua della visita, apre il calendario e vede gli slot prenotabili in quella lingua. Sceglie uno slot, indica quante persone partecipano per ogni tariffa e vede il totale. Inserisce i dati del referente e completa il pagamento simulato. Il sistema controlla i limiti dei partecipanti e la disponibilità dello slot. Se tutto è in regola, salva la prenotazione, assegna una guida che parla la lingua della visita e mostra il riepilogo con il nome della guida e il QR code, che il visitatore può scaricare in PDF. Se lo slot si è esaurito nel frattempo, la prenotazione non viene accettata.

## Il gruppo entra alla visita

Il referente mostra il QR code. L'operatore lo scansiona, o inserisce il codice a mano, e il sistema indica se il gruppo può entrare. Se può, l'operatore registra l'ingresso. Se non può, il sistema dice perché: codice già usato, prenotazione di un altro giorno o di un altro orario, prenotazione cancellata o codice non riconosciuto.

## L'amministratore gestisce il calendario

L'amministratore definisce i periodi dell'anno con gli orari di mattina e pomeriggio, le ore di inizio delle visite e il giorno di chiusura settimanale, apre o chiude un singolo giorno e aggiunge le chiusure speciali. I valori iniziali vengono dal sito del museo:

- inverno, dall'8 settembre al 30 giugno: 9:30-12:30 e 15:00-18:00, chiuso il lunedì;
- festivi d'inverno: 10:00-12:00 e 16:00-18:00, chiuso il lunedì;
- estate, dal 1° luglio al 7 settembre: 9:30-13:00 e 16:00-20:00, chiuso il lunedì tranne ad agosto;
- chiuso il 1° gennaio, a Pasqua e il 25 dicembre.

## L'amministratore gestisce una prenotazione

L'amministratore apre l'elenco delle prenotazioni e si sposta di giorno in giorno, avanti e indietro. Può creare una prenotazione, scaricare il PDF con il QR code e darlo al gruppo, oppure modificarne una: data, orario, guida, dati del referente e partecipanti. Vede il totale precedente, quello nuovo e la differenza. Può anche cancellarla. Se lo slot non ha guide libere che parlano la lingua della visita, il sistema rifiuta l'operazione. Se il numero di partecipanti è fuori dai limiti, chiede una conferma esplicita.

## L'amministratore gestisce guide e disponibilità

L'amministratore aggiunge, modifica, disattiva o riattiva una guida, e imposta le lingue che parla, i giorni e le ore in cui è disponibile ogni settimana, e le assenze. Se la guida disattivata ha prenotazioni future, il sistema prova a riassegnarle ad altre guide libere che parlano la lingua della visita. Se per uno slot non c'è alternativa, rifiuta la disattivazione e indica gli slot interessati. Lo stesso vale se a una guida con prenotazioni future si toglie una lingua o un orario, o si aggiunge un'assenza.

## L'amministratore gestisce prezzi e limiti

L'amministratore modifica i prezzi dei biglietti e la quota guida, il minimo e il massimo di partecipanti e il limite di visite contemporanee. I nuovi prezzi valgono per le nuove prenotazioni. I nuovi limiti valgono anche quando si modifica una prenotazione già fatta.

## L'amministratore consulta le statistiche

L'amministratore vede, per un periodo, visitatori, prenotazioni e incasso simulato, i visitatori per mese, la lingua delle visite, le persone per tariffa e le visite per guida.
