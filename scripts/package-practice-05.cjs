const { spawnSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { resolve, join } = require('node:path');

function git(args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.status !== 0)
    throw new Error(result.stderr || 'Git command failed');
  return result.stdout;
}
const root = git(['rev-parse', '--show-toplevel']).trim();
const branch = git(['branch', '--show-current']).trim();
if (branch !== 'feat/practice-05-firebase-chat')
  throw new Error('Checkout the TH5 branch before packaging');
if (git(['status', '--porcelain', '--untracked-files=no']).trim())
  throw new Error(
    'Commit tracked source changes before packaging; the ZIP is exported from HEAD',
  );
const files = git(['ls-tree', '-r', '--name-only', '-z', 'HEAD'])
  .split('\0')
  .filter(Boolean)
  .filter(file => {
    const parts = file.split('/');
    const name = parts.at(-1);
    return (
      !file.startsWith('docs/local/') &&
      !parts.some(part =>
        ['node_modules', 'build', 'Pods', '.git'].includes(part),
      ) &&
      name !== '.env' &&
      !name.endsWith('.local.json') &&
      !name.endsWith('.env.local')
    );
  });
const directory = resolve(root, 'build/submissions');
mkdirSync(directory, { recursive: true });
const output = join(directory, 'TH5-source-candidate.zip');
git(['archive', '--format=zip', '--output', output, 'HEAD', '--', ...files]);
console.log(`Source candidate exported: ${output}`);
console.log(
  'Add real Firebase Console screenshots and a two-device video before submission.',
);
