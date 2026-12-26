/**
 * The end-to-end stack: same docker-compose.yml as development, with its own
 * project name, hence its own containers and database volume, and its own ports.
 * `test:e2e` in package.json deletes that volume before every run: not a
 * `pretest:e2e` script, which npm skips silently with `ignore-scripts`.
 */
export const COMPOSE_PROJECT = 'museo-codex-e2e';

export const PORTS = {
  WEB_HOST_PORT: '5174',
  API_HOST_PORT: '3001',
  MAIL_HOST_PORT: '8026',
  // 0: Docker picks a free port. The tests do not use it, and a fixed one could be taken.
  DB_HOST_PORT: '0',
};
