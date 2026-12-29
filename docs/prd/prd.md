# PRD: prenotazione delle visite del Museo del Codex di Corigliano-Rossano

Il Museo del Codex di Corigliano-Rossano vuole un'applicazione web con cui i gruppi prenotano l'ingresso al museo e, se vogliono, una visita guidata.
Oggi la visita guidata si prenota per telefono o per email.

## Indice

- [Ruoli](ruoli.md): visitatore, amministratore, operatore all'ingresso e guide.
- [Obiettivi e non obiettivi](obiettivi.md): cosa include la prima versione e cosa resta fuori.
- [Glossario](glossario.md): slot, guida, prenotazione, tariffe, pagamento e QR code.
- [Flussi](flussi.md): come si prenota, come si entra e come l'amministratore gestisce il sistema.
- [Requisiti](requisiti.md): le regole che il sistema deve rispettare.
- [Schermate](https://claude.ai/artifact/FZh8HXGCjv8wPwhbnhokJB): i disegni di visitatore, operatore e amministratore. Sono dentro un artifact di Claude, un canvas privato: non ci sono immagini nel repository. Se il link non si apre, chiedi a Claude: «Apri l'artifact Museo del Codex - prenotazione visite». I disegni del visitatore sono da aggiornare: mancano la domanda «Chi siete?», la guida facoltativa, «Altre tariffe» e le sigle della lingua in alto; gli slot pieni, che nei disegni sono in grigio, ora non compaiono. In quelli dell'amministratore mancano il dettaglio del pagamento e la capienza; nella colonna «Ingresso» una prenotazione cancellata ha il contrassegno «cancellata», mentre l'applicazione scrive «—», perché «Cancellata» è già accanto al nome. Nel disegno delle statistiche il periodo è solo «Ultimi 30 giorni», le lingue sono in percentuale e i mesi hanno barre verticali: l'applicazione fa scegliere due date, conta le visite per lingua e usa barre orizzontali per tutte le tabelle. In quelli dell'operatore ci sono «Oggi: 3 gruppi entrati su 8» e «Di cui ridotti o gratis», che si è deciso di non fare, e manca «Esci». Fino ad allora valgono i [flussi](flussi.md) e i [requisiti](requisiti.md).

## Cose ancora da analizzare

- Guida facoltativa: due regole sono ipotesi, accettate per partire e da verificare con il museo. Senza guida si sceglie comunque uno slot. La quota guida resta di 5 euro a persona, mentre sul sito del museo la visita guidata costa 30 euro a gruppo in italiano e 40 nelle altre lingue.
- Capienza: si parte da 50 persone per slot, un numero provvisorio. Il museo deve dire quante possono entrare davvero.
- Guide: nome, lingue e orari liberi di ogni guida sono visibili a tutti nella pagina dei visitatori. Prima dell'uso vero il museo deve avvisarle.
- IVA: la pagina scrive «IVA inclusa»; come si applica a biglietti e quota guida lo deve confermare il commercialista del museo.
- Email: il museo deve dare l'indirizzo da cui spedire e il suo servizio di posta. Fino ad allora le email arrivano solo in una casella di prova.
- Privacy: per ora chi prenota non deve accettare niente e il sistema non mostra un'informativa. Prima di usarlo con visitatori veri il museo deve fornirne una e verificare le regole, ricordando che la tariffa per le persone con disabilità rivela un dato sulla salute, che si prenota anche al telefono, e che dopo 12 mesi, tolti nome, email e telefono, il resto della prenotazione può ancora far riconoscere un gruppo. L'informativa deve nominare anche il servizio di posta, che conserva una copia delle email: il museo deve eliminarla non oltre 12 mesi dopo la visita.
