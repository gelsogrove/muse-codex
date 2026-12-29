# Prossimi passi

Questo file raccoglie ciò che resta da fare sull'harness e, nella sezione «Prima della produzione», sull'applicazione.

## Skill

- **`create-endpoint`** e **`create-component`**: scritte. Endpoint e componenti ora ci sono, ma non è verificato che gli agenti le usino: va provato, come le prove della lezione Evals.
- **`create-migration`**, **`create-page`**, **`create-form`**, **`create-data-view`**: da scrivere. Il codice da cui ricavarle ora c'è: migrazioni, pagine e moduli.

## Hook

- Da decidere, ora che il codice c'è: un hook che lancia il lint dopo ogni modifica in `frontend/`.
- `guard-env.sh` ferma i comandi Bash che nominano un file `.env` e la forma più comune del `grep -r` dalla radice del progetto, che li legge senza nominarli: a un sub-agente è già successo. Gli altri modi di leggerli sono nei limiti scritti in `.claude/hooks/README.md`.
- Da decidere con l'utente: vietare `gh pr merge` nei permessi, così «il merge lo fa l'utente» non resta solo una frase.
- `/opsx:apply` suggerisce `/opsx:continue` e la skill `openspec-apply-change` suggerisce `openspec-continue-change`: qui non sono installati. Sono file generati da OpenSpec: non si correggono a mano, si aggiornano con lo strumento.
- Il permesso `Read(./.env.*)` nega la lettura anche di `.env.example`, che ha solo valori fittizi e che l'hook lascia passare (lo spiega `.claude/hooks/README.md`): Claude non può leggerlo né tenerlo aggiornato. Resta da decidere, per l'utente, se sostituire la regola con l'asterisco con i nomi espliciti. Così però resterebbero leggibili le altre varianti del file (per esempio quelle di staging o di test): andrebbero elencate anche quelle.

## Prima della produzione

Questa sezione è per chi porterà l'applicazione in produzione: nel corso si può saltare.

Segnalati da `security-reviewer`, task dopo task, non bloccanti in locale:

