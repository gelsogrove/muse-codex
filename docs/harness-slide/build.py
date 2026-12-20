"""Builds index.html: an interactive map of the harness, read from the real files.

Run it again after the code changes:  python3 docs/harness-slide/build.py
Only the standard library is needed.
"""
import datetime
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]

ARCHIVE = "openspec/changes/archive/2026-12-20-end-to-end-skeleton"
BACK = "backend/src"
REVIEWER = ".claude/agents/code-reviewer.md"
SECURITY = ".claude/agents/security-reviewer.md"
SETTINGS = ".claude/settings.json"
GUARD = ".claude/hooks/guard-sensitive.sh"
COMPONENT_SKILL = ".claude/skills/create-component/SKILL.md"
TASK = "docs/jira/EPIC01-settings/TASK-EPIC01-TASK01.md"

HELLO = "frontend/src/components/HelloWorld/HelloWorld"

# One lesson per piece of the harness, in teaching order.
# what / when / warn are shown as three cards; do is the exercise.
LESSONS = [
    dict(id="mappa", title="Il quadro", tag="Che cos'è l'harness engineering e come si legge la mappa",
         what="Harness engineering vuol dire progettare tutto ciò che dice a Claude Code come lavorare in questo progetto: <code>CLAUDE.md</code>, la cartella <code>.claude/</code> e <code>.mcp.json</code>. Il software, la prenotazione delle visite di un museo, è il pretesto.",
         when="Ogni pezzo entra in gioco in un momento diverso: <code>CLAUDE.md</code> sempre, gli altri solo quando servono. Sulla mappa, sotto ogni nome, c'è scritto quando.",
         warn="Claude Code non lo scriviamo noi: lo configuriamo. Il lavoro del corso è questo, pezzo per pezzo.",
         do=["Avvia il progetto seguendo <code>docs/setup.md</code>.",
             "Apri Claude Code nella cartella e chiedi: <kbd>spiegami com'è organizzato questo progetto</kbd>",
             "Apri <code>.claude/</code> e ritrova i pezzi della mappa."],
         files=[], slides=[1, 2, 3]),
    dict(id="claudemd", title="CLAUDE.md", tag="Le istruzioni che Claude legge sempre", inv="claudemd",
         what="Un file Markdown nella radice del progetto. Dice cos'è il progetto, lo stack, le regole e quando un lavoro è finito (<i>Definition of done</i>). Fa da indice: i dettagli stanno in <code>.claude/rules/</code>.",
         when="All'inizio di ogni sessione, per intero. Per questo deve restare corto: sotto le 200 righe.",
         warn="È un'istruzione, non un lucchetto: ciò che non deve mai succedere va in permessi e hook. Le preferenze personali stanno in <code>~/.claude/CLAUDE.md</code>, fuori dal repository.",
         do=["Aggiungi una riga a <code>CLAUDE.md</code>, per esempio «rispondi sempre in rima», e apri una nuova sessione: Claude la segue.",
             "Lancia <kbd>/memory</kbd> per vedere quali file di istruzioni sono caricati.",
             "Togli la riga. Poi, per ogni riga rimasta, chiediti: se la cancello Claude sbaglia? Se no, non serve."],
         files=["CLAUDE.md"], slides=[5, 31]),
    dict(id="rules", title="Rules", tag="Le buone pratiche, caricate solo dove servono", inv="rules",
         what="File Markdown in <code>.claude/rules/</code>, uno per argomento. In testa hanno <code>paths:</code>, che dice su quali file valgono.",
         when="Quando Claude lavora su un file che combacia con <code>paths:</code>. La regola del backend non occupa contesto mentre lavori al frontend.",
         warn="Non confonderle con le «Regole generali» scritte dentro <code>CLAUDE.md</code>: quelle valgono sempre e per tutto il progetto. Qui va ciò che vale solo per una parte del codice. Una regola senza <code>paths:</code> viene caricata sempre, come <code>CLAUDE.md</code>.",
         do=["Chiedi a Claude di modificare un file dentro <code>backend/</code>, poi chiedi: <kbd>quali regole stai seguendo?</kbd>",
             "Rifai la stessa domanda dopo aver toccato un file di <code>frontend/</code>.",
             "Scrivi una regola tua: un file, un argomento, <code>paths:</code> in testa."],
         files=[".claude/rules/backend.md", ".claude/rules/frontend.md", ".claude/rules/unit-testing.md"], slides=[5]),
    dict(id="skills", title="Skills", tag="Un metodo scritto una volta e riusato sempre", inv="skills",
         what="Una cartella in <code>.claude/skills/</code> con un file <code>SKILL.md</code>: i passi per fare bene un lavoro che si ripete, come creare un componente.",
         when="All'inizio Claude legge solo <code>name</code> e <code>description</code>. Carica il resto quando la tua richiesta combacia con la descrizione, oppure quando la lanci con <code>/nome</code>.",
         warn="La <code>description</code> decide tutto: se è vaga, la skill non parte. E una skill migliora usandola: la prova su <i>Hello World</i> ha trovato due difetti, poi corretti.",
         do=["Chiedi: <kbd>crea un componente riutilizzabile Button</kbd> e guarda Claude caricare <code>create-component</code> da solo. Se ti chiede dello stile SCSS, rispondi che per ora non serve.",
             "Confronta il risultato con <code>HelloWorld</code>: stessi file, stessi test.",
             "Scrivi la <code>description</code> di una skill tua: cosa fa e quando usarla."],
         files=[COMPONENT_SKILL, ".claude/skills/commit-message/SKILL.md", HELLO + ".tsx", HELLO + ".test.tsx"],
         slides=[20, 21, 22, 23]),
    dict(id="agenti", title="Agenti", tag="Un collega con un compito solo e un contesto suo", inv="agenti",
         what="Un file in <code>.claude/agents/</code>: descrizione, strumenti permessi, modello e istruzioni. Lavora in un contesto separato e restituisce solo il risultato.",
         when="Quando Claude gli delega un lavoro, da solo o perché un comando glielo chiede. Qui <code>/review</code> lancia i due revisori.",
         warn="I due agenti hanno lo strumento <code>Bash</code>: «non modificare i file» è un'istruzione, non un lucchetto. Al primo giro <code>code-reviewer</code> ha bocciato lo scheletro: chi non ha scritto il codice vede di più.",
         do=["Fai una piccola modifica e lancia <kbd>/review</kbd>: leggi i due verdetti.",
             "In <code>security-reviewer.md</code> trova obiettivo, limiti e «fatto quando».",
             "Cambia <code>model:</code> in un agente e rilancia: cambiano costo e qualità."],
         files=[REVIEWER, SECURITY], slides=[6, 12, 8]),
    dict(id="comandi", title="Comandi", tag="Un prompt salvato, che lanci tu con /nome", inv="comandi",
         what="Un file Markdown in <code>.claude/commands/</code>. Il nome del file diventa il comando: <code>verify.md</code> è <code>/verify</code>.",
         when="Solo quando lo scrivi tu. È la differenza con la skill, che Claude può caricare da solo.",
         warn="Comando e skill sono lo stesso meccanismo: un comando è una skill che lanci a mano. Tienilo corto: dice cosa fare, i dettagli stanno nelle regole.",
         do=["Lancia <kbd>/test-unit</kbd>: esegue i test unitari e riporta il risultato vero. Non serve Docker.",
             "Apri <code>test-unit.md</code>: sono due frasi. Poi confrontalo con <code>verify.md</code>, che ne mette in fila cinque.",
             "Scrivi un comando tuo, per esempio <code>/saluta</code>, e lancialo."],
         files=[".claude/commands/test-unit.md", ".claude/commands/verify.md", ".claude/commands/commit.md"], slides=[7, 20]),
    dict(id="permessi", title="Permessi", tag="Cosa Claude può fare senza chiedere, e cosa mai", inv="permessi",
         what="In <code>.claude/settings.json</code>: <code>allow</code> passa senza domande, <code>deny</code> è vietato. Tutto il resto chiede conferma a te.",
         when="A ogni uso di uno strumento, prima che parta. Li applica l'harness, non il modello: valgono anche se Claude «si dimentica».",
         warn="Errore vero nel progetto: <code>Read(./.env.*)</code> blocca anche <code>.env.example</code> e <u>non</u> copre <code>.env</code>. Manca <code>Read(./.env)</code>.",
         do=["Chiedi a Claude di leggere <code>.env.local</code>: viene negato.",
             "Chiedigli di lanciare <code>npm run lint</code>: parte senza chiedere.",
             "Trova in <code>settings.json</code> l'errore descritto qui sopra e correggilo."],
         files=[SETTINGS], slides=[14, 16, 18]),
    dict(id="hook", title="Hook", tag="Uno script che parte da solo a un evento", inv="hook",
         what="Un comando collegato a un evento di Claude Code. Qui, prima di ogni <code>Edit</code> o <code>Write</code> parte <code>guard-sensitive.sh</code>, che blocca i file <code>.env</code>.",
         when="All'evento, sempre, senza che Claude decida. <b>Exit 2 blocca</b> l'azione e il messaggio torna a Claude. Gli hook di Git (Husky) fanno lo stesso mestiere su commit e push.",
         warn="Se manca <code>jq</code> lo script blocca comunque: meglio fermarsi che lasciar passare. Un exit 1 invece non bloccherebbe.",
         do=["Prova lo script a mano (serve <code>jq</code>): stampa il messaggio di blocco e <code>2</code>.<pre>printf '{\"tool_input\":{\"file_path\":\"prova/.env\"}}' | sh .claude/hooks/guard-sensitive.sh; echo $?</pre>",
             "Chiedi a Claude di scrivere in <code>.env</code>: l'hook lo ferma.",
             "Su un tuo branch di prova fai <code>git push</code>: prima partono i test unitari (<code>.husky/pre-push</code>)."],
         files=[SETTINGS, GUARD, ".claude/hooks/README.md", ".husky/pre-commit", ".husky/pre-push"], slides=[15, 17]),
    dict(id="openspec", title="OpenSpec", tag="Prima la specifica, poi il codice", inv="openspec",
         what="Uno strumento a riga di comando. Ogni modifica nasce come proposta, design e lista di task; quando è finita viene archiviata, e le specifiche in <code>openspec/specs/</code> restano come memoria del progetto.",
         when="Prima di scrivere codice: <code>/opsx:propose</code>, poi <code>/opsx:apply</code>, infine <code>/opsx:archive</code>.",
         warn="Manca <code>openspec/config.yaml</code>: le proposte non conoscono da sole lo stack del progetto.",
         do=["Leggi la proposta archiviata del primo task.",
             "Lancia <kbd>/opsx:propose</kbd> con un'idea piccola e leggi cosa crea.",
             "Controlla le specifiche: devono passare tutte.<pre>openspec validate --all --strict</pre>"],
         files=[ARCHIVE + "/proposal.md", ARCHIVE + "/tasks.md", "openspec/specs/health-check/spec.md"], slides=[32, 9]),
    dict(id="mcp", title="MCP", tag="La porta verso gli strumenti esterni", inv="mcp",
         what="Model Context Protocol: un modo standard per dare a Claude strumenti esterni, come Jira o un database. I server si dichiarano in <code>.mcp.json</code>.",
         when="Quando a Claude serve qualcosa che sta fuori dal progetto.",
         warn="Nel progetto <code>.mcp.json</code> è vuoto. Jira è simulato con file Markdown in <code>docs/jira/</code>: <code>/feature</code> e <code>/deliver</code> leggono il task da lì. Le chiavi di un server vero stanno in <code>.env</code>, mai in un file committato.",
         do=["Apri <code>.mcp.json</code>: <code>mcpServers</code> è vuoto, il progetto non collega nessun server.",
             "Apri <code>docs/jira/README.md</code>, scegli un task e fallo pianificare: <kbd>/feature TASK-EPIC02-TASK01</kbd> Claude lo legge dal file, senza MCP."],
         files=[".mcp.json", "docs/jira/README.md", TASK], slides=[25, 26, 27]),
    dict(id="deliver", title="Tutto insieme: /deliver", tag="Un comando che orchestra tutti gli altri pezzi",
         what="<code>/deliver</code> porta un task dal branch alla pull request. Non fa nulla di nuovo: chiama gli altri pezzi nell'ordine giusto.",
         when="Lo lanci tu con l'ID di un task. Si ferma tre volte per te: approvare la proposta, provare a mano, confermare commit e push.",
         warn="È stato eseguito davvero sul primo task. Nelle slide la regista è una skill; qui è un comando, perché la lanci sempre tu.",
         do=["Premi «Avvia» e segui i passi sulla mappa.",
             "Con tutte le modifiche già committate, lancia <kbd>/deliver TASK-EPIC02-TASK01</kbd> e fermati alla proposta: leggila prima di approvare.",
             "A ogni passo, di' quale pezzo della mappa sta lavorando."],
         files=[".claude/commands/deliver.md", ".claude/commands/review.md", ".claude/commands/verify.md", TASK],
         slides=[33, 34, 10]),
    dict(id="fuori", title="Cosa lasciamo fuori", tag="Slide che non riguardano questo progetto, e cosa manca ancora",
         what="Queste slide parlano di cose che il progetto non ha: worktree, un server MCP scritto da noi, un harness scritto a mano, il registro dei costi, LiteLLM, il prompt caching e le skill di esempio dell'appendice.",
         when="Consiglio: toglierle dal corso, o tenerle in fondo come «per approfondire». Il filo del corso è la mappa.",
         warn="Da sistemare nel progetto: <code>Read(./.env)</code> nei permessi, <code>openspec/config.yaml</code>, la skill <code>create-endpoint</code> e i controlli automatici su GitHub (oggi non ce ne sono).",
         do=[], files=[], slides=[13, 28, 30, 35, 38, 39, 46, 47, 49, 50]),
]

