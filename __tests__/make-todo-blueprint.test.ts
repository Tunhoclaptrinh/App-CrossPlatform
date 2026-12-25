import { classifyCloudResponse } from '@/services/evesense/deliveryStatus';
import blueprintJson from '../docs/eveSense/make/viec_can_lam_hoi_lai.json';

type Mod = { id: number; module: string; mapper?: Record<string, unknown> | null; filter?: { name: string }; routes?: { flow: Mod[] }[]; onerror?: Mod[] };
const flow = (blueprintJson as unknown as { flow: Mod[] }).flow;
const all = (list: Mod[]): Mod[] => list.flatMap(m => [m, ...all(m.onerror ?? []), ...(m.routes ?? []).flatMap(r => all(r.flow))]);
const mods = all(flow);
const byId = (id: number) => mods.find(m => m.id === id)!;
const body = (id: number) => JSON.parse(String(byId(id).mapper!.body)
  .split('{{1.eventId}}').join('evt').replace(/\{\{\d+\.json\}\}/g, '[]').replace(/\{\{[^}]*\}\}/g, '1'));

test('a to-do without a time asks back; a complete one is saved; failures answer ERROR', () => {
  expect(new Set(mods.map(m => m.id)).size).toBe(mods.length);
  expect(classifyCloudResponse(body(12), 'evt')).toBe('review_required');
  expect((body(12).fieldSchema as { key: string; required?: boolean }[]).filter(f => f.required).map(f => f.key)).toEqual(['task', 'when']);
  expect(byId(13).mapper!.sheetId).toBe('Việc cần làm');
  expect(classifyCloudResponse(body(16), 'evt')).toBe('completed');
  for (const id of [5, 6, 13]) expect(classifyCloudResponse(body(byId(id).onerror![0].id), 'evt')).toBe('remote_error');
});

test('the AI request is strict JSON for gpt-4o-mini', () => {
  const req = JSON.parse(String(byId(5).mapper!.data).replace('{{21.json}}', '""').replace('{{22.json}}', '""'));
  expect(req.model).toBe('gpt-4o-mini');
  expect(req.response_format.json_schema.schema.properties.missing.items.enum).toEqual(['task', 'when']);
});

test('a correction finds the row by its event id (column G) and updates it', () => {
  expect(byId(24).module).toBe('google-sheets:filterRows');
  expect(JSON.stringify(byId(24).mapper)).toContain('"a":"G","b":"{{1.data.correctionOf}}"');
  expect(byId(25).mapper).toMatchObject({ sheetId: 'Việc cần làm', rowNumber: '{{24.`__ROW_NUMBER__`}}' });
  expect((byId(25).mapper!.values as Record<string, string>)['6']).toBe('{{1.data.correctionOf}}');
  expect(classifyCloudResponse(body(29), 'evt')).toBe('completed');
  expect(JSON.stringify(byId(5).mapper)).toContain('correction: true');
});
