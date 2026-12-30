// One entry point for Chrome and Edge Playwright tests.

import { bin, localBin, runOrExit } from './lib/cli.mjs';

const USAGE = `usage: yarn e2e [--edge] [--headed | --ui | --debug] [--no-build] [playwright test args]

  (default)   Chrome, headless — what CI runs
  --edge      Microsoft Edge (same dist/ build as Chrome)

  --headed    real browser window, one worker
  --ui        Playwright UI mode
  --debug     Playwright inspector, one worker
  --no-build  skip the rebuild (dist must already be current)
`;

const OWN_FLAGS = ['--edge', '--no-build'];
const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
  process.stdout.write(USAGE);
  process.exit(0);
}

const browser = args.includes('--edge') ? 'edge' : 'chrome';

const run = (command, commandArgs) =>
  runOrExit(command, commandArgs, { STYLEBOT_BROWSER: browser });

if (!args.includes('--no-build')) {
  run(bin('yarn'), ['build']);
}

const playwrightArgs = args.filter(arg => !OWN_FLAGS.includes(arg));
// --debug already implies a single worker; --headed doesn't, and four windows
// opening at once is not what anyone asking for a headed run wants.
if (args.includes('--headed')) {
  playwrightArgs.push('--workers=1');
}

run(localBin('playwright'), ['test', ...playwrightArgs]);