# What each step of /deliver does, and which map nodes it lights up.
# The step titles come from deliver.md; this list must have one entry per step.
DELIVER_STEPS = [
    ("Parte da <code>main</code> aggiornato e crea il branch del task.", ["comandi", "codice"]),
    ("Legge il task in <code>docs/jira/</code> e il PRD.", ["comandi", "claudemd"]),
    ("Scrive proposta, design e task con OpenSpec. <b>Si ferma: approvi tu.</b>", ["openspec", "tu"]),
    ("Prima i test, poi il codice. Qui lavorano regole, skill, permessi e hook.", ["rules", "skills", "permessi", "hook", "codice"]),
    ("<code>/verify</code>: build, lint e tutti i test.", ["comandi", "codice"]),
    ("<b>Si ferma: provi tu la funzione.</b>", ["tu"]),
    ("<code>/review</code> lancia i due agenti revisori.", ["comandi", "agenti"]),
    ("Confronta il lavoro con i criteri del task e con la <i>Definition of done</i>.", ["claudemd"]),
    ("Aggiorna <code>docs/</code> e archivia la modifica in OpenSpec.", ["comandi", "openspec"]),
    ("Propone il messaggio e <b>aspetta il tuo sì</b>; poi commit, push e pull request.", ["skills", "tu", "hook", "codice"]),
]


