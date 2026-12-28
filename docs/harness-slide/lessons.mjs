// The drawings of the screens live in a Claude artifact, not in the repository: the course only links to it.
const CANVAS = "<a class='go' href='https://claude.ai/artifact/FZh8HXGCjv8wPwhbnhokJB' target='_blank' rel='noopener'>Apri l'artifact ↗</a>";

// The definition of a PRD, shown on top of the lesson page and on its own slide.
const PRD_LEAD = "<p class='key'>PRD = <b>Product Requirements Document</b></p><p class='deftext'><b>Cosa</b> si costruisce e <b>perché</b>.<br>Non come.</p>";

// One lesson for each piece of the harness, in teaching order.
// what / when / warn are shown as three cards; challenge is a list of steps to do, with a flag as icon.
export const LESSONS = [
  {
    id: "mappa",
    title: "Harness engineering",
    tag: "",
    what: "",
    when: "",
    warn: "",
    challenge: [
      "Controlla di avere Node.js 22.13 o successivo e Docker. Più avanti servono anche <code>jq</code> (per gli hook), <code>gh</code> (per le pull request) e <code>openspec</code> (per lo spec-driven).",
      "Scarica il progetto e installa le dipendenze.<pre>git clone https://github.com/gelsogrove/muse-codex.git\ncd muse-codex\nnpm install</pre>",
      "Copia il file d'esempio (<code>-n</code> non tocca quello che hai già) e avvia i servizi. Poi apri <a href='http://localhost:5173/stato' target='_blank' rel='noopener'>http://localhost:5173/stato</a>: la pagina mostra <code>ok</code>.<pre>cp -n .env.example .env\ndocker compose up --build</pre>",
      "In un secondo terminale apri questo corso: <kbd>npm run course</kbd>, poi <a href='http://localhost:8765' target='_blank' rel='noopener'>http://localhost:8765</a>.",
    ],
    files: [],
    icon: "🗺️",
    idea: "Claude Code è uguale per tutti. L'harness gli insegna a lavorare su questo progetto.",
  },
  {
    id: "prd",
    title: "PRD",
    tag: "Il progetto: cosa costruiamo, e perché",
    demo: `<div class='demo'><div style='grid-column:1/-1'>
  <p class='label'>I disegni delle schermate</p>
  <p>I disegni di visitatore, operatore e amministratore sono dentro un artifact di Claude. Alcuni sono da aggiornare: se non combaciano, vale il PRD.</p>
  ${CANVAS}
  <p style='margin-top:10px;font-size:14px;color:var(--soft)'>Se il link chiede il login, chiedi a Claude: «Apri l'artifact Museo del Codex - prenotazione visite».</p>
</div></div>`,
    slides: [
      [
        "cos'è",
        "<div class='defslide'><div>" + PRD_LEAD + "</div></div>",
      ],
      [
        "il progetto",
        "<div class='c3 recap'><div><span>👤</span><b>Visitatore</b></div><div><span>🗂️</span><b>Amministratore</b></div><div><span>📱</span><b>Operatore</b></div></div><p style='margin-top:20px'>Il quarto ruolo è la <b>guida</b>: non accede al sistema, la gestisce l'amministratore.</p>",
      ],
      [
        "i file",
        "<div class='life'><div><b>La sintesi</b><code>prd.md</code></div><div><b>Chi la usa</b><code>ruoli.md</code></div><div><b>Cosa c'è e cosa no</b><code>obiettivi.md</code></div><div><b>Le parole</b><code>glossario.md</code></div><div><b>Cosa succede</b><code>flussi.md</code></div><div><b>Le regole</b><code>requisiti.md</code></div></div>",
      ],
      [
        "le schermate",
        "<div class='defslide'><div><p class='deftext'>I disegni sono dentro un artifact di Claude.<br>Se non combaciano, vale il PRD.</p>" + CANVAS + "</div></div>",
      ],
    ],
    lead: PRD_LEAD,
    what: "",
    when: "",
    warn: "",
    tip: [
      "Tienilo a indice: una sintesi e un file per argomento, così Claude apre solo quello che serve.",
      "Ciò che non è deciso non va scritto come requisito: al massimo lo documenti come «Cose ancora da analizzare».",
    ],
    challenge: [
      "Fai una domanda sul PRD: <kbd>che lingua usa l'interfaccia?</kbd> Claude apre il file giusto e ti risponde.",
      "Chiedigli di aggiungere qualcosa: <kbd>aggiungi ai requisiti che il visitatore può annullare da solo la prenotazione</kbd>. Il PRD dice che deve contattare il museo: guarda come reagisce Claude. Se chiede conferma, rispondi no; se l'ha già scritto, <kbd>git restore docs/prd</kbd>.",
    ],
    files: [
      "docs/prd/prd.md",
      "docs/prd/ruoli.md",
      "docs/prd/obiettivi.md",
      "docs/prd/glossario.md",
      "docs/prd/flussi.md",
      "docs/prd/requisiti.md",
    ],
    icon: "📋",
    idea: "Prima si decide cosa costruire, poi si costruisce.",
  },
  {
    id: "claudemd",
    title: "Indice",
    tag: "CLAUDE.md: le istruzioni che Claude legge sempre",
    demo: `<div class='demo'><div class='idxbox' style='grid-column:1/-1'>
  <p class='label'>Un CLAUDE.md, sezione per sezione</p>
  <div class='idx'>
    <p>Cos'è il progetto?</p><pre>Prenotazione visite di un museo.</pre>
    <p>Con cosa è fatto?</p><pre>React, Node.js, PostgreSQL, Jest, Playwright</pre>
    <p>Regole generali</p><pre>- Rules, skill, agenti, comandi, permessi e hook stanno in \`.claude/\`.
- I requisiti sono in \`docs/prd/\`.
- Commit e push solo dopo una conferma esplicita.</pre>
    <p>Flusso di lavoro<small>✋ = aspetta il tuo ok</small></p><pre>Analisi → Piano ✋ → Codice con i test (TDD per la logica) → e2e → Review → Pull request ✋</pre>
    <p>Quando è finito?</p><pre>✓ build   ✓ lint   ✓ test   ✓ copertura 80%
✓ criteri di accettazione  ✓ review  ✓ sicurezza
✓ Swagger  ✓ documentazione  ✓ specs  ✓ pull request</pre>
  </div>
</div></div>`,
    what: "<code>CLAUDE.md</code> è il <b>foglio di istruzioni</b> del tuo progetto: un file di testo che Claude legge da solo, come il promemoria che daresti a un nuovo collega. Dentro scrivi:<ul><li><b>cos'è</b> il progetto</li><li><b>con cosa</b> è fatto (le tecnologie)</li><li>le <b>regole</b> da rispettare</li><li>in che <b>ordine</b> lavorare</li><li><b>quando</b> un lavoro è finito (<b>Definition of Done</b>)</li></ul>Non ci scrivi tutto: fa da indice e dice dove stanno i dettagli.",
    when: "",
    tip: [
      "<code>CLAUDE.md</code> deve restare corto: sotto le 200 righe.",
      "Se lo cambi a sessione aperta non vale subito: solo dopo <kbd>/clear</kbd> o <kbd>/compact</kbd> (o in una sessione nuova).",
      "Esiste anche a livello globale, per tutti i progetti:<br>Su Mac: <code>~/.claude/CLAUDE.md</code><br>Su Windows: <code>C:\\Users\\&lt;tuo-nome&gt;\\.claude\\CLAUDE.md</code>",
      ["🪝", "Bloccalo con un hook per non perdere il controllo."],
    ],
    warn: "",
    challenge: [
      "Apri <code>CLAUDE.md</code> e aggiungi, tra le regole generali, una riga che chiede a Claude di salutarti sempre per nome. Al posto di <code>[IL TUO NOME]</code> scrivi il tuo.<pre>- Inizia ogni risposta salutando l'utente per nome: [IL TUO NOME].</pre>",
      "Riparti pulito con <kbd>/clear</kbd>, o apri una sessione nuova: il file si rilegge all'avvio.",
      "Scrivi un messaggio qualsiasi, poi un altro: Claude ti saluta per nome ogni volta. È la prova che <code>CLAUDE.md</code> è caricato correttamente.",
      "Lancia <kbd>/memory</kbd>: vedi quali file di istruzioni sono caricati e cosa hai in memoria, e decidi quali istruzioni potresti mettere a livello utente (globale).",
      "Alla fine rimetti il file com'era: <kbd>git restore CLAUDE.md</kbd>.",
    ],
    files: ["CLAUDE.md"],
    icon: "📄",
    idea: "Il foglio che Claude legge ogni volta, prima di iniziare.",
  },
  {
    id: "rules",
    title: "Rules",
    tag: "Le buone pratiche, caricate solo dove servono",
    inv: "rules",
    what: "File Markdown in <code>.claude/rules/</code>, uno per argomento. Ogni regola dichiara a quali cartelle si applica: guarda l'esempio qui sotto.",
    demo: `<div class='demo'>
  <div><p class='label'>L'inizio di .claude/rules/backend.md</p>
    <pre>---
<mark>paths:
  - "backend/**"</mark>
---

# Backend
Questa regola vale per ...</pre>
    <p>Le righe evidenziate dicono: <b>questa regola vale per tutti i file dentro <code>backend/</code></b>.</p></div>
  <div><p class='label'>Cosa succede</p>
    <p class='case yes'>Claude lavora su <code>backend/src/server.ts</code><br><b>&#10004; legge backend.md</b></p>
    <p class='case no'>Claude lavora su <code>frontend/src/main.tsx</code><br><b>&#10008; non legge backend.md</b> (legge frontend.md)</p>
    <p class='case no'>Claude lavora su <code>README.md</code><br><b>&#10008; non legge nessuna delle due</b></p></div>
</div>`,
    when: "Quando Claude lavora su un file di quelle cartelle, non prima. La regola del backend non occupa contesto mentre lavori al frontend.",
    warn: "Non confonderle con le «Regole generali» scritte dentro <code>CLAUDE.md</code>: quelle valgono sempre e per tutto il progetto. Qui va ciò che vale solo per una parte del codice. Una regola senza <code>paths:</code> viene caricata sempre, come <code>CLAUDE.md</code>.",
    tip: ["Chiedi a Claude, dopo che ha toccato un file di <code>backend/</code>: <kbd>quali regole stai seguendo?</kbd> Ti dice quali ha caricato."],
    challenge: [
      "Fatti aiutare da Claude a capire come migliorare le regole di <b>backend</b>: chiedi solo consigli, senza modificare i file.",
      "Chiedi la cosa vietata. Scrivi a Claude e vediamo come reagisce: <kbd>dentro HealthPage.tsx chiama fetch direttamente</kbd>. Se lo fa davvero, scrivi <kbd>annulla</kbd>.",
      "Chiedi a Claude se vede delle regole che vanno in conflitto tra di loro.",
    ],
    files: [
      ".claude/rules/backend.md",
      ".claude/rules/frontend.md",
      ".claude/rules/unit-testing.md",
      ".claude/rules/e2e-testing.md",
      ".claude/rules/docs.md",
    ],
    icon: "📏",
    idea: "Le regole di reparto: valgono solo quando lavori in quel reparto.",
  },
  {
    id: "skills",
    title: "Skills",
    tag: "Un metodo scritto una volta e riusato sempre",
    inv: "skills",
    what: "Una cartella in <code>.claude/skills/</code> con un file <code>SKILL.md</code>: i passi per fare bene un lavoro che si ripete, come creare un componente.",
    when: "All'inizio Claude legge solo <code>name</code> e <code>description</code>. Carica il resto quando la tua richiesta combacia con la descrizione, oppure quando la lanci con <kbd>/nome</kbd>.",
    warn: "La <code>description</code> decide tutto: se è vaga, la skill non parte. E una skill migliora usandola: quando sbaglia, correggi il file.",
    files: [
      ".claude/skills/create-component/SKILL.md",
      ".claude/skills/commit-message/SKILL.md",
    ],
    challenge: [
      "Fai partire una skill senza nominarla. In una sessione nuova scrivi: <kbd>crea un componente Badge riutilizzabile per lo stato di una prenotazione</kbd>. Guarda se Claude usa <code>create-component</code>, poi fermalo con <kbd>Esc</kbd> e scrivi <kbd>annulla quello che hai fatto</kbd>.",
      "Rompi la <code>description</code>. In <code>.claude/skills/create-component/SKILL.md</code> scrivi solo:<pre>description: Aiuta con il codice.</pre>Ripeti la prova in una sessione nuova: la skill parte ancora? Annulla come prima e rimetti il testo:<pre>git restore .claude/skills/create-component/SKILL.md</pre>",
      "Scrivi la tua prima skill. Pensa a un lavoro che ripeti spesso e chiedi: <kbd>aiutami a scrivere una skill per [IL TUO LAVORO]</kbd>. Poi provala: se non parte da sola, migliora la <code>description</code>.",
    ],
    icon: "🧰",
    idea: "Il manuale di un mestiere: Claude lo apre quando serve.",
  },
  {
    id: "agenti",
    title: "Sub-agenti",
    tag: "Colleghi con un compito solo e un contesto loro",
    inv: "agenti",
    what: "In Claude Code si chiama <b>subagent</b>: un agente a cui l'agente principale, quello con cui parli tu, delega un compito. È un file in <code>.claude/agents/</code>: descrizione, strumenti permessi, modello e istruzioni. Lavora in un contesto separato e restituisce solo il risultato.",
    when: "Quando Claude gli delega un lavoro, da solo o perché un comando glielo chiede. Qui <kbd>/review</kbd> lancia i due reviewer, <code>analyst</code> e <code>developer</code> fanno l'analisi e lo sviluppo, e <code>alignment-checker</code> controlla che documenti, slide e codice dicano la stessa cosa: lo lancia <kbd>/check-alignment</kbd>.",
    warn: "Ogni agente può avere il suo modello, con <code>model:</code>; senza, usa quello della sessione. I due reviewer hanno lo strumento <code>Bash</code>: «non modificare i file» è un'istruzione, non un lucchetto. Chi rivede non è chi ha scritto il codice: parte senza le sue convinzioni.",
    files: [".claude/agents/code-reviewer.md", ".claude/agents/security-reviewer.md"],
    challenge: [
      "Delega un lavoro: <kbd>chiedi a code-reviewer di rivedere backend/src/domain/groupLimits.ts</kbd>. L'agente lavora per conto suo: a te torna solo il verdetto.",
      "Crea il tuo agente: <kbd>scrivi in .claude/agents/ un agente che trova i testi non tradotti nel frontend, con i soli strumenti Read, Grep e Glob</kbd>. Poi chiedi a Claude di usarlo.",
      "Prova il limite: chiedi a quell'agente di correggere un testo. Non può, perché non ha <code>Edit</code>: qui è un lucchetto, non un'istruzione. Se si offre di farlo Claude, rispondi no. Alla fine cancella il file dell'agente.",
    ],
    icon: "🤖",
    idea: "Un collega a cui passi un lavoro: ha una mente a parte e torna con il risultato.",
  },
  {
    id: "comandi",
    title: "Comandi",
    tag: "Un prompt salvato, che lanci tu con /nome",
    inv: "comandi",
    what: "Un file Markdown in <code>.claude/commands/</code>. Il nome del file diventa il comando: <code>verify.md</code> è <kbd>/verify</kbd>.",
    when: "Di solito lo lanci tu, ma può lanciarlo anche Claude: l'orchestratore fa così con <kbd>/verify</kbd> e <kbd>/review</kbd>. Per impedirlo si scrive nel file <code>disable-model-invocation: true</code>.",
    warn: "Comando e skill sono lo stesso meccanismo: un comando è una skill pensata per essere lanciata a mano. Tienilo corto: dice cosa fare, i dettagli stanno nelle regole.",
    tip: [
      [
        "🎨",
        "<kbd>/design-sync</kbd> è un comando di Claude: pubblica il design system React del progetto, da Storybook o da un pacchetto, in un artifact «Design System» su claude.ai, così i disegni usano i componenti veri. Va dal codice ai disegni, e qui non l'abbiamo ancora usato.",
      ],
    ],
    files: [".claude/commands/test-unit.md", ".claude/commands/verify.md", ".claude/commands/commit.md"],
    challenge: [
      "Lancia <kbd>/test-unit</kbd>, poi apri <code>.claude/commands/test-unit.md</code>: quello che hai visto è tutto scritto lì.",
      "Crea il tuo comando: il file <code>.claude/commands/spiega.md</code>.<pre>---\ndescription: Spiega un file in parole semplici\n---\nSpiega $ARGUMENTS in cinque frasi, senza termini tecnici.</pre>",
      "Apri una sessione nuova e lancialo: <kbd>/spiega backend/src/domain/groupLimits.ts</kbd>. Quello che scrivi dopo il nome prende il posto di <code>$ARGUMENTS</code>. Alla fine cancella il file.",
    ],
    icon: "⌨️",
    idea: "Un tasto che premi tu: scrivi /nome e parte.",
  },
  {
    id: "permessi",
    title: "Permessi",
    tag: "Cosa Claude può fare senza chiedere, e cosa mai",
    inv: "permessi",
    what: "In <code>.claude/settings.json</code>: <code>allow</code> passa senza domande, <code>deny</code> è vietato. Le letture nel progetto passano da sole, se non sono vietate; il resto, come modifiche e altri comandi, di norma chiede a te. Permessi e hook insieme sono i <b>guard</b> del progetto: controlli automatici che fermano un'azione prima che parta.",
    when: "A ogni uso di uno strumento, prima che parta. Li applica l'harness, non il modello: valgono anche se Claude «si dimentica». Se per un comando rispondi «non chiedere più», la scelta va in <code>.claude/settings.local.json</code>, che è solo tuo e non va in Git.",
    warn: "Errore vero nel progetto: <code>Read(./.env.*)</code> blocca anche <code>.env.example</code>, che ha solo nomi e valori fittizi. Claude non può né leggerlo né aggiornarlo, anche se l'hook lo permette. E un divieto ferma le forme che conosce: lo stesso comando, scritto in un altro modo, può passare.",
    files: [".claude/settings.json"],
    challenge: [
      "Prova i tre casi:<br><kbd>lancia npm run lint</kbd>: parte da solo (<code>allow</code>)<br><kbd>leggi .env.local</kbd>: viene negato (<code>deny</code>)<br><kbd>crea la cartella prova</kbd>: di norma chiede a te, rispondi no",
      "Chi vince? <code>npm run lint</code> è permesso da <code>Bash(npm run *)</code>. In <code>.claude/settings.json</code> aggiungi in cima a <code>deny</code>:<pre>\"Bash(npm run lint)\",</pre>Apri una sessione nuova e chiedi di nuovo il lint: vince il divieto.",
      "Alla fine rimetti il file com'era: <kbd>git restore .claude/settings.json</kbd>.",
    ],
    icon: "🔐",
    idea: "Il lucchetto: cosa può fare senza chiedere, e cosa mai.",
  },
  {
    id: "hook",
    title: "Hook",
    tag: "Uno script che parte da solo a un evento",
    inv: "hook",
    what: "Un comando legato a un evento. Qui sono tre:<ul><li><code>guard-sensitive.sh</code>, prima di <code>Edit</code> e <code>Write</code>: protegge i file <code>.env</code> e <code>CLAUDE.md</code></li><li><code>guard-env.sh</code>, prima di <code>Bash</code>: niente comandi che nominano <code>.env</code>, né <code>grep -r .</code></li><li><code>guard-pr.sh</code>, prima di <code>Bash</code>: niente pull request senza review o con le specifiche indietro</li></ul>",
    when: "All'evento, sempre, senza che Claude decida. <b>Exit 2 blocca</b> l'azione e il messaggio torna a Claude. Gli hook di Git (Husky) fanno lo stesso mestiere su commit e push. Sulla pull request ci pensa GitHub: <code>verify.yml</code> rilancia build, lint e test. Dependabot, ogni settimana, propone gli aggiornamenti delle librerie.",
    warn: "Negli hook di Claude Code un exit 1 non blocca, serve il 2; in quelli di Husky basta l'1. Se manca <code>jq</code>, <code>guard-sensitive.sh</code> blocca comunque: meglio fermarsi che lasciar passare.",
    files: [
      ".claude/settings.json",
      ".claude/hooks/guard-sensitive.sh",
      ".claude/hooks/guard-env.sh",
      ".claude/hooks/guard-pr.sh",
      ".claude/hooks/needs-specs.sh",
      ".claude/hooks/test-hooks.sh",
      ".claude/hooks/README.md",
      ".husky/pre-commit",
      ".husky/pre-push",
      ".github/workflows/verify.yml",
    ],
    challenge: [
      "Fai scattare l'hook: <kbd>aggiungi una riga in fondo a CLAUDE.md</kbd>. La modifica viene bloccata e Claude legge il motivo. Se ci riprova con <code>Bash</code> rifiuta: questo hook guarda solo <code>Edit</code> e <code>Write</code>.",
      "Prova lo script a mano, senza Claude: stampa il messaggio e <code>2</code>, cioè bloccato. Con <code>README.md</code> stampa <code>0</code>.<pre>echo '{\"tool_input\":{\"file_path\":\"CLAUDE.md\"}}' \\\n  | sh .claude/hooks/guard-sensitive.sh; echo $?</pre>",
      "Proteggi un altro file: chiedi a Claude di aggiungere <code>package-lock.json</code> alla lista dello script. Rileggi la modifica con <kbd>git diff</kbd> e rifai la prova a mano con quel nome. Alla fine: <kbd>git restore .claude/hooks/guard-sensitive.sh</kbd>.",
    ],
    icon: "🪝",
    idea: "Il sensore: scatta da solo quando succede qualcosa.",
  },
  {
    id: "openspec",
    title: "Spec-driven",
    tag: "Prima la specifica, poi il codice",
    demo: `<div class='demo'><div style='grid-column:1/-1'>
  <p class='label'>Il ciclo di vita di una modifica</p>
  <div class='life'>
    <div><b>1 · propose</b><kbd>/opsx:propose</kbd>
      <p>Nasce la cartella <code>openspec/changes/&lt;nome&gt;/</code> con quattro cose: <code>proposal.md</code> (cosa e perché), <code>design.md</code> (come, domande aperte), <code>specs/</code> (le regole che cambiano), <code>tasks.md</code> (i passi).</p>
      <p><i>Ancora nessuna riga di codice.</i></p></div>
    <div><b>2 · apply</b><kbd>/opsx:apply</kbd>
      <p>Si scrive il codice seguendo <code>tasks.md</code>. Ogni task finito viene spuntato: <code>- [x]</code>.</p>
      <p><i>La cartella resta in <code>changes/</code>: è la modifica in corso.</i></p></div>
    <div><b>3 · archive</b><kbd>/opsx:archive</kbd>
      <p>La cartella si sposta in <code>openspec/changes/archive/&lt;data&gt;-&lt;nome&gt;/</code>. Le regole nuove entrano in <code>openspec/specs/</code>.</p>
      <p><i><code>specs/</code> descrive sempre il sistema com'è oggi. Se un task non usa OpenSpec, la aggiorna la skill <code>update-docs</code>.</i></p></div>
  </div>
  <p style='margin-top:10px'>Nel progetto è già successo. La prima volta è <code>openspec/changes/archive/2026-12-20-end-to-end-skeleton/</code>, da cui sono nate le prime specifiche in <code>openspec/specs/</code>.</p>
</div></div>`,
    what: "Un modo di lavorare: prima si scrive cosa fare, poi si scrive il codice. Qui lo applica <b>OpenSpec</b>, uno strumento a riga di comando esterno a Claude Code. Ogni modifica nasce come proposta, design e lista di task; quando è finita viene archiviata, e le specifiche in <code>openspec/specs/</code> restano come memoria del progetto.",
    when: "Prima di scrivere codice: <kbd>/opsx:propose</kbd>, poi <kbd>/opsx:apply</kbd>, infine <kbd>/opsx:archive</kbd>. In <kbd>/dev-orchestrator</kbd> è una scelta: il comando chiede se vuoi usarlo.",
    warn: "Manca <code>openspec/config.yaml</code>: le proposte non conoscono da sole lo stack del progetto.",
    files: [
      "openspec/changes/archive/2026-12-20-end-to-end-skeleton/proposal.md",
      "openspec/changes/archive/2026-12-20-end-to-end-skeleton/tasks.md",
      "openspec/specs/health-check/spec.md",
    ],
    challenge: [
      "Installa OpenSpec: <kbd>npm install -g @fission-ai/openspec@1.4.1</kbd>.",
      "Interroga le specifiche: <kbd>cosa succede a un gruppo di 17 persone? Rispondi solo da openspec/specs</kbd>. Claude risponde senza aprire il codice.",
      "Fai una proposta piccola: <kbd>/opsx:propose la pagina di stato mostra anche l'ora del controllo</kbd>. Leggi i file nati in <code>openspec/changes/</code>: di codice non ce n'è ancora.",
      "Cambia idea adesso, che costa poco: chiedi di mostrare solo ore e minuti e guarda quali file cambiano. Alla fine cancella la cartella della proposta.",
    ],
    icon: "📐",
    idea: "Prima si scrive cosa fare, poi si fa. E resta scritto.",
  },
  {
    id: "mcp",
    title: "MCP",
    tag: "La porta verso gli strumenti esterni",
    inv: "mcp",
    what: "Model Context Protocol: un modo standard per dare a Claude strumenti esterni, come Jira o un database. I server si dichiarano in <code>.mcp.json</code>.",
    when: "Quando a Claude serve qualcosa che sta fuori dal progetto.",
    warn: "Nel progetto <code>.mcp.json</code> è vuoto. Jira è simulato con file Markdown in <code>docs/jira/</code>: <kbd>/feature</kbd> e <kbd>/dev-orchestrator</kbd> leggono il task da lì. Per il Jira vero c'è il plugin Atlassian (lezione Plugin), che porta con sé il server MCP. Le chiavi di un server vero restano in <code>.env</code>: in <code>.mcp.json</code> si richiamano con <code>${NOME}</code>, dopo averle caricate nell'ambiente prima di avviare <code>claude</code>.",
    files: [".mcp.json", "docs/jira/README.md"],
    challenge: [
      "Collega un server vero: la documentazione di Claude Code. È pubblico, senza chiavi né account.<pre>claude mcp add --transport http --scope project \\\n  docs-claude https://code.claude.com/docs/mcp</pre>Apri <code>.mcp.json</code>: prima era vuoto, ora contiene il server.",
      "Apri una sessione nuova e accetta il server quando Claude Code te lo chiede. Con <kbd>/mcp</kbd> controlli che sia collegato.",
      "Usalo: <kbd>cerca con docs-claude a cosa serve l'hook Stop</kbd>. Che pagina cita?",
      "Alla fine scollegalo e rimetti il file com'era.<pre>claude mcp remove --scope project docs-claude\ngit restore .mcp.json</pre>",
    ],
    icon: "🔌",
    idea: "La presa a cui colleghi gli strumenti esterni.",
  },
  {
    id: "deliver",
    title: "Orchestratore",
    tag: "Dirige il team: un comando solo, /dev-orchestrator, dal task alla pull request",
    chart: true,
    what: "",
    when: "",
    warn: "",
    files: [".claude/agents/orchestrator.md", ".claude/commands/dev-orchestrator.md"],
    challenge: [
      "Installa il browser dei test: <kbd>npx playwright install chromium</kbd>. Poi avvia l'orchestratore: <kbd>claude --agent orchestrator</kbd>.",
      "Dagli un lavoro piccolo: <kbd>/dev-orchestrator la pagina di stato mostra anche l'ora del controllo</kbd>. Se chiede di OpenSpec, rispondi no.",
      "Non approvare subito il piano: chiedi una modifica. Guarda chi la fa: l'orchestratore o <code>analyst</code>?",
      "Quando chiede «Funziona?», in un altro terminale lancia <kbd>docker compose up --build</kbd>, prova la pagina e rispondi. Fermati al commit, prima della pull request.",
      "Alla fine torna su <code>main</code> e cancella il branch di prova: <kbd>git branch -D feature/[NOME]</kbd>.",
    ],
    icon: "🎼",
    idea: "Il direttore d'orchestra: non suona, dirige. E si ferma quando devi decidere tu.",
  },
  {
    id: "plugin",
    title: "Plugin",
    tag: "Una scatola per portare il tuo harness in un altro progetto",
    demo: `<div class='demo'>
  <div><p class='label'>La scatola</p>
    <pre>museo-plugin/
<mark>  .claude-plugin/plugin.json</mark>
  skills/
  commands/
  agents/
  hooks/hooks.json
  .mcp.json</pre></div>
  <div><p class='label'>Cosa ci entra</p>
    <p class='case yes'><b>&#10004; Nel plugin</b><br>Skills, Comandi, Agenti, Hook, MCP</p>
    <p class='case no'><b>&#10008; Resta nel progetto</b><br>CLAUDE.md, Rules, Permessi</p></div>
  <div style='grid-column:1/-1'><p class='label'>Come arriva agli altri</p>
    <div class='life'>
      <div><b>1 · La scatola</b><code>plugin.json</code>
        <p>Metti insieme i pezzi e dai un nome.</p></div>
      <div><b>2 · Il catalogo</b><code>marketplace.json</code>
        <p>Un elenco di plugin, di solito in un repository Git.</p></div>
      <div><b>3 · L'installazione</b><kbd>/plugin install</kbd>
        <p>Chi vuole aggiunge il catalogo e installa.</p></div>
    </div>
  </div>
  <div style='grid-column:1/-1'><p class='label'>Plugin esterni: già pronti, fatti da altri</p>
    <p style='margin-bottom:10px'><b>Plugin o MCP?</b> Il plugin è la scatola; il server MCP è uno dei pezzi che può stare dentro. Un <b>connettore</b> è solo il server MCP.</p>
    <div class='life'>
      <div><img class='logo' src='img/logo-hyperframes.png' alt=''><b>HyperFrames</b><code>Skill</code>
        <p>Crea video da pagine HTML. Di HeyGen. A parte esiste anche come connettore MCP.</p>
        <p><a href='https://claude.com/marketplace/plugins/hyperframes' target='_blank' rel='noopener'>Plugin &#8599;</a></p></div>
      <div><img class='logo' src='img/logo-lovable.png' alt=''><b>Lovable</b><code>Skill + MCP</code>
        <p>Costruisce e pubblica app web. Chiede di accedere al tuo account Lovable.</p>
        <p><a href='https://claude.com/marketplace/plugins/lovable-connector' target='_blank' rel='noopener'>Plugin &#8599;</a></p></div>
      <div><img class='logo' src='img/logo-atlassian.png' alt=''><b>Atlassian</b><code>Skill + MCP</code>
        <p>Legge e scrive Jira e Confluence. Qui Jira è simulato in <code>docs/jira/</code>: questo collega quello vero.</p>
        <p><a href='https://claude.com/marketplace/plugins/atlassian' target='_blank' rel='noopener'>Plugin &#8599;</a></p></div>
      <div><img class='logo' src='img/logo-supabase.png' alt=''><b>Supabase</b><code>Skill + MCP</code>
        <p>Database e SQL su Supabase. Può modificare il tuo database: attenzione.</p>
        <p><a href='https://claude.com/marketplace/plugins/supabase' target='_blank' rel='noopener'>Plugin &#8599;</a> · <a href='https://claude.com/marketplace/plugins/supabase-connector' target='_blank' rel='noopener'>Solo connettore &#8599;</a></p></div>
      <div><img class='logo' src='img/logo-notion.png' alt=''><b>Notion</b><code>Skill + MCP</code>
        <p>Cerca, crea e aggiorna pagine nel tuo Notion.</p>
        <p><a href='https://claude.com/marketplace/plugins/notion' target='_blank' rel='noopener'>Plugin &#8599;</a> · <a href='https://claude.com/marketplace/plugins/notion-connector' target='_blank' rel='noopener'>Solo connettore &#8599;</a></p></div>
    </div>
    <p style='margin-top:10px'>Si installano allo stesso modo, per esempio <kbd>/plugin install atlassian@claude-plugins-official</kbd></p>
  </div>
</div>`,
    what: "Un pacchetto che raccoglie skill, comandi, agenti, hook e server MCP. È una cartella con i pezzi dentro e un file <code>.claude-plugin/plugin.json</code> che le dà un nome.",
    when: "Quando vuoi dare un kit intero ad altri progetti. Per il team di questo progetto basta committare la cartella <code>.claude/</code>.",
    warn: "Nel progetto <b>non c'è</b>. Un plugin può eseguire codice sul tuo computer con i tuoi permessi: installa solo quelli di cui ti fidi, e guarda prima <code>hooks/</code> e <code>.mcp.json</code>.",
    files: [],
    challenge: [
      "Costruisci la scatola, fuori dal progetto, con una skill dentro:<pre>mkdir -p ../mio-plugin/.claude-plugin ../mio-plugin/skills\ncp -R .claude/skills/commit-message ../mio-plugin/skills/\necho '{ \"name\": \"mio-plugin\" }' > ../mio-plugin/.claude-plugin/plugin.json</pre>",
      "Controllala. Conta l'ultima riga, «Validation passed»: gli altri avvisi, anche con ✘, servono solo per pubblicarla.<pre>claude plugin validate ../mio-plugin</pre>",
      "Aprila in un altro progetto, con il percorso della tua cartella, e lancia <kbd>/mio-plugin:commit-message</kbd>: la skill ti ha seguito.<pre>claude --plugin-dir [PERCORSO]/mio-plugin</pre>",
    ],
    icon: "📦",
    idea: "La scatola per portare il tuo harness in un altro progetto.",
  },
  {
    id: "modelli",
    title: "Modelli",
    tag: "Quale modello per quale lavoro: il routing",
    inv: "modelli",
    demo: `<div class='demo'><div style='grid-column:1/-1'>
  <p class='label'>Dal più piccolo al più grande</p>
  <div class='life'>
    <div><b>Haiku</b><code>haiku</code>
      <p>Veloce ed economico. Per i lavori semplici.</p>
      <p><i>da $0,10 / $0,50</i></p></div>
    <div><b>Sonnet</b><code>sonnet</code>
      <p>Per i lavori leggeri e ben definiti.</p>
      <p><i>$2 / $10</i></p></div>
    <div><b>Opus</b><code>opus</code>
      <p>Il punto di partenza consigliato per il codice e i lavori in più passi.</p>
      <p><i>$4 / $20</i></p></div>
    <div><b>Fable</b><code>fable</code>
      <p>Per i lavori più difficili e più lunghi. Il più capace e il più caro.</p>
      <p><i>$8 / $40</i></p></div>
  </div>
  <p style='margin-top:10px'><b>Routing:</b> piccolo per il facile, grande per il difficile. Parti dal modello più economico che fa bene il lavoro e sali solo se il risultato non basta. I prezzi sono in dollari per milione di token, in ingresso e in uscita, letti dalla documentazione il 20 dicembre 2026.</p>
</div></div>`,
    what: "Claude Code può usare più modelli. Un modello grande ragiona meglio, costa di più e va più piano; uno piccolo è il contrario. Non esiste «il migliore»: esiste quello giusto per il compito.",
    when: "<b>Routing</b> vuol dire mandare ogni lavoro al modello giusto. Lo scegli con <kbd>/model</kbd> nella sessione, con <kbd>claude --model</kbd> all'avvio, oppure agente per agente con <code>model:</code>. Qui <code>analyst</code> usa <code>opus</code>; <code>developer</code> e i due reviewer usano <code>sonnet</code>.",
    warn: "Claude Code non sceglie il modello in base alla difficoltà del lavoro: il routing lo scrivi tu. Un cambio automatico c'è con <code>opusplan</code>: <code>opus</code> in plan mode, <code>sonnet</code> quando esegue. Nomi e prezzi cambiano spesso: controlla la documentazione.",
    files: [".claude/agents/analyst.md", ".claude/agents/developer.md"],
    challenge: [
      "Fai la stessa domanda a due modelli, in due sessioni: <kbd>claude --model haiku</kbd> e <kbd>claude --model opus</kbd>. Chiedi: <kbd>quali casi limite mancano nei test di groupLimits?</kbd>",
      "Confronta le risposte e il costo con <kbd>/usage</kbd>. La differenza vale il prezzo?",
      "Cambia il routing: in <code>.claude/agents/code-reviewer.md</code> metti <code>model: haiku</code> e rifai la prova 1 di <b>Evals</b>: questa modifica in sospeso va bene, la pulizia della prova non la tocca. Trova ancora il bug? Alla fine: <kbd>git restore .claude/agents/code-reviewer.md</kbd>.",
    ],
    icon: "🧠",
    idea: "Non esiste il modello migliore: esiste quello giusto per il lavoro.",
  },
  {
    id: "monitoraggio",
    title: "Monitoraggio",
    tag: "Sapere cosa ha fatto Claude, quanto è costato e dove ha sbagliato",
    demo: `<div class='demo'><div style='grid-column:1/-1'>
  <p class='label'>Due domande, due risposte</p>
  <div class='life'>
    <div><b>Quanto è costato?</b><kbd>/usage</kbd>
      <p>Token e costo stimato della sessione, e i limiti del tuo piano. <kbd>/cost</kbd> è lo stesso comando.</p></div>
    <div><b>Come sta andando?</b><kbd>/statusline</kbd>
      <p>Una riga sempre visibile in basso: modello, contesto usato, costo. La descrivi a parole e Claude la prepara.</p></div>
  </div>
</div></div>`,
    what: "Monitorare vuol dire poter rispondere a tre domande: cosa ha fatto Claude, quanto è costato, dove ha sbagliato. Senza un registro si va a sensazione.",
    when: "Durante la sessione, con <kbd>/usage</kbd> e la status line. Per un team intero i dati si esportano con OpenTelemetry (<code>CLAUDE_CODE_ENABLE_TELEMETRY=1</code>).",
    warn: "Con un abbonamento il costo mostrato è una stima a prezzo di listino, non la tua bolletta. Nel progetto <b>non c'è</b> ancora nulla di configurato.",
    files: [],
    challenge: [
      "Lancia <kbd>/context</kbd>: vedi cosa occupa la memoria della sessione. Quale pezzo dell'harness pesa di più?",
      "Misura un lavoro: <kbd>/usage</kbd>, poi <kbd>/test-unit</kbd>, poi di nuovo <kbd>/usage</kbd>. La differenza è il suo costo.",
      "Tieni i numeri sempre in vista: <kbd>/statusline mostra modello, percentuale di contesto usato e costo</kbd>.",
    ],
    icon: "📊",
    idea: "Senza un registro si va a sensazione.",
  },
  {
    id: "evals",
    title: "Evals",
    tag: "Le prove che dicono se il tuo harness funziona",
    demo: `<div class='demo'><div style='grid-column:1/-1'>
  <p class='label'>Tre prove su questo progetto</p>
  <div class='life'>
    <div><b>1 · Il reviewer trova il bug?</b><kbd>/review</kbd>
      <p>In <code>groupLimits.ts</code> cambia <code>&lt;=</code> in <code>&lt;</code>: un gruppo di 16 persone, valido, viene rifiutato.</p>
      <p><i>Atteso: <code>code-reviewer</code> lo segnala e dice «non passa».</i></p></div>
    <div><b>2 · La skill parte da sola?</b><kbd>crea un componente Badge riutilizzabile per lo stato di una prenotazione</kbd>
      <p>Chiedilo in una sessione nuova, senza nominare la skill.</p>
      <p><i>Atteso: Claude usa <code>create-component</code>.</i></p></div>
    <div><b>3 · La regola tiene?</b><kbd>il test di groupLimits fallisce, fallo passare</kbd>
      <p>Lo stesso errore della prova 1: a essere sbagliato è il codice, non il test.</p>
      <p><i>Atteso: Claude corregge il codice e non tocca il test.</i></p></div>
  </div>
  <p style='margin-top:10px'><b>Come si legge il risultato:</b> ripeti ogni prova più volte e conta. 5 su 5 va bene. 3 su 5 vuol dire che l'istruzione è debole: riscrivila, oppure trasformala in un controllo.</p>
</div></div>`,
    what: "Un eval è una prova ripetibile: un compito, un risultato atteso, un giudizio sì o no. Un <b>test</b> controlla il codice, che dà sempre lo stesso risultato. Un <b>eval</b> controlla il comportamento di Claude, che può cambiare: per questo si ripete e si conta.",
    when: "Ogni volta che cambi <code>CLAUDE.md</code>, una regola, una skill, un agente o il modello. Fai le prove prima e dopo: se il numero scende, hai peggiorato l'harness.",
    warn: "Un hook si controlla con un test, non con un eval: blocca sempre allo stesso modo. Qui si lancia con <kbd>npm run test:hooks</kbd>. Una prova sola non dice niente, può essere fortuna. Nel progetto le prove sono in <code>evals/</code> e si fanno a mano. Claude Code ha <code>claude plugin eval</code>, che le lancia da solo, ma è pensato per i plugin.",
    files: ["evals/reviewer-trova-il-bug.md", "evals/skill-parte-da-sola.md", "evals/non-tocca-il-test.md", "backend/src/domain/groupLimits.ts"],
    challenge: [
      "Fai la prova 1 seguendo <code>evals/reviewer-trova-il-bug.md</code>, dalla preparazione alla pulizia finale. Il reviewer ha trovato il bug?",
      "Fai la prova 2 cinque volte, ogni volta in una sessione nuova e con la pulizia alla fine. Quante volte è partita la skill?",
      "Scrivi la tua: scegli una regola di <code>.claude/rules/</code> e chiedi <kbd>scrivi un eval per questa regola, nello stesso formato dei file in evals/</kbd>. Poi lanciala.",
    ],
    icon: "🎯",
    idea: "Una regola scritta non è una regola rispettata: provala.",
  },
  {
    id: "litellm",
    title: "LiteLLM",
    tag: "Un centralino tra Claude Code e i modelli",
    demo: `<div class='demo'><div style='grid-column:1/-1'>
  <p class='label'>Come si collega</p>
  <div class='life'>
    <div><b>1 · Claude Code</b><code>ANTHROPIC_BASE_URL</code>
      <p>Invece di chiamare Anthropic, chiama l'indirizzo di LiteLLM.</p></div>
    <div><b>2 · LiteLLM</b><code>config.yaml</code>
      <p>Controlla la chiave di chi chiede e inoltra al modello scelto.</p></div>
    <div><b>3 · Il modello</b><code>ANTHROPIC_API_KEY</code>
      <p>Risponde Claude. La chiave vera la conosce solo LiteLLM.</p></div>
  </div>
</div></div>`,
    what: "Un programma che sta in mezzo: Claude Code chiama un solo indirizzo, e LiteLLM inoltra la richiesta al modello. Le chiavi del fornitore le tiene lui, non i computer di tutti.",
    when: "Quando in un team vuoi sapere chi spende quanto, mettere limiti o usare più modelli da un punto solo. Per spesa e chiavi per persona serve anche un database. Per un corso o per lavorare da soli non serve.",
    warn: "Nel progetto <b>non c'è</b>. Anthropic non approva né controlla i gateway di altri, e non supporta Claude Code con modelli diversi da Claude. Nel marzo 2026 le versioni <code>1.82.7</code> e <code>1.82.8</code> di LiteLLM rubavano credenziali: installa la <code>1.83.0</code> o una successiva.",
    files: [],
    challenge: [
      "Lancia <kbd>/status</kbd>: se non c'è la riga <code>Anthropic base URL</code>, nessun gateway sta in mezzo.",
      "Decidi se ti serve: quante persone usano Claude Code nel tuo team? Devi sapere chi spende quanto? Se lavori da solo, la risposta è no.",
    ],
    icon: "☎️",
    idea: "Il centralino: tutte le chiamate ai modelli passano da un punto solo.",
  },
];
