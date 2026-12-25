/**
 * Translation integrity: en.json and vi.json describe the same screens, with the
 * same placeholders, and every key the source code asks for exists in both.
 */
import i18n from '@/i18n';
import en from '@/i18n/locales/en.json';
import vi from '@/i18n/locales/vi.json';

// No Node typings in this project: describe the few fs/path calls used here.
type Entry = { name: string; isDirectory(): boolean };
const fs: { readdirSync(dir: string, options: { withFileTypes: true }): Entry[]; readFileSync(file: string, encoding: 'utf8'): string } = require('fs');
const path: { join(...parts: string[]): string; relative(from: string, to: string): string } = require('path');

type Tree = { [key: string]: string | Tree };
type Flat = Record<string, string>;

const ROOT = (globalThis as unknown as { process: { cwd(): string } }).process.cwd();
const SRC = path.join(ROOT, 'src');
/** Namespaces src/i18n/index.ts also spreads at the root, so `t('cancel')` resolves `common.cancel`. */
const ROOT_SPREAD = ['common', 'home', 'details', 'validation', 'network', 'dialogs'];
const PLURAL = /_(zero|one|two|few|many|other)$/;

// Missing today: literal keys used in src/ that neither locale defines.
// `evesense.clearSearch` renders as the raw key; the other two fall back to an inline
// Vietnamese default even when the app is in English.
// Keys used in code but missing from both locales. Keep empty: add the key instead.
const MISSING_KEYS: Record<string, string> = {};
// Blank on purpose today: TemplateFlow reads each template's `rule` with
// defaultValue '' and drops it when empty, so these are placeholders for future text.
const INTENTIONALLY_EMPTY = /^evesense\.templates\.[a-z_]+\.rule$/;

function flatten(tree: Tree, prefix = '', out: Flat = {}): Flat {
  for (const [key, value] of Object.entries(tree)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[full] = value;
    else flatten(value, full, out);
  }
  return out;
}

const EN = flatten(en as Tree);
const VI = flatten(vi as Tree);
const LOCALES = { en: EN, vi: VI } as const;
const base = (key: string) => key.replace(PLURAL, '');
const placeholders = (text: string) =>
  [...new Set([...text.matchAll(/\{\{\s*([^}\s,]+)[^}]*\}\}/g)].map(match => match[1]))].sort();

/** A key resolves when it, a plural form of it, or its root-spread alias exists. */
function resolves(flat: Flat, key: string): boolean {
  return [key, ...ROOT_SPREAD.map(ns => `${ns}.${key}`)].some(
    candidate => candidate in flat || `${candidate}_other` in flat || `${candidate}_one` in flat,
  );
}

