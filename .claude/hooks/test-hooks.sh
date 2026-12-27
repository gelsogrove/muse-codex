#!/bin/sh
# Tests of the hooks that need no Git state: npm run test:hooks
# Each case gives a script what it would get at work and checks the exit code.
# For a hook it is the JSON of Claude Code: 2 blocks the tool call, 0 lets it through.

cd "$(dirname "$0")" || exit 1
failed=0

# check <script> <expected exit code> <name of the case> <input>
check() {
  printf '%s' "$4" | sh "./$1" >/dev/null 2>&1
  got=$?
  if [ "$got" != "$2" ]; then
    echo "FAIL $1: $3 (exit $got, expected $2)"
    failed=1
  fi
}

bash_call() {
  printf '{"tool_name":"Bash","tool_input":{"command":"%s","description":"%s"}}' "$1" "${2:-A command}"
}

file_call() {
  printf '{"tool_name":"Write","tool_input":{"file_path":"%s"}}' "$1"
}

# guard-env.sh: the files of secrets, named
check guard-env.sh 2 'reads the secrets' "$(bash_call 'cat .env')"
check guard-env.sh 2 'reads a variant' "$(bash_call 'grep KEY ./.env.local')"
check guard-env.sh 2 'reads every variant' "$(bash_call 'cat .env*')"
check guard-env.sh 2 'reads them in a folder' "$(bash_call 'cat backend/.env')"
check guard-env.sh 2 'reads them in capitals' "$(bash_call 'cat .ENV')"
check guard-env.sh 2 'reads a file that ends as they do' "$(bash_call 'cat backend/prod.env')"
check guard-env.sh 2 'reads a file named after a variable, in a folder' "$(bash_call 'cat backend/meta.env')"
check guard-env.sh 2 'reads a file that ends as a variable does' "$(bash_call 'cat prod.process.env')"
check guard-env.sh 2 'names them at the start of a line' "$(bash_call 'cat README.md\n.env')"
check guard-env.sh 2 'names them between quotes' "$(bash_call 'cat \".env\"')"
check guard-env.sh 2 'names them with a backslash inside' "$(bash_call 'cat .en\\v')"
check guard-env.sh 2 'writes them from the template' "$(bash_call 'cp .env.example .env')"
check guard-env.sh 2 'names them in the description only' "$(bash_call 'ls' 'Look at .env')"
check guard-env.sh 0 'reads the template' "$(bash_call 'cat .env.example')"
check guard-env.sh 0 'reads a variable of the process' "$(bash_call 'node -p process.env.HOME')"
check guard-env.sh 0 'reads a variable of the process, on a new line' "$(bash_call 'node -e \"1\nprocess.env.HOME\"')"
check guard-env.sh 0 'searches the code for the variables of the process' "$(bash_call 'grep -n process\\.env backend/src')"
check guard-env.sh 0 'searches the code for the variables of the page' "$(bash_call 'grep -n import\\.meta\\.env frontend/src/main.tsx')"
check guard-env.sh 0 'reads a file with a similar name' "$(bash_call 'cat e2e/environment.ts')"
check guard-env.sh 0 'runs this very hook' "$(bash_call 'sh .claude/hooks/guard-env.sh')"
check guard-env.sh 0 'runs an ordinary command' "$(bash_call 'npm run build')"

# guard-env.sh: the files of secrets, read without naming them
check guard-env.sh 2 'searches the whole project' "$(bash_call 'grep -rn KEY .')"
check guard-env.sh 2 'searches the whole project, written another way' "$(bash_call 'grep -R --include=*.ts KEY ./')"
check guard-env.sh 2 'searches the whole project after another command' "$(bash_call 'npm run build && egrep --recursive KEY . | head')"
check guard-env.sh 0 'searches one folder' "$(bash_call 'grep -rn KEY docs/jira')"
check guard-env.sh 0 'searches one folder, then lists the root on a new line' "$(bash_call 'grep -rn KEY docs\nls .')"
check guard-env.sh 0 'searches a folder whose name starts with a dot' "$(bash_call 'grep -rn KEY .claude/commands')"
check guard-env.sh 0 'searches one file' "$(bash_call 'grep -n KEY .gitignore')"
check guard-env.sh 0 'searches the files Git tracks' "$(bash_call 'git grep -n KEY .')"

# guard-env.sh: known limits, written in README.md
check guard-env.sh 0 'reads them through a pattern' "$(bash_call 'cat .e*')"
check guard-env.sh 0 'reads a file named exactly as the variable of a process' "$(bash_call 'cat process.env')"
check guard-env.sh 0 'searches the whole project for one text or another' "$(bash_call 'grep -rnE KEY|TOKEN .')"
check guard-env.sh 0 'searches the whole project without naming a folder' "$(bash_call 'grep -rn KEY')"

# guard-sensitive.sh
check guard-sensitive.sh 2 'the secrets' "$(file_call '/project/.env')"
check guard-sensitive.sh 2 'a variant of the secrets' "$(file_call '/project/.env.local')"
check guard-sensitive.sh 2 'the instructions of the project' "$(file_call '/project/CLAUDE.md')"
check guard-sensitive.sh 2 'the instructions, in lower case and in a folder' "$(file_call '/project/docs/claude.md')"
check guard-sensitive.sh 2 'no path at all' '{"tool_input":{}}'
check guard-sensitive.sh 0 'the template' "$(file_call '/project/.env.example')"
check guard-sensitive.sh 0 'an ordinary file' "$(file_call '/project/README.md')"

# needs-specs.sh: 0 asks for the specs, 1 does not
check needs-specs.sh 0 'code without specs' 'backend/src/domain/bookings.ts
docs/prd/requisiti.md'
check needs-specs.sh 0 'a page without specs' 'frontend/src/pages/booking/SlotList.tsx'
check needs-specs.sh 0 'a migration without specs' 'backend/migrations/2027-01-01-something.sql'
check needs-specs.sh 0 'a style without specs' 'frontend/src/pages/booking/SlotList.module.scss'
check needs-specs.sh 0 'code with a name with accents' 'backend/src/domain/città.ts'
check needs-specs.sh 1 'code with its spec' 'backend/src/domain/bookings.ts
openspec/specs/slot-capacity/spec.md'
check needs-specs.sh 1 'tests only' 'backend/src/domain/bookings.test.ts
frontend/src/pages/booking/BookingFlow.test.tsx
e2e/narrow-screen.spec.ts'
check needs-specs.sh 1 'documents and harness only' 'docs/prd/requisiti.md
.claude/commands/verify.md
README.md'
check needs-specs.sh 1 'nothing changed' ''

[ "$failed" = 0 ] && echo 'hooks: every case passes'
exit "$failed"
