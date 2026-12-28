# Flussi

I termini sono definiti nel [glossario](glossario.md).

## Il visitatore prenota una visita

Il visitatore, se vuole, cambia la lingua della pagina. Risponde alla domanda iniziale «Chi siete?»: visitatori, residenti a Corigliano-Rossano, oppure scuola o gruppo numeroso. Per una scuola o un gruppo numeroso vede solo i contatti del museo, senza calendario. Altrimenti apre il calendario, sceglie un giorno e poi uno slot. Per quello slot vede le guide libere, con il nome e la bandierina della lingua: se vuole una guida ne sceglie una, insieme alla lingua della visita, altrimenti lascia «Senza guida». Indica quante persone partecipano per ogni tariffa, partendo da quelle adatte alla sua risposta, e vede il totale, che comprende la quota guida solo se ha scelto una guida. Inserisce i dati del referente e completa il pagamento simulato. Il sistema controlla i limiti dei partecipanti e che la guida scelta sia ancora libera. Se tutto è in regola, salva la prenotazione e mostra il riepilogo con il QR code, che il visitatore può scaricare in PDF, e con il nome della guida e la lingua della visita, se ha scelto una guida. Poi manda al referente un'email con lo stesso PDF, nella lingua della pagina. Se l'email non parte la prenotazione resta valida. Se nel frattempo la guida è stata presa da un altro gruppo, la prenotazione non viene accettata: il visitatore ne sceglie un'altra o continua senza guida, e non perde quello che ha scritto. Se invece nello slot non ci sono più posti per tutto il gruppo, sceglie un altro slot, sempre senza perdere niente.

## Il gruppo entra alla visita

Il referente mostra il QR code. L'operatore lo scansiona, o inserisce il codice a mano, e il sistema indica se il gruppo può entrare. Se può, l'operatore registra l'ingresso. Se non può, il sistema dice perché: codice già usato, prenotazione di un altro giorno o di un altro orario, prenotazione cancellata o codice non riconosciuto.

## L'amministratore gestisce il calendario

L'amministratore definisce i periodi dell'anno con gli orari di mattina e pomeriggio, le ore di inizio degli slot e il giorno di chiusura settimanale, apre o chiude un singolo giorno e aggiunge le chiusure speciali. I valori iniziali vengono dal sito del museo:

- inverno, dall'8 settembre al 30 giugno: 9:30-12:30 e 15:00-18:00, chiuso il lunedì;
- festivi d'inverno: 10:00-12:00 e 16:00-18:00, chiuso il lunedì;
- estate, dal 1° luglio al 7 settembre: 9:30-13:00 e 16:00-20:00, chiuso il lunedì tranne ad agosto;
- chiuso il 1° gennaio, a Pasqua e il 25 dicembre.

## L'amministratore gestisce una prenotazione

L'amministratore apre l'elenco delle prenotazioni e si sposta di giorno in giorno, avanti e indietro. Di ogni prenotazione vede quanto è stato pagato e per che cosa. Può creare una prenotazione, anche per una scuola: se scrive l'email del referente, il QR code parte per email. In ogni caso può scaricare il PDF e darlo al gruppo. Può anche modificare una prenotazione: data, orario, guida, dati del referente e partecipanti. Vede il totale precedente, quello nuovo e la differenza. Può anche cancellarla. Se la prenotazione ha una guida e nello slot non ce n'è una libera che parla la lingua della visita, il sistema rifiuta l'operazione. Accanto a ogni slot vede i posti rimasti: se il gruppo non ci sta, il sistema rifiuta l'operazione. Se il numero di partecipanti è fuori dai limiti, chiede una conferma esplicita. Questi controlli non valgono quando corregge solo i dati del referente: quella modifica si salva sempre.

## L'amministratore gestisce guide e disponibilità

L'amministratore aggiunge, modifica, disattiva o riattiva una guida, e imposta le lingue che parla, i giorni e le ore in cui è disponibile ogni settimana, e le assenze. Se la guida disattivata ha prenotazioni future, il sistema prova a riassegnarle ad altre guide libere che parlano la lingua della visita: mostra quali prenotazioni passerebbero a quale guida e chiede conferma. Se per uno slot non c'è alternativa, rifiuta la disattivazione e indica gli slot interessati. Lo stesso vale se a una guida con prenotazioni future si toglie una lingua o un orario, o si aggiunge un'assenza.

## L'amministratore gestisce prezzi e limiti

L'amministratore modifica i prezzi dei biglietti e la quota guida, il minimo e il massimo di partecipanti, il limite di visite contemporanee e la capienza degli slot. I nuovi prezzi valgono per le nuove prenotazioni. I nuovi limiti valgono anche quando si modifica una prenotazione già fatta.

## L'amministratore consulta le statistiche

L'amministratore vede, per un periodo, visitatori, prenotazioni e incasso simulato, i visitatori per mese, le persone per tariffa e, per le visite con la guida, la lingua e la guida.
