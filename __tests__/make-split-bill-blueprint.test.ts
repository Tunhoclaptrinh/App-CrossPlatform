import { classifyCloudResponse } from '@/services/evesense/deliveryStatus';
import blueprintJson from '../docs/eveSense/make/chia_tien_nhom_hoi_lai.json';

type Mod = {
  id: number;
  module: string;
  mapper?: Record<string, unknown> | null;
  filter?: { name: string };
  routes?: { flow: Mod[] }[];
  onerror?: Mod[];
};

const blueprint = blueprintJson as unknown as { flow: Mod[] };

function all(flow: Mod[]): Mod[] {
  return flow.flatMap(m => [m, ...all(m.onerror ?? []), ...(m.routes ?? []).flatMap(r => all(r.flow))]);
}
const mods = all(blueprint.flow);
const byId = (id: number) => mods.find(m => m.id === id)!;

// Stand-ins for the Make mappings so each reply body can be parsed like the app would.
const SAMPLE: Record<string, string> = {
  '{{1.eventId}}': 'evt-1',
  '{{8.json}}': '"Ai đã trả và chia mấy người?"',
  '{{9.json}}': '["Tôi trả, chia 4"]',
  '{{10.json}}': '["payer","people_count"]',
  '{{11.json}}': '{"total":600000,"payer":null}',
  '{{15.json}}': '{"total":600000,"payer":"Tôi","people_count":4}',
};
function body(id: number): Record<string, unknown> {
  let text = String(byId(id).mapper!.body);
  for (const [k, v] of Object.entries(SAMPLE)) text = text.split(k).join(v);
  text = text.replace(/\{\{[^}]*\}\}/g, '1');
  return JSON.parse(text);
}

test('ids are unique and every module is a known Make module', () => {
  expect(new Set(mods.map(m => m.id)).size).toBe(mods.length);
  for (const m of mods) {
    expect(m.module).toMatch(/^(gateway|builtin|json|http|google-sheets):/);
  }
});

test('missing information asks back with a form the app can show', () => {
  const reply = body(12);
  expect(classifyCloudResponse(reply, 'evt-1')).toBe('review_required');
  expect(reply.missing).toEqual(['payer', 'people_count']);
  expect(reply.suggestions).toEqual(['Tôi trả, chia 4']);
  const keys = (reply.fieldSchema as { key: string; required?: boolean }[]).filter(f => f.required).map(f => f.key);
  expect(keys).toEqual(['total', 'payer', 'people_count']);
  expect(byId(8).filter?.name).toBe('Còn thiếu thông tin');
});

test('a saved row is reported as done', () => {
  expect(byId(13).filter?.name).toBe('Đủ thông tin');
  expect(classifyCloudResponse(body(16), 'evt-1')).toBe('completed');
  expect(String(byId(16).mapper!.body)).toContain('formatNumber(6.fields.total; 0; ","; ".")');
});

test('AI, parse and sheet failures all answer ERROR instead of hanging', () => {
  for (const id of [5, 6, 13]) {
    const handler = byId(id).onerror ?? [];
    expect(handler).toHaveLength(1);
    expect(classifyCloudResponse(body(handler[0].id), 'evt-1')).toBe('remote_error');
  }
});

test('every reply to a real capture echoes the eventId', () => {
  const replies = mods.filter(m => m.module === 'gateway:WebhookRespond');
  for (const m of replies) {
    const text = String(m.mapper!.body);
    if (text.includes('INVALID_EVENT') || text.includes('chia-tien-nhom')) continue;
    expect(text).toContain('"eventId": "{{1.eventId}}"');
  }
});

test('the AI request is valid JSON and sends confirmed fields', () => {
  const data = String(byId(5).mapper!.data)
    .replace('{{3.json}}', '[{"text":"lau 600k"}]')
    .replace('{{base64(4.json)}}', 'e30=');
  const req = JSON.parse(data);
  expect(req.generationConfig.responseMimeType).toBe('application/json');
  expect(req.contents[1].parts[1].inlineData.mimeType).toBe('text/plain');
  expect(req.systemInstruction.parts[0].text).toContain('DỮ LIỆU');
});
