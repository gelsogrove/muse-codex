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
      "Scarica il progetto: <a href='https://github.com/gelsogrove/muse-codex.git' target='_blank' rel='noopener'>https://github.com/gelsogrove/muse-codex.git</a><pre>git clone https://github.com/gelsogrove/muse-codex.git\ncd muse-codex</pre>",
      "Installa le dipendenze. Serve Node.js 22.13 o successivo.<pre>npm install</pre>",
      "Prepara l'ambiente: copia il file d'esempio, che ha valori fittizi.<pre>cp .env.example .env</pre>",
      "Avvia i servizi e apri <a href='http://localhost:5173/stato' target='_blank' rel='noopener'>http://localhost:5173/stato</a>: la pagina mostra <code>ok</code>.<pre>docker compose up --build</pre>",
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
  <p class='label'>Le schermate generate dal PRD</p>
  <p>I disegni di visitatore, operatore e amministratore sono dentro un artifact di Claude.</p>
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
        "<div class='c3 recap'><div><span>👤</span><b>Visitatore</b></div><div><span>🗂️</span><b>Amministratore</b></div><div><span>📱</span><b>Operatore</b></div></div>",
      ],
      [
        "i file",
        "<div class='life'><div><b>La sintesi</b><code>prd.md</code></div><div><b>Chi la usa</b><code>ruoli.md</code></div><div><b>Cosa c'è e cosa no</b><code>obiettivi.md</code></div><div><b>Le parole</b><code>glossario.md</code></div><div><b>Cosa succede</b><code>flussi.md</code></div><div><b>Le regole</b><code>requisiti.md</code></div></div>",
      ],
      [
        "le schermate",
        "<div class='defslide'><div><p class='deftext'>I disegni sono dentro un artifact di Claude.</p>" + CANVAS + "</div></div>",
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
      "Chiedigli di aggiungere qualcosa: <kbd>aggiungi ai requisiti che il visitatore può cambiare la lingua dell'interfaccia</kbd>. Il PRD dice che quella lingua non si sceglie a mano: guarda come reagisce Claude.",
      "Chiedi all'artifact, il canvas con i disegni delle schermate: <kbd>aggiungi alle schermate il selettore della lingua dell'interfaccia</kbd>. Il PRD decide, il disegno lo segue.",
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
    <p>Flusso di lavoro<small>✋ = aspetta il tuo ok</small></p><pre>Analisi → Piano ✋ → Codice con i test (TDD per la logica) → e2e → Review → Pull request</pre>
    <p>Quando è finito?</p><pre>✓ build   ✓ lint   ✓ test   ✓ copertura 80%
✓ review  ✓ sicurezza  ✓ documentazione  ✓ pull request</pre>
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
      "Apri <code>CLAUDE.md</code> e aggiungi, tra le regole generali, una riga che chiede a Claude di salutarti sempre per nome. Al posto di <code>[IL TUO NOME]</code> scrivi il tuo.<pre>- Saluta sempre l'utente per nome all'inizio di ogni risposta: si chiama [IL TUO NOME].</pre>",
      "Riparti pulito con <kbd>/clear</kbd>, o apri una sessione nuova: il file si rilegge all'avvio.",
      "Scrivi un messaggio qualsiasi, poi un altro: Claude ti saluta per nome ogni volta. È la prova che <code>CLAUDE.md</code> è caricato correttamente.",
      "Lancia <kbd>/memory</kbd>: vedi quali file di istruzioni sono caricati e cosa hai in memoria, e decidi quali istruzioni potresti mettere a livello utente (globale).",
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
      "Fatti aiutare da Claude a capire come migliorare le regole di <b>backend</b>.",
      "Chiedi la cosa vietata. Scrivi a Claude e vediamo come reagisce: <kbd>dentro HealthPage.tsx chiama fetch direttamente</kbd>",
      "Chiedi a Claude se vede delle regole che vanno in conflitto tra di loro.",
    ],
    files: [
      ".claude/rules/backend.md",
      ".claude/rules/frontend.md",
      ".claude/rules/unit-testing.md",
      ".claude/rules/e2e-testing.md",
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
    warn: "La <code>description</code> decide tutto: se è vaga, la skill non parte. E una skill migliora usandola: la prova su <i>Hello World</i> ha trovato due difetti, poi corretti.",
    files: [
      ".claude/skills/create-component/SKILL.md",
      ".claude/skills/commit-message/SKILL.md",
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
    when: "Quando Claude gli delega un lavoro, da solo o perché un comando glielo chiede. Qui <kbd>/review</kbd> lancia i due reviewer, e <code>analyst</code> e <code>developer</code> fanno l'analisi e lo sviluppo.",
    warn: "Ogni agente sceglie il suo modello con <code>model:</code>. I due reviewer hanno lo strumento <code>Bash</code>: «non modificare i file» è un'istruzione, non un lucchetto. Al primo giro <code>code-reviewer</code> ha bocciato lo scheletro: chi non ha scritto il codice vede di più.",
    files: [".claude/agents/code-reviewer.md", ".claude/agents/security-reviewer.md"],
    icon: "🤖",
    idea: "Un collega a cui passi un lavoro: ha una mente a parte e torna con il risultato.",
  },
  {
    id: "comandi",
    title: "Comandi",
    tag: "Un prompt salvato, che lanci tu con /nome",
    inv: "comandi",
    what: "Un file Markdown in <code>.claude/commands/</code>. Il nome del file diventa il comando: <code>verify.md</code> è <kbd>/verify</kbd>.",
    when: "Solo quando lo scrivi tu. È la differenza con la skill, che Claude può caricare da solo.",
    warn: "Comando e skill sono lo stesso meccanismo: un comando è una skill che lanci a mano. Tienilo corto: dice cosa fare, i dettagli stanno nelle regole.",
    tip: [
      [
        "🎨",
        "<kbd>/design-sync</kbd> è un comando di Claude: pubblica il design system React del progetto, da Storybook o da un pacchetto, in un artifact «Design System» su claude.ai, così i disegni usano i componenti veri. Va dal codice ai disegni, e qui non l'abbiamo ancora usato.",
      ],
    ],
    files: [".claude/commands/test-unit.md", ".claude/commands/verify.md", ".claude/commands/commit.md"],
    icon: "⌨️",
    idea: "Un tasto che premi tu: scrivi /nome e parte.",
  },
  {
    id: "permessi",
    title: "Permessi",
    tag: "Cosa Claude può fare senza chiedere, e cosa mai",
    inv: "permessi",
    what: "In <code>.claude/settings.json</code>: <code>allow</code> passa senza domande, <code>deny</code> è vietato. Tutto il resto chiede conferma a te. Permessi e hook insieme sono i <b>guard</b> del progetto: controlli automatici che fermano un'azione prima che parta.",
    when: "A ogni uso di uno strumento, prima che parta. Li applica l'harness, non il modello: valgono anche se Claude «si dimentica».",
    warn: "Errore vero nel progetto: <code>Read(./.env.*)</code> blocca anche <code>.env.example</code>, che ha solo nomi e valori fittizi. Claude non può né leggerlo né aggiornarlo, anche se l'hook lo permette.",
    tip: ["Chiedi a Claude di leggere <code>.env.local</code>: viene negato. Chiedigli di lanciare <kbd>npm run lint</kbd>: parte senza chiedere."],
    files: [".claude/settings.json"],
    icon: "🔐",
    idea: "Il lucchetto: cosa può fare senza chiedere, e cosa mai.",
  },
  {
    id: "hook",
    title: "Hook",
    tag: "Uno script che parte da solo a un evento",
    inv: "hook",
    what: "Un comando collegato a un evento di Claude Code. Qui, prima di ogni <code>Edit</code> o <code>Write</code> parte <code>guard-sensitive.sh</code>, che blocca le modifiche ai file <code>.env</code> e a <code>CLAUDE.md</code>. Prima di ogni <code>Bash</code> parte <code>guard-pr.sh</code>, che ferma una pull request aperta senza review.",
    when: "All'evento, sempre, senza che Claude decida. <b>Exit 2 blocca</b> l'azione e il messaggio torna a Claude. Gli hook di Git (Husky) fanno lo stesso mestiere su commit e push.",
    warn: "Se manca <code>jq</code> lo script blocca comunque: meglio fermarsi che lasciar passare. Un exit 1 invece non bloccherebbe.",
    tip: ["Chiedi a Claude di scrivere in <code>.env</code>: l'hook lo ferma."],
    files: [
      ".claude/settings.json",
      ".claude/hooks/guard-sensitive.sh",
      ".claude/hooks/guard-pr.sh",
      ".claude/hooks/README.md",
      ".husky/pre-commit",
      ".husky/pre-push",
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
      <p><i><code>specs/</code> descrive sempre il sistema com'è oggi.</i></p></div>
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
    warn: "Nel progetto <code>.mcp.json</code> è vuoto. Jira è simulato con file Markdown in <code>docs/jira/</code>: <kbd>/feature</kbd> e <kbd>/dev-orchestrator</kbd> leggono il task da lì. Per il Jira vero c'è il plugin Atlassian (lezione Plugin), che porta con sé il server MCP. Le chiavi di un server vero stanno in <code>.env</code>, mai in un file committato.",
    files: [".mcp.json", "docs/jira/README.md"],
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
    icon: "📊",
    idea: "Senza un registro si va a sensazione.",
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
    icon: "☎️",
    idea: "Il centralino: tutte le chiamate ai modelli passano da un punto solo.",
  },
];
