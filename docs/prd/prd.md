# PRD: prenotazione delle visite guidate del Museo del Codex di Rossano

Il Museo del Codex di Rossano (Corigliano-Rossano) vuole un'applicazione web con cui i gruppi prenotano visite guidate scegliendo uno slot, cioè una data e una fascia oraria, dal calendario delle disponibilità. Oggi la visita guidata si prenota per telefono o per email. L'interfaccia per i visitatori funziona su smartphone, tablet e desktop.

Il visitatore sceglie la lingua tra italiano, inglese, spagnolo, francese e tedesco, sceglie lo slot e indica quante persone partecipano per ogni tariffa. Vede il totale, inserisce i dati del referente e conferma con un pagamento, simulato nella prima versione. Il sistema gli assegna una guida libera e gli mostra a video un riepilogo con un QR code univoco e il nome della guida. Non serve un account e non arriva nessuna email.

Amministratore e operatore all'ingresso entrano ciascuno con il proprio accesso.

All'ingresso un operatore scansiona il QR code con un'applicazione sul telefono, controlla la prenotazione e registra l'ingresso. Lo stesso QR code non può essere usato due volte.

L'amministratore lavora dal computer, in un'area riservata in italiano. Gestisce il calendario di aperture, chiusure e orari, le prenotazioni, le guide, i prezzi, la configurazione dei gruppi e consulta le statistiche.

Il sistema non accetta prenotazioni su uno slot senza disponibilità. Ogni gruppo ha una guida, e una guida non può essere assegnata a due gruppi nello stesso orario.

Il pagamento reale arriverà con la versione ufficiale, e l'applicazione va costruita in modo che si possa collegare senza riscrivere la prenotazione.

## Indice

- [Utenti](utenti.md): visitatore, amministratore, operatore all'ingresso e guide.
- [Obiettivi e non obiettivi](obiettivi.md): cosa include la prima versione e cosa resta fuori.
- [Concetti](modello.md): slot, guida, prenotazione, tariffe, pagamento e QR code.
- [Flussi](flussi.md): come si prenota, come si entra e come l'amministratore gestisce il sistema.
- [Regole del sistema](requisiti.md): i limiti e i comportamenti da rispettare.
- [Schermate](../layout/): le immagini delle schermate di visitatore, amministratore e operatore.

## Proposte da confermare

Queste cose compaiono nei wireframe ma non sono ancora decise.

- Il totale è la somma dei biglietti e della quota guida. Il sito del museo non dice se la quota guida comprende già i biglietti.
- Il visitatore dà il consenso all'informativa privacy quando prenota.
- Ogni guida ha le lingue che parla, e la guida assegnata parla la lingua della visita.
- Ogni prenotazione conserva il prezzo del momento, anche se i prezzi cambiano dopo.
- Se si chiude un giorno che ha prenotazioni, il sistema avvisa prima di salvare.
- L'applicazione dell'operatore è una web app, da aprire nel browser del telefono.
- L'operatore controlla i documenti di chi ha diritto al ridotto o alla gratuità.

## Domande aperte

- Il massimo per gruppo è 16, ma il sito del museo indica 30: quale vale?
- Prezzi e orari presi dal sito del museo sono ancora validi?
- Se una modifica cambia il totale già pagato, come si rimborsa o si incassa la differenza con il pagamento reale?