function subtree(tree: Tree, dotted: string): Tree | string | undefined {
  let node: Tree | string | undefined = tree;
  for (const part of dotted.split('.').filter(Boolean)) {
    if (!node || typeof node === 'string') return undefined;
    node = node[part];
  }
  return node;
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(full, out);
    else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

/** Literal keys and the static prefixes of runtime-built keys, with the first file using each. */
function scanSource() {
  const literal = new Map<string, string>();
  const prefixes = new Map<string, string>();
  for (const file of sourceFiles(SRC)) {
    const code = fs.readFileSync(file, 'utf8');
    const where = path.relative(ROOT, file);
    for (const match of code.matchAll(/\b(?:i18n\.)?t\(\s*(['"])([^'"\n]+)\1/g)) {
      if (!literal.has(match[2])) literal.set(match[2], where);
    }
    for (const match of code.matchAll(/\b(?:i18n\.)?t\(\s*`([^`]*)`/g)) {
      const raw = match[1];
      const hole = raw.indexOf('${');
      if (hole < 0) {
        if (!literal.has(raw)) literal.set(raw, where);
      } else if (!prefixes.has(raw.slice(0, hole))) {
        prefixes.set(raw.slice(0, hole), where);
      }
    }
  }
  return { literal, prefixes };
}

const scan = scanSource();

describe('locale files', () => {
  test('both locales are non-trivial and contain only strings', () => {
    expect(Object.keys(EN).length).toBeGreaterThan(1000);
    expect(Object.keys(VI).length).toBeGreaterThan(1000);
    // flatten() only keeps strings; anything else (numbers, arrays) would vanish from this count.
    const leaves = (tree: unknown): number =>
      tree && typeof tree === 'object' ? Object.values(tree).reduce<number>((sum, value) => sum + leaves(value), 0) : 1;
    expect(leaves(en)).toBe(Object.keys(EN).length);
    expect(leaves(vi)).toBe(Object.keys(VI).length);
  });

  test('en and vi have the same keys once plural suffixes are folded', () => {
    const enKeys = new Set(Object.keys(EN).map(base));
    const viKeys = new Set(Object.keys(VI).map(base));
    const onlyEn = [...enKeys].filter(key => !viKeys.has(key));
    const onlyVi = [...viKeys].filter(key => !enKeys.has(key));
    expect({ onlyEn, onlyVi }).toEqual({ onlyEn: [], onlyVi: [] });
  });

  test('raw key differences are only plural forms Vietnamese does not need', () => {
    const onlyEn = Object.keys(EN).filter(key => !(key in VI));
    const onlyVi = Object.keys(VI).filter(key => !(key in EN));
    // Vietnamese has a single plural category, so `x` or `x_other` in vi covers en's `x_one`/`x_other`.
    expect(onlyEn.filter(key => !PLURAL.test(key))).toEqual([]);
    expect(onlyEn.filter(key => !(base(key) in VI) && !(`${base(key)}_other` in VI))).toEqual([]);
    expect(onlyVi.filter(key => !Object.keys(EN).some(other => base(other) === key))).toEqual([]);
  });

  test.each(Object.entries(LOCALES))('%s has no empty strings outside the known blanks', (_name, flat) => {
    const empty = Object.keys(flat).filter(key => !flat[key].trim());
    expect(empty.filter(key => !INTENTIONALLY_EMPTY.test(key))).toEqual([]);
    // The known blanks are blank in both languages, not just one.
    expect(empty.filter(key => INTENTIONALLY_EMPTY.test(key) && (EN[key] ?? '').trim() !== (VI[key] ?? '').trim())).toEqual([]);
  });

  test('every {{placeholder}} exists in the other language for the same key', () => {
    const mismatches = Object.keys(EN)
      .filter(key => key in VI)
      .map(key => ({ key, en: placeholders(EN[key]), vi: placeholders(VI[key]) }))
      .filter(entry => entry.en.join() !== entry.vi.join());
    expect(mismatches).toEqual([]);
  });

  test('folded plural keys keep the same placeholders as their vi counterpart', () => {
    const mismatches = Object.keys(EN)
      .filter(key => PLURAL.test(key) && !(key in VI))
      .map(key => ({ key, en: placeholders(EN[key]), vi: placeholders(VI[`${base(key)}_other`] ?? VI[base(key)] ?? '') }))
      .filter(entry => entry.en.join() !== entry.vi.join());
    expect(mismatches).toEqual([]);
  });

  test('every English plural has both _one and _other, and both use {{count}}', () => {
    const plural = Object.keys(EN).filter(key => PLURAL.test(key));
    expect(plural.length).toBeGreaterThan(0);
    const incomplete = [...new Set(plural.map(base))].filter(key => !(`${key}_one` in EN) || !(`${key}_other` in EN));
    expect(incomplete).toEqual([]);
    expect(plural.filter(key => !placeholders(EN[key]).includes('count'))).toEqual([]);
  });

  test('i18next picks the right plural form in each language', async () => {
    const t = (lng: string, key: string, count: number) => i18n.getFixedT(lng)(key, { count });
    expect(t('en', 'evesense.archive.filesTitle', 1)).toBe('Evidence · 1 file');
    expect(t('en', 'evesense.archive.filesTitle', 3)).toBe('Evidence · 3 files');
    expect(t('en', 'evesense.settings.connectionsCount', 1)).toBe(EN['evesense.settings.connectionsCount_one'].replace('{{count}}', '1'));
    // vi only defines the plain key; it must not fall back to English.
    expect(t('vi', 'evesense.settings.connectionsCount', 2)).toBe(VI['evesense.settings.connectionsCount'].replace('{{count}}', '2'));
  });
});

describe('keys used in src/', () => {
  test('the scan finds the literal t() and i18n.t() calls', () => {
    expect(scan.literal.size).toBeGreaterThan(300);
    expect(scan.prefixes.size).toBeGreaterThan(20);
    expect(scan.literal.has('evesense.activity.title')).toBe(true);
  });

  test.each(Object.entries(LOCALES))('every literal key resolves in %s (except the listed gaps)', (_name, flat) => {
    const missing = [...scan.literal.keys()]
      .filter(key => !resolves(flat, key))
      .map(key => `${key} (${scan.literal.get(key)})`)
      .sort();
    const known = Object.entries(MISSING_KEYS).map(([key, file]) => `${key} (${file})`).sort();
    expect(missing).toEqual(known);
  });

  test('the listed gaps are still used and still missing, so the list cannot go stale', () => {
    for (const [key, file] of Object.entries(MISSING_KEYS)) {
      expect(scan.literal.get(key)).toBe(file);
      expect(resolves(EN, key)).toBe(false);
      expect(resolves(VI, key)).toBe(false);
    }
  });

  test('every runtime-built key has its static prefix in both locales', () => {
    const problems: string[] = [];
    for (const [prefix, file] of scan.prefixes) {
      for (const [name, tree] of [['en', en], ['vi', vi]] as const) {
        const dot = prefix.lastIndexOf('.');
        const parent = subtree(tree as Tree, prefix.slice(0, dot));
        // `a.b.` must be an object; `a.b.run` (e.g. `runtime${Kind}`) needs a sibling key starting with `run`.
        const ok = prefix.endsWith('.')
          ? typeof parent === 'object'
          : typeof parent === 'object' && Object.keys(parent).some(key => key.startsWith(prefix.slice(dot + 1)));
        if (!ok) problems.push(`${name}: ${prefix} (${file})`);
      }
    }
    expect(problems).toEqual([]);
  });
});