- l'API si collega al database come superutente: creare un ruolo con privilegi minimi, separato da quello che applica le migrazioni;
- l'accesso è limitato per nome utente, non per indirizzo: aggiungere un limite nel proxy, e un tetto alle verifiche di password contemporanee, perché molte insieme rallentano anche il resto dell'API;
- Swagger è pubblico: disattivarlo o proteggerlo;
- il web è il server di sviluppo di Vite e l'immagine contiene le dipendenze di sviluppo;
- log degli accessi: gli accessi riusciti e i cambi di password dell'amministratore e dell'operatore non sono registrati;
- log delle modifiche: quelle dell'amministratore a calendario, guide, prezzi e limiti non sono registrate. Fanno eccezione la cancellazione e la modifica di una prenotazione, e il passaggio di una visita a un'altra guida: il log ne scrive il numero e chi l'ha fatta;
- log delle prenotazioni create dall'amministratore: non sono registrate, comprese quelle confermate fuori dai limiti;
- log delle letture: le letture delle prenotazioni non sono registrate. Con una sessione rubata si raccoglierebbero contatti e codici senza lasciare traccia;
- un visitatore può scrivere un nome con caratteri invisibili, che nell'elenco dell'amministratore sembra uguale a un altro o vuoto: valutare un elenco di caratteri ammessi, come per le email;
- impedire che altri siti mostrino `/admin` dentro una loro pagina: `Content-Security-Policy: frame-ancestors 'none'` nel server di produzione;
- immagini di base indicate per tag, non fissate per digest (l'impronta di una versione precisa);
- `/health` e `/slots` interrogano il database a ogni chiamata, senza accesso e senza limite di frequenza: aggiungerlo nel proxy, perché molte richieste insieme bloccano anche l'amministratore;
- pagamento simulato: chiunque può riempire il calendario di prenotazioni finte. Limitare nel proxy le richieste a `POST /bookings` per indirizzo: è obbligatorio prima della produzione;
- prenotazioni finte e calendario: con la capienza ne bastano poche per far sparire un orario, e circa 1.500 per chiudere tutti i 3 mesi. L'amministratore può cancellarle solo una alla volta, e non quelle di visite già cominciate;
- prenotazioni finte e attese: il limite nel proxy serve anche perché le prenotazioni passano una alla volta. Chi ne manda molte insieme fa aspettare gli altri visitatori, e l'amministratore può non riuscire a salvarne una;
- prenotazioni finte ed email: il limite nel proxy protegge anche le email, perché chi fa 200 prenotazioni finte ferma per un giorno quelle degli altri;
- prima del pagamento vero: una prenotazione modificata mostra il totale nuovo come «pagato», con la data del primo pagamento, e l'importo incassato davvero non resta nel database: lo scrive solo il log. Serve conservarlo a parte;
- da decidere con il museo prima del pagamento vero: un bambino sotto i 7 anni può prenotare senza un adulto? Oggi una prenotazione a totale 0 è accettata: occupa posti, e una guida se la sceglie, anche quando il pagamento sarà vero;
- da verificare con il commercialista del museo prima del pagamento vero: come si applica l'IVA a biglietti e quota guida. Oggi la pagina scrive solo «IVA inclusa» accanto al totale;
- HTTPS obbligatorio (con HSTS, che obbliga il browser a usare solo HTTPS) nel proxy: nome, email, telefono e tariffa per la disabilità viaggiano dal browser;
- PostgreSQL: `log_error_verbosity = terse`, perché un vincolo violato può scrivere nel suo log i dati della riga, compreso il codice della prenotazione, che vale come un biglietto;
- quando nasceranno le esportazioni: neutralizzare le formule nei nomi (`=…`);
- email vere: servizio di posta e mittente del museo in `.env`, SPF, DKIM e DMARC (controlli che provano che un'email viene davvero da quel dominio) sul dominio. Usare un servizio con utente e password: senza utente la cifratura non è obbligatoria, e indirizzo e PDF viaggerebbero in chiaro;
- limiti di invio delle email: stanno in memoria, quindi valgono per un solo processo e si azzerano al riavvio;
- `nodemailer` riceve correzioni di sicurezza solo nell'ultima versione maggiore, che Dependabot qui non propone: controllarla a mano;
- calendario: chi salva i periodi con «Salva» da una pagina «Aperture e orari» aperta da tempo toglie una chiusura speciale aggiunta nel frattempo da un altro amministratore. Le prenotazioni restano protette, perché il server rifiuta ciò che le lascerebbe fuori: è un lavoro a parte;
- riassegnazione delle visite di una guida: dopo il «Sì» la scheda mostra l'elenco che l'amministratore ha confermato, non quello che il server ha fatto. Se una di quelle prenotazioni è stata cancellata nel frattempo, compare ancora come spostata; se la risposta del server non arriva, l'elenco non compare anche quando le visite sono state spostate. Fa fede il log («Booking moved»): far rispondere il server con le visite spostate;
- la sessione aperta dalla pagina sbagliata (un amministratore in `/ingresso`, un operatore in `/admin`) la chiude il browser: se la pagina viene chiusa o ricaricata prima, o se la chiusura fallisce e poi si ricarica, il cookie può restare valido fino a 8 ore senza più avviso. Per escluderlo, `POST /session` dovrebbe conoscere la pagina da cui si entra e non aprire la sessione per l'altro ruolo: cambia un'API, da decidere;
- ingresso: la scansione è provata solo con fotocamera simulata. Prima della produzione va provata su telefoni veri (Android e iPhone), con HTTPS: senza, il browser non dà la fotocamera. Se in produzione si imposta `Permissions-Policy`, deve permettere la fotocamera alla pagina `/ingresso`;
- ingresso: l'amministratore può cancellare o spostare la prenotazione di un gruppo già entrato; se la sposta a un altro giorno, quel giorno il codice risulta già usato e il gruppo non entra. Un ingresso registrato per sbaglio non si può annullare: decidere se servono queste due regole;
- statistiche: le persone con disabilità sono contate insieme ai bambini in «Gratis», ma chi conosce i prezzi può a volte ricavarne il numero dall'incasso, perché con la guida pagano la quota guida e i bambini no. Per toglierlo bisognerebbe arrotondare o nascondere l'incasso;
- dati dopo 12 mesi, conteggi: si tolgono nome, email e telefono, ma le righe salvate di ogni prenotazione tengono il conteggio per tariffa, disabilità compresa: il museo deve verificarlo con l'informativa;
- dati dopo 12 mesi, orologio: l'eliminazione gira solo con l'API accesa e segue l'orologio del server. Se l'orologio va avanti di anni si eliminano dati buoni, e non si torna indietro: ora sincronizzata e backup;
- dati dopo 12 mesi, copie: il sistema non tocca le copie delle email nel servizio di posta, i backup e i PDF scaricati. Il museo deve eliminare le copie che ha, cioè email e backup, non oltre 12 mesi dopo la visita;
- dati dopo 12 mesi, anonimato: ciò che resta non è anonimo. Il codice del biglietto, confrontato con quelle copie, riporta a chi ha prenotato e al numero di persone con disabilità del gruppo;
- privacy: il museo deve fornire l'informativa prima di raccogliere dati veri (`docs/prd/prd.md`, «Cose ancora da analizzare»);
- `.env` non è più tracciato, ma resta nella storia pubblicata (`d7402bb`): i valori veri vanno cambiati.

## Infrastruttura

- Due sessioni di Claude Code che lanciano `npm run test:e2e` nello stesso momento si disturbano, anche da worktree diversi: l'ambiente di test ha un nome solo (`museo-codex-e2e`) e le stesse porte, quindi il secondo lancio spegne i container del primo e i suoi test falliscono con «Il servizio non è disponibile». È successo il 28 dicembre 2026. Finché non c'è un nome per worktree o un blocco, si lanciano i test end-to-end da una sessione alla volta.
- Docker: il codice è copiato nell'immagine, quindi ogni modifica richiede di ricostruirla. Da valutare il ricaricamento automatico.

## Altro

- Server Atlassian: serve solo se si passa dai task in `docs/jira/` a un Jira vero.
