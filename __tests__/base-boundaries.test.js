/* eslint-env node, jest */
const fs = require('node:fs');
const path = require('node:path');

function files(folder) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const name = path.join(folder, entry.name);
    return entry.isDirectory() ? files(name) : /\.tsx?$/.test(name) ? [name] : [];
  });
}

test('the reusable shell, theme and common controls have no EveSense business imports', () => {
  const folders = ['src/components/common', 'src/hooks', 'src/themes', 'src/navigation', 'src/screens/Home', 'src/screens/Details'];
  const selected = folders.flatMap(folder => files(path.join(__dirname, '..', folder)));
  expect(selected.length).toBeGreaterThan(100);
  for (const file of selected) {
    expect(fs.readFileSync(file, 'utf8')).not.toMatch(/@\/(?:services\/evesense|types\/evesense|screens\/EveSense)/);
  }
});
