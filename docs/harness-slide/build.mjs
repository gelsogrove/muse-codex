// Builds index.html: an interactive map of the harness, read from the real files.
//
// Serve the course and rebuild it at every change of the files it shows (http://localhost:8765):
//     npm run course
// Build it once, without a server:
//     node docs/harness-slide/build.mjs
// Only Node and Git are needed. The page is page.html, the texts of the lessons are in lessons.mjs.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LESSONS } from './lessons.mjs';

const SELF = fileURLToPath(import.meta.url);
const HERE = dirname(SELF);
const ROOT = resolve(HERE, '../..');
const SETTINGS = '.claude/settings.json';

function text(name) {
  if (basename(name).startsWith('.env')) throw new Error(`Refusing to read a secrets file: ${name}`);
  return readFileSync(join(ROOT, name), 'utf8');
}

const unquote = (value) => value.trim().replace(/^"+|"+$/g, '');

// Top-level keys of the frontmatter. Enough for name, description, paths.
function front(name) {
  const source = text(name);
  const data = {};
  if (!source.startsWith('---')) return data;
  let key = null;
  for (const line of source.split('---')[1].split(/\r?\n/)) {
    if (line.startsWith('  - ') && key) {
      data[key].push(unquote(line.slice(4)));
    } else if (line.slice(0, 1).trim() && line.includes(':')) {
      const colon = line.indexOf(':');
      key = line.slice(0, colon);
      data[key] = unquote(line.slice(colon + 1)) || [];
    }
  }
  return data;
}

// Only files known to Git enter the page: a personal rule or command must not be published by mistake.
const tracked = new Set(execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0'));

// Every tracked file under a folder, as paths relative to the root, in the order of the path parts.
function files(dir, test, deep = false) {
  const found = [];
  const walk = (current) => {
    for (const entry of readdirSync(join(ROOT, current), { withFileTypes: true })) {
      const path = `${current}/${entry.name}`;
      if (entry.isDirectory() && deep) walk(path);
      else if (entry.isFile() && tracked.has(path) && test(entry.name)) found.push(path);
    }
  };
  if (existsSync(join(ROOT, dir))) walk(dir);
  return found.sort((a, b) => (a.split('/').join('\0') < b.split('/').join('\0') ? -1 : 1));
}

const item = (name, note, file = null, kind = '') => ({ name, note, file, kind });
const stem = (path) => basename(path).replace(/\.[^.]+$/, '');

// What the harness really contains, read from the repository.
function inventory() {
  const agents = files('.claude/agents', (name) => name.endsWith('.md'));
  const inv = {
    rules: files('.claude/rules', (name) => name.endsWith('.md')).map((path) =>
      item(basename(path), 'vale su: ' + ((front(path).paths || []).length ? front(path).paths : ['tutti i file']).join(', '), path)),
    skills: readdirSync(join(ROOT, '.claude/skills'))
      .sort()
      .filter((dir) => tracked.has(`.claude/skills/${dir}/SKILL.md`) && existsSync(join(ROOT, `.claude/skills/${dir}/SKILL.md`)))
      .map((dir) => item(dir, front(`.claude/skills/${dir}/SKILL.md`).description ?? '', `.claude/skills/${dir}/SKILL.md`)),
    agenti: agents
      .filter((path) => stem(path) !== 'orchestrator') // it has its own lesson
      .map((path) => item(stem(path), `modello: ${front(path).model ?? 'quello della sessione'} · strumenti: ${front(path).tools ?? 'tutti'}`, path)),
    modelli: agents.map((path) => item(stem(path), 'modello: ' + (front(path).model ?? 'quello della sessione'), path)),
    comandi: files('.claude/commands', (name) => name.endsWith('.md'), true).map((path) =>
      item('/' + path.slice('.claude/commands/'.length, -'.md'.length).split('/').join(':'), front(path).description ?? '', path)),
  };
  const settings = JSON.parse(text(SETTINGS));
  const permissions = settings.permissions ?? {};
  inv.permessi = [
    ...(permissions.allow ?? []).map((rule) => item(rule, 'passa senza chiedere', SETTINGS, 'ok')),
    ...(permissions.deny ?? []).map((rule) => item(rule, 'vietato', SETTINGS, 'no')),
  ];
  inv.hook = [];
  for (const [event, entries] of Object.entries(settings.hooks ?? {})) {
    for (const entry of entries) {
      for (const hook of entry.hooks ?? []) {
        const script = /\.claude\/hooks\/[\w.-]+/.exec(hook.command ?? '');
        inv.hook.push(item(`${event} · ${entry.matcher ?? 'tutti'}`, 'hook di Claude Code', script ? script[0] : SETTINGS));
      }
    }
  }
  inv.hook.push(...files('.husky', () => true).map((path) => item(basename(path), 'hook di Git (Husky)', path)));
  const servers = Object.keys(JSON.parse(text('.mcp.json')).mcpServers ?? {});
  inv.mcp = servers.length ? servers.map((name) => item(name, 'server MCP', '.mcp.json')) : [item('nessun server', '.mcp.json è vuoto', '.mcp.json')];
  return inv;
}

function build() {
  const inv = inventory();
  const names = new Set([...LESSONS.flatMap((lesson) => lesson.files), ...Object.values(inv).flat().map((x) => x.file).filter(Boolean)]);
  const data = { lessons: LESSONS, inv, files: Object.fromEntries([...names].sort().map((name) => [name, text(name)])) };
  // "</" must not appear inside <script>: it could close the tag early.
  const payload = JSON.stringify(data).replaceAll('</', '<\\/');
  // a function, so that a "$" in the payload is not read as a pattern
  const page = readFileSync(join(HERE, 'page.html'), 'utf8').replace('__DATA__', () => payload);
  const out = join(HERE, 'index.html');
  // write only real changes: the open page reloads when the file date moves
  if (!existsSync(out) || readFileSync(out, 'utf8') !== page) writeFileSync(out, page);
  console.log(`index.html: ${LESSONS.length} lessons, ${names.size} files read`);
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

// Rebuild every two seconds, in a new process each time, so that edits to the scripts count too.
function keepFresh() {
  let lastError = '';
  const rebuild = () =>
    execFile(process.execPath, [SELF], (error, _output, stderr) => {
      const message = error ? stderr : '';
      if (message && message !== lastError) console.log(message); // the last good page stays online
      lastError = message;
      setTimeout(rebuild, 2000);
    });
  rebuild();
}

function serve(port = 8765) {
  const server = createServer((request, response) => {
    let file;
    try {
      const { pathname } = new URL(request.url, 'http://localhost');
      file = resolve(HERE, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
    } catch {
      response.writeHead(400).end(); // malformed address
      return;
    }
    // only the files of this folder are served
    if (!file.startsWith(HERE + sep) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    // the page asks for the date of its own file every few seconds, with HEAD, and reloads when it moves
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Last-Modified': statSync(file).mtime.toUTCString() });
    response.end(readFileSync(file));
  });
  server.on('error', (error) => {
    console.error(`Port ${port} is not available (${error.message}): the course may be running already on http://localhost:${port}`);
    process.exit(1);
  });
  server.listen(port, '127.0.0.1', () => {
    keepFresh();
    console.log(`Course on http://localhost:${port}`);
  });
}

// Built before serving: Git does not track the page, so a new copy of the project has none.
build();
if (process.argv.includes('--serve')) serve();