def text(name):
    if Path(name).name.startswith(".env"):
        raise SystemExit(f"Refusing to read a secrets file: {name}")
    return (ROOT / name).read_text(encoding="utf-8")


def front(name):
    """Top-level keys of the frontmatter. Enough for name, description, paths."""
    source = text(name)
    data, key = {}, None
    if not source.startswith("---"):
        return data
    for line in source.split("---", 2)[1].splitlines():
        if line.startswith("  - ") and key:
            data[key].append(line[4:].strip().strip('"'))
        elif line[:1].strip() and ":" in line:
            key, value = line.split(":", 1)
            data[key] = value.strip().strip('"') or []
    return data


def rel(path):
    return str(path.relative_to(ROOT))


def inventory():
    """What the harness really contains, read from the repository."""
    claude = ROOT / ".claude"
    item = lambda name, note, file=None, kind="": dict(name=name, note=note, file=file, kind=kind)
    inv = {
        "claudemd": [
            item("CLAUDE.md", f"{len(text('CLAUDE.md').splitlines())} righe · sempre caricato", "CLAUDE.md"),
            item("~/.claude/CLAUDE.md", "personale · fuori dal repository"),
        ],
        "rules": [item(p.name, "vale su: " + ", ".join(front(rel(p)).get("paths") or ["tutti i file"]), rel(p))
                  for p in sorted((claude / "rules").glob("*.md"))],
        "skills": [item(p.parent.name, front(rel(p)).get("description", ""), rel(p))
                   for p in sorted((claude / "skills").glob("*/SKILL.md"))],
        "agenti": [item(p.stem, f"modello: {front(rel(p)).get('model', 'quello della sessione')} · strumenti: {front(rel(p)).get('tools', 'tutti')}", rel(p))
                   for p in sorted((claude / "agents").glob("*.md"))],
        "comandi": [item("/" + ":".join(p.relative_to(claude / "commands").with_suffix("").parts),
                         front(rel(p)).get("description", ""), rel(p))
                    for p in sorted((claude / "commands").rglob("*.md"))],
        "openspec": [item(p.parent.name, "specifica", rel(p)) for p in sorted((ROOT / "openspec/specs").glob("*/spec.md"))],
    }
    settings = json.loads(text(SETTINGS))
    permissions = settings.get("permissions", {})
    inv["permessi"] = ([item(rule, "passa senza chiedere", SETTINGS, "ok") for rule in permissions.get("allow", [])]
                       + [item(rule, "vietato", SETTINGS, "no") for rule in permissions.get("deny", [])])
    inv["hook"] = []
    for event, entries in settings.get("hooks", {}).items():
        for entry in entries:
            for hook in entry.get("hooks", []):
                script = re.search(r"\.claude/hooks/[\w.-]+", hook.get("command", ""))
                inv["hook"].append(item(f"{event} · {entry.get('matcher', 'tutti')}",
                                        "hook di Claude Code", script.group(0) if script else SETTINGS))
    inv["hook"] += [item(p.name, "hook di Git (Husky)", rel(p))
                    for p in sorted((ROOT / ".husky").glob("*")) if p.is_file()]
    servers = json.loads(text(".mcp.json")).get("mcpServers", {})
    inv["mcp"] = [item(name, "server MCP", ".mcp.json") for name in servers] or [item("nessun server", ".mcp.json è vuoto", ".mcp.json")]
    return inv


