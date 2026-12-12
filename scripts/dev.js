/**
 * Development runner: starts the static server and rebuilds the Tailwind CSS
 * whenever a page or script changes.
 *
 * Run with: npm run dev
 */
const { spawn } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const tailwindCli = path.join(ROOT, 'node_modules', 'tailwindcss', 'lib', 'cli.js');

const children = [
  spawn(process.execPath, [path.join(ROOT, 'scripts', 'serve.js')], {
    cwd: ROOT,
    stdio: 'inherit',
  }),
  spawn(
    process.execPath,
    [tailwindCli, '-i', './src/input.css', '-o', './assets/css/site.css', '--watch'],
    { cwd: ROOT, stdio: 'inherit' }
  ),
];

function shutdown() {
  children.forEach((child) => {
    if (!child.killed) child.kill();
  });
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
