# PRD: prenotazione delle visite guidate del Museo del Codex di Rossano

Il Museo del Codex di Rossano vuole un'applicazione web con cui i gruppi prenotano le visite guidate.
Oggi la visita guidata si prenota per telefono o per email.

## Indice

- [Ruoli](ruoli.md): visitatore, amministratore, operatore all'ingresso e guide.
- [Obiettivi e non obiettivi](obiettivi.md): cosa include la prima versione e cosa resta fuori.
- [Glossario](glossario.md): slot, guida, prenotazione, tariffe, pagamento e QR code.
- [Flussi](flussi.md): come si prenota, come si entra e come l'amministratore gestisce il sistema.
- [Requisiti](requisiti.md): le regole che il sistema deve rispettare.
- [Schermate](https://claude.ai/artifact/FZh8HXGCjv8wPwhbnhokJB): i disegni di visitatore, operatore e amministratore. Sono dentro un artifact di Claude, un canvas privato: non ci sono immagini nel repository. Se il link non si apre, chiedi a Claude: «Apri l'artifact Museo del Codex - prenotazione visite».

## Cose ancora da analizzare

Queste cose non sono ancora decise.

- Privacy: il visitatore deve accettare l'informativa quando prenota? Da chiedere al museo, ricordando che la tariffa per le persone con disabilità rivela un dato sulla salute.
- Lingue della visita: quali si possono scegliere? Le cinque dell'interfaccia, o tutte quelle parlate dalle guide?
- Modifica di una prenotazione dopo un cambio di prezzi: valgono i prezzi della prenotazione originale o quelli nuovi?