def deliver_steps():
    titles = re.findall(r"^\d+\. \*\*(.+?)\.\*\*", text(".claude/commands/deliver.md"), re.M)
    if len(titles) != len(DELIVER_STEPS):
        raise SystemExit(f"deliver.md has {len(titles)} steps, DELIVER_STEPS has {len(DELIVER_STEPS)}: update DELIVER_STEPS.")
    return [dict(title=t, text=x, nodes=n) for t, (x, n) in zip(titles, DELIVER_STEPS)]


def stamp():
    try:
        commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    except OSError:
        commit = ""
    return dict(date=datetime.date.today().strftime("%d/%m/%Y"), commit=commit)


PAGE = r"""<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Corso: Harness engineering</title>
<style>
  :root {
    --bg:#f6f4f8; --card:#fff; --ink:#1d1a26; --soft:#6a6478; --line:#e3deea; --side:#1d1a26;
    --ctx:#6b2fa0; --act:#0f766e; --ctl:#b4441f; --ext:#475569; --gold:#c9962b;
  }
  * { box-sizing:border-box; }
  body { margin:0; font:16px/1.55 system-ui,sans-serif; background:var(--bg); color:var(--ink); display:flex; }
  h1, h2, h3 { font-family:"Iowan Old Style",Georgia,serif; margin:0; }
  code { background:#eee9f4; border-radius:4px; padding:0 4px; font:.9em ui-monospace,monospace; }
  kbd { display:inline-block; background:var(--side); color:#fff; border-radius:6px; padding:1px 9px; font:.88em ui-monospace,monospace; }
  kbd::before { content:"\203A  "; color:var(--gold); }
  button { font:inherit; cursor:pointer; }

  /* sidebar */
  nav { width:250px; flex:none; height:100vh; position:sticky; top:0; overflow-y:auto; background:var(--side); color:#fff; padding:22px 0; display:flex; flex-direction:column; }
  nav h1 { font-size:19px; padding:0 20px; line-height:1.25; }
  nav p { margin:4px 20px 16px; font-size:13px; color:#b9b2c7; }
  nav a { display:flex; gap:10px; align-items:center; padding:7px 20px; color:#ddd7e8; text-decoration:none; font-size:15px; border-left:3px solid transparent; }
  nav a b { width:22px; height:22px; flex:none; border-radius:50%; background:#3a3449; font-size:12px; display:grid; place-items:center; }
  nav a:hover { background:#2a2536; }
  nav a.on { background:#2a2536; color:#fff; border-left-color:var(--gold); }
  nav a.on b { background:var(--gold); color:var(--side); }
  #deck { margin:18px 20px 0; padding:9px 12px; border:0; border-radius:10px; background:var(--gold); color:var(--side); font-weight:700; }
  nav footer { margin-top:auto; padding:18px 20px 0; font-size:12px; color:#b9b2c7; }
  nav footer code { background:#2a2536; color:#fff; display:block; margin-top:6px; padding:5px 7px; overflow-wrap:anywhere; }

  main { flex:1; min-width:0; max-width:1180px; margin:0 auto; padding:22px 28px 70px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:16px; }

  /* map */
  #map { padding:10px 10px 4px; }
  svg { display:block; width:100%; height:auto; }
  .edge { stroke:var(--c); stroke-width:2.5; fill:none; opacity:.45; transition:opacity .3s; }
  .elabel { font:13.5px system-ui,sans-serif; fill:var(--soft); text-anchor:middle; paint-order:stroke; stroke:#fff; stroke-width:5px; }
  .node.center rect { fill:var(--c); } .node.center text { fill:#fff; } .node.center .t { font-size:26px; } .node.center .s { font-size:14px; }
  .node.center.sel rect { stroke:var(--gold); stroke-width:5; }
  .node { cursor:pointer; transition:opacity .3s; }
  .node rect { fill:#fff; stroke:var(--c); stroke-width:2; transition:fill .2s; }
  .node .t { font:600 20px system-ui,sans-serif; fill:var(--c); text-anchor:middle; }
  .node .s { font:13.5px system-ui,sans-serif; fill:var(--soft); text-anchor:middle; }
  .node:hover rect, .node:focus rect { fill:color-mix(in srgb, var(--c) 12%, #fff); }
  .node:focus { outline:none; }
  .node.sel rect, .node.lit rect { fill:var(--c); }
  .node.sel text, .node.lit text { fill:#fff; }
  .node.lit rect { stroke:var(--gold); stroke-width:4; }
  .sim .node:not(.lit), .sim .edge { opacity:.18; }
  .g-ctx { --c:var(--ctx); } .g-act { --c:var(--act); } .g-ctl { --c:var(--ctl); } .g-ext { --c:var(--ext); } .g-who { --c:var(--ink); }
  .legend { display:flex; flex-wrap:wrap; gap:6px 18px; padding:4px 12px 10px; font-size:13px; color:var(--soft); }
  .legend i { display:inline-block; width:11px; height:11px; border-radius:3px; margin-right:6px; background:var(--c); }

  /* lesson */
  .head { display:flex; align-items:flex-end; gap:14px; margin:26px 0 14px; flex-wrap:wrap; }
  .head div { flex:1; min-width:240px; }
  .head h2 { font-size:32px; line-height:1.15; }
  .head p { margin:4px 0 0; color:var(--soft); font-size:17px; }
  .head button { padding:7px 15px; border:1px solid var(--line); border-radius:99px; background:#fff; }
  .head button:disabled { opacity:.35; cursor:default; }
  .three { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:14px; }
  .three .card { padding:16px 18px; }
  .label { font:700 12px system-ui,sans-serif; letter-spacing:.06em; text-transform:uppercase; color:var(--c, var(--soft)); margin:0 0 6px; }
  .three p:last-child { margin:0; }
  h3 { font-size:21px; margin:30px 0 10px; }
  h3 small { font:400 14px system-ui,sans-serif; color:var(--soft); margin-left:8px; }

  .inv { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:10px; }
  .inv button { text-align:left; padding:10px 13px; border:1px solid var(--line); border-radius:12px; background:#fff; color:inherit; }
  .inv button:not(:disabled):hover { border-color:var(--ctx); }
  .inv button:disabled { cursor:default; color:inherit; }
  .inv b { display:block; font:600 14px ui-monospace,monospace; overflow-wrap:anywhere; }
  .inv span { font-size:13px; color:var(--soft); display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
  .inv .ok b { color:#1d6b43; } .inv .no b { color:#a32b2b; }

  ol.do { margin:0; padding:0; list-style:none; counter-reset:d; }
  ol.do li { counter-increment:d; position:relative; padding:10px 14px 10px 52px; border-bottom:1px solid var(--line); }
  ol.do li:last-child { border:0; }
  ol.do li::before { content:counter(d); position:absolute; left:14px; top:10px; width:26px; height:26px; border-radius:50%; background:var(--gold); color:var(--side); font-weight:700; display:grid; place-items:center; font-size:14px; }
  ol.do pre { margin:8px 0 2px; padding:9px 12px; border-radius:8px; background:var(--side); color:#fff; font:13px/1.5 ui-monospace,monospace; overflow-x:auto; }

  .tabs { display:flex; flex-wrap:wrap; gap:6px; padding:10px; border-bottom:1px solid var(--line); }
  .tabs button { padding:4px 11px; border:1px solid var(--line); border-radius:99px; background:#fff; font:13px ui-monospace,monospace; }
  .tabs button.on { background:var(--side); color:#fff; border-color:var(--side); }
  pre.code { margin:0; padding:12px 0; max-height:520px; overflow:auto; background:#211d2b; color:#ece8f3; font:13px/1.5 ui-monospace,monospace; border-radius:0 0 15px 15px; counter-reset:l; }
  pre.code span { display:block; padding:0 14px; white-space:pre; }
  pre.code span::before { counter-increment:l; content:counter(l); display:inline-block; width:3ch; margin-right:14px; text-align:right; color:#857c98; }

  .slides { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:10px; }
  .slides a { display:block; border:1px solid var(--line); border-radius:10px; overflow:hidden; background:#fff; color:var(--soft); font-size:12px; text-decoration:none; text-align:center; }
  .slides img { display:block; width:100%; }

  /* /deliver stepper */
  #sim { padding:14px 16px; margin-top:14px; }
  .steps { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
  .steps button { padding:5px 11px; border:1px solid var(--line); border-radius:99px; background:#fff; font-size:13px; }
  .steps button.on { background:var(--gold); border-color:var(--gold); color:var(--side); font-weight:700; }
  .steps .play { background:var(--side); color:#fff; border-color:var(--side); padding:5px 16px; }
  #simtext { margin:12px 0 0; font-size:17px; min-height:1.6em; }

  #box { position:fixed; inset:0; z-index:9; background:rgba(20,17,28,.93); display:flex; align-items:center; justify-content:center; gap:14px; padding:20px; }
  #box[hidden] { display:none; }
  #box img { max-width:calc(100% - 140px); max-height:92vh; border-radius:10px; }
  #box button { width:52px; height:52px; flex:none; border:0; border-radius:50%; background:#fff; font-size:22px; }
  #box button:disabled { opacity:.25; cursor:default; }
  #box .x { position:absolute; top:16px; right:16px; }
  #box p { position:absolute; bottom:8px; left:0; right:0; margin:0; text-align:center; color:#fff; font-size:14px; }

  @media (max-width:900px) {
    body { display:block; }
    nav { width:auto; height:auto; position:static; padding:14px 0; }
    nav footer { display:none; }
    main { padding:14px; }
    .head h2 { font-size:26px; }
  }
</style>
</head>
<body>
<nav>
  <h1>Harness engineering</h1>
  <p>Il corso, sul codice vero di muse-codex</p>
  <div id="menu"></div>
  <button id="deck">&#9654; Presentazione dalla slide 1</button>
  <footer>Letto dal codice il <span id="date"></span><span id="commit"></span>. Per aggiornare:<code>python3 docs/harness-slide/build.py</code></footer>
</nav>
<main>
  <div id="map" class="card">
    <p class="label" style="padding:10px 12px 0">L'harness del progetto</p>
    <div id="svg"></div>
    <p style="margin:4px 12px 10px;font-size:14px;color:var(--soft)">Al centro c'è <b>CLAUDE.md</b>: Claude lo legge sempre. Da lì si diramano gli altri pezzi, e sotto ogni nome c'è scritto quando entra in gioco. Clicca un pezzo per aprire la lezione.</p>
    <div class="legend">
      <span class="g-ctx"><i></i>Contesto: cosa sa Claude</span>
      <span class="g-act"><i></i>Azione: chi fa il lavoro</span>
      <span class="g-ctl"><i></i>Controllo: cosa non può succedere</span>
      <span class="g-ext"><i></i>Intorno al progetto</span>
    </div>
  </div>
  <div id="sim" class="card" hidden></div>
  <div class="head">
    <div><h2 id="title"></h2><p id="tag"></p></div>
    <button id="prev">&larr; Indietro</button>
    <button id="next">Avanti &rarr;</button>
  </div>
  <div class="three">
    <div class="card g-ctx"><p class="label">Cos'è</p><p id="what"></p></div>
    <div class="card g-act"><p class="label">Quando entra in gioco</p><p id="when"></p></div>
    <div class="card g-ctl"><p class="label">Attenzione</p><p id="warn"></p></div>
  </div>
  <div id="rest"></div>
</main>
<div id="box" hidden>
  <button id="bprev" aria-label="Slide precedente">&larr;</button>
  <img id="bimg" alt="">
  <button id="bnext" aria-label="Slide successiva">&rarr;</button>
  <button class="x" id="bclose" aria-label="Chiudi">&times;</button>
  <p id="bcount"></p>
</div>
<script>
const D = __DATA__;
const L = D.lessons;
const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---- map: CLAUDE.md in the middle, every other piece branches from it ----
// l = lesson opened by the node
const CENTER = { id: "claudemd", l: "claudemd", g: "ctx", x: 505, y: 235, w: 250, h: 104, t: "CLAUDE.md", s: "letto sempre: è l'indice di tutto" };
const NODES = [
  { id: "rules", l: "rules", g: "ctx", t: "Rules", s: "secondo il file toccato" },
  { id: "skills", l: "skills", g: "ctx", t: "Skills", s: "quando serve un metodo" },
  { id: "comandi", l: "comandi", g: "act", t: "Comandi", s: "li lanci tu con /nome" },
  { id: "agenti", l: "agenti", g: "act", t: "Agenti", s: "un altro Claude al lavoro" },
  { id: "permessi", l: "permessi", g: "ctl", t: "Permessi", s: "cosa può fare e cosa mai" },
  { id: "hook", l: "hook", g: "ctl", t: "Hook", s: "controlli automatici, anche di Git" },
  { id: "openspec", l: "openspec", g: "ext", t: "OpenSpec", s: "la specifica, prima del codice" },
  { id: "mcp", l: "mcp", g: "ext", t: "MCP", s: "strumenti fuori dal progetto" },
].map((n, i) => ({ ...n, x: i < 4 ? 135 : 875, y: 55 + (i % 4) * 120, w: 250, h: 70 }));
const box = (n) =>
  '<g class="node g-' + n.g + (n === CENTER ? " center" : "") + '" id="n-' + n.id + '" data-l="' + n.l + '" tabindex="0" role="button" aria-label="' + n.t + '">' +
  '<rect x="' + (n.x - n.w / 2) + '" y="' + (n.y - n.h / 2) + '" width="' + n.w + '" height="' + n.h + '" rx="16"/>' +
  '<text class="t" x="' + n.x + '" y="' + (n.y - 3) + '">' + n.t + "</text>" +
  '<text class="s" x="' + n.x + '" y="' + (n.y + 19) + '">' + n.s + "</text></g>";
$("svg").innerHTML =
  '<svg viewBox="0 0 1010 470" role="img" aria-label="CLAUDE.md al centro e gli altri pezzi intorno">' +
  NODES.map((n) => {
    const side = n.x < CENTER.x ? 1 : -1, x1 = CENTER.x - side * CENTER.w / 2, x2 = n.x + side * n.w / 2, mid = (x1 + x2) / 2;
    return '<path class="edge g-' + n.g + '" d="M' + x1 + " " + CENTER.y + "C" + mid + " " + CENTER.y + " " + mid + " " + n.y + " " + x2 + " " + n.y + '"/>';
  }).join("") + NODES.map(box).join("") + box(CENTER) + "</svg>";
const svg = $("svg").firstChild;
document.querySelectorAll(".node").forEach((g) => {
  g.onclick = () => { location.hash = g.dataset.l; };
  g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); g.onclick(); } };
});

// ---- /deliver simulation ----
let timer = null;
function step(i) {
  svg.classList.add("sim");
  const s = D.deliver[i];
  document.querySelectorAll(".node").forEach((g) => g.classList.toggle("lit", s.nodes.includes(g.id.slice(2))));
  document.querySelectorAll(".steps [data-i]").forEach((b) => b.classList.toggle("on", +b.dataset.i === i));
  $("simtext").innerHTML = "<b>" + i + ". " + esc(s.title) + "</b> &mdash; " + s.text;
}
function stop() {
  clearInterval(timer); timer = null;
  const play = document.querySelector(".play"); if (play) play.textContent = "\u25B6 Avvia";
}
function clearSim() { stop(); svg.classList.remove("sim"); document.querySelectorAll(".lit").forEach((g) => g.classList.remove("lit")); }
function buildSim() {
  $("sim").innerHTML = '<p class="label">Cosa succede quando lanci /deliver</p><div class="steps"><button class="play">\u25B6 Avvia</button>' +
    D.deliver.map((s, i) => '<button data-i="' + i + '">' + i + ". " + esc(s.title) + "</button>").join("") +
    '</div><p id="simtext">Premi Avvia, oppure un passo: sulla mappa si accendono i pezzi che lavorano.</p>';
  document.querySelectorAll(".steps [data-i]").forEach((b) => { b.onclick = () => { stop(); step(+b.dataset.i); }; });
  document.querySelector(".play").onclick = (e) => {
    if (timer) return stop();
    let i = 0; step(0); e.target.textContent = "\u25A0 Ferma";
    timer = setInterval(() => { i += 1; if (i >= D.deliver.length) return stop(); step(i); }, 2600);
  };
}

// ---- lessons ----
$("date").textContent = D.stamp.date;
$("commit").textContent = D.stamp.commit ? " (commit " + D.stamp.commit + ")" : "";
$("menu").innerHTML = L.map((l, i) => '<a href="#' + l.id + '" id="m-' + l.id + '"><b>' + (i + 1) + "</b>" + l.title + "</a>").join("");

let cur = 0;
function showFile(name) {
  const tabs = [...document.querySelectorAll(".tabs button")];
  if (!tabs.some((b) => b.dataset.f === name)) {
    $("tabs").insertAdjacentHTML("beforeend", '<button data-f="' + name + '">' + esc(name) + "</button>");
    $("tabs").lastChild.onclick = () => showFile(name);
  }
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.f === name));
  $("code").innerHTML = D.files[name].replace(/\n$/, "").split("\n").map((l) => "<span>" + (esc(l) || " ") + "</span>").join("");
  $("code").scrollTop = 0;
}
function show() {
  cur = Math.max(0, L.findIndex((l) => l.id === location.hash.slice(1)));
  const l = L[cur], inv = D.inv[l.inv] || [];
  clearSim(); slide(-1);
  $("title").textContent = l.title; $("tag").textContent = l.tag;
  $("what").innerHTML = l.what; $("when").innerHTML = l.when; $("warn").innerHTML = l.warn;
  document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("on", a.id === "m-" + l.id));
  document.querySelectorAll(".node").forEach((g) => g.classList.toggle("sel", g.dataset.l === l.id && l.id !== "mappa"));
  $("sim").hidden = l.id !== "deliver";
  if (l.id === "deliver") buildSim();
  const files = l.files.length || inv.some((x) => x.file);
  $("rest").innerHTML =
    (inv.length ? "<h3>Nel progetto<small>" + inv.length + " · letti dal repository, clicca per aprire il file</small></h3><div class='inv'>" +
      inv.map((x) => '<button class="' + x.kind + '"' + (x.file ? ' data-f="' + x.file + '"' : " disabled") + "><b>" + esc(x.name) + "</b><span>" + esc(x.note) + "</span></button>").join("") + "</div>" : "") +
    (l.do.length ? "<h3>Prova tu</h3><ol class='do card'>" + l.do.map((d) => "<li>" + d + "</li>").join("") + "</ol>" : "") +
    (files ? "<h3>I file veri</h3><div class='card'><div class='tabs' id='tabs'>" +
      l.files.map((f) => '<button data-f="' + f + '">' + esc(f) + "</button>").join("") + "</div><pre class='code' id='code'></pre></div>" : "") +
    (l.slides.length ? "<h3>Slide collegate<small>clicca per ingrandire, poi frecce per andare avanti</small></h3><div class='slides'>" +
      l.slides.map((n) => { const src = "img/s" + String(n).padStart(2, "0") + ".jpg"; return '<a href="' + src + '" data-n="' + n + '"><img loading="lazy" src="' + src + '" alt="Slide ' + n + '">Slide ' + n + "</a>"; }).join("") + "</div>" : "");
  document.querySelectorAll("[data-f]").forEach((b) => { b.onclick = () => { showFile(b.dataset.f); if (b.closest(".inv")) $("tabs").scrollIntoView({ behavior: "smooth", block: "nearest" }); }; });
  document.querySelectorAll(".slides a").forEach((a, i) => { a.onclick = (e) => { e.preventDefault(); slide(i, false); }; });
  if (files) showFile(l.files[0] || inv.find((x) => x.file).file);
  $("prev").disabled = cur === 0; $("next").disabled = cur === L.length - 1;
  window.scrollTo(0, 0);
}
// ---- slide viewer ----
// list = the slides being shown: those of the lesson, or the whole deck
let at = -1, list = [];
function slide(i, all) {
  if (i >= 0 && all !== undefined) list = all ? Array.from({ length: D.total }, (_, n) => n + 1) : L[cur].slides;
  at = i;
  $("box").hidden = i < 0;
  if (i < 0) return;
  $("bimg").src = "img/s" + String(list[i]).padStart(2, "0") + ".jpg";
  $("bimg").alt = "Slide " + list[i];
  $("bcount").textContent = "Slide " + list[i] + " \u00B7 " + (i + 1) + " di " + list.length;
  $("bprev").disabled = i === 0; $("bnext").disabled = i === list.length - 1;
}
const move = (d) => { if (list[at + d]) slide(at + d); };
$("deck").onclick = () => slide(0, true);
$("bprev").onclick = () => move(-1); $("bnext").onclick = () => move(1); $("bclose").onclick = () => slide(-1);
$("box").onclick = (e) => { if (e.target.id === "box") slide(-1); };

const go = (d) => { const l = L[cur + d]; if (l) location.hash = l.id; };
$("prev").onclick = () => go(-1); $("next").onclick = () => go(1);
addEventListener("keydown", (e) => {
  const open = at >= 0;
  if (e.key === "Escape") slide(-1);
  if (e.key === "ArrowRight") open ? move(1) : go(1);
  if (e.key === "ArrowLeft") open ? move(-1) : go(-1);
});
addEventListener("hashchange", show);
show();
</script>
</body>
</html>
"""


def main():
    inv = inventory()
    names = {f for lesson in LESSONS for f in lesson["files"]} | {x["file"] for items in inv.values() for x in items if x["file"]}
    total = len(list((HERE / "img").glob("s*.jpg")))
    data = dict(total=total, lessons=LESSONS, inv=inv, deliver=deliver_steps(), stamp=stamp(),
                files={name: text(name) for name in sorted(names)})
    # "</" must not appear inside <script>: it could close the tag early.
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    (HERE / "index.html").write_text(PAGE.replace("__DATA__", payload), encoding="utf-8")
    missing = [n for n in range(1, total + 1) if not (HERE / "img" / f"s{n:02d}.jpg").exists()]
    print(f"index.html: {len(LESSONS)} lessons, {len(names)} files read, {total} slides, missing images: {missing or 'none'}")


if __name__ == "__main__":
    main()
