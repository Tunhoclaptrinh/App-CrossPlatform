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
  expect(byId(30).filter?.name).toBe('Đủ thông tin');
  expect(byId(13).filter?.name).toBe('Khoản mới');
  expect(classifyCloudResponse(body(16), 'evt-1')).toBe('completed');
  // The confirmation is written by the AI in the note's language; the sheet keeps the computed share.
  expect(String(byId(16).mapper!.body)).toContain('"aiReply": {{23.json}}');
  expect(byId(23).mapper).toMatchObject({ object: '{{6.aiReply}}' });
  expect(JSON.stringify(byId(13).mapper)).toContain('round(6.fields.total / 6.fields.people_count)');
});

test('questions and confirmations follow the language of the note', () => {
  expect(JSON.stringify(byId(5).mapper)).toContain('ngôn ngữ của ghi chú');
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
    .replace('{{21.json}}', '"lau 600k"')
    .replace('{{22.json}}', '"{}"');
  const req = JSON.parse(data);
  expect(req.model).toBe('gpt-4o-mini');
  expect(req.response_format.json_schema.strict).toBe(true);
  expect(req.messages[0].content).toContain('DỮ LIỆU');
  expect(String(byId(22).mapper!.object)).toContain('{{4.json}}');
  expect(String(byId(6).mapper!.json)).toBe('{{5.data.choices[1].message.content}}');
});

test('the strict schema lists every property as required', () => {
  const data = String(byId(5).mapper!.data).replace('{{21.json}}', '""').replace('{{22.json}}', '""');
  const walk = (node: { type?: unknown; properties?: Record<string, unknown>; required?: string[]; additionalProperties?: boolean }) => {
    if (!node.properties) return;
    expect(node.additionalProperties).toBe(false);
    expect([...(node.required ?? [])].sort()).toEqual(Object.keys(node.properties).sort());
    Object.values(node.properties).forEach(child => walk(child as typeof node));
  };
  walk(JSON.parse(data).response_format.json_schema.schema);
});

test('a correction updates the row of the entry it fixes instead of adding one', () => {
  const search = byId(24);
  expect(search.module).toBe('google-sheets:filterRows');
  expect(search.filter?.name).toBe('Sửa khoản trước');
  // Column I holds the event id ("Mã sự kiện").
  expect(JSON.stringify(search.mapper)).toContain('"a":"I","b":"{{1.data.correctionOf}}"');
  const update = byId(25);
  expect(update.module).toBe('google-sheets:updateRow');
  expect(update.mapper).toMatchObject({ sheetId: 'Chia tiền', rowNumber: '{{24.`__ROW_NUMBER__`}}' });
  // The row keeps the original event id, so a second correction finds it again.
  expect((update.mapper!.values as Record<string, string>)['8']).toBe('{{1.data.correctionOf}}');
  expect(JSON.stringify(update.mapper)).toContain('round(6.fields.total / 6.fields.people_count)');
  expect(update.onerror).toHaveLength(1);
  expect(classifyCloudResponse(body(update.onerror![0].id), 'evt-1')).toBe('remote_error');
  expect(classifyCloudResponse(body(29), 'evt-1')).toBe('completed');
  expect(String(byId(29).mapper!.body)).toContain('"aiReply": {{28.json}}');
});

test('a plain new entry never takes the correction route, and the reverse', () => {
  expect(JSON.stringify(byId(13).filter)).toContain('{{1.data.correctionOf}}');
  expect(JSON.stringify(byId(13).filter)).toContain('notexist');
  expect(JSON.stringify(byId(24).filter)).not.toContain('notexist');
});

test('the AI asks "total or each?" when unclear and reads a correction from the history', () => {
  const prompt = JSON.stringify(byId(5).mapper);
  expect(prompt).toContain('là tổng cả nhóm hay của mỗi người');
  expect(prompt).toContain('correction: true');
  expect(prompt).toContain('Đã sửa:');
});
