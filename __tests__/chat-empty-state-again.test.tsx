import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { EmptyState } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/EmptyState';
import type { SavedCapture } from '@/services/evesense/captureDrafts';

const styles = new Proxy({}, { get: (_t, key) => (key === 'accent' ? '#000' : {}) }) as never;
const sent = (id: string, intent: SavedCapture['intent'], note: string): SavedCapture => ({
  id, status: 'sent', intent, note, fields: {}, pinned: false, updatedAt: '2026-12-01T00:00:00.000Z',
});

test('"again" chips lead with the task name, and skip it for unclassified captures', async () => {
  await i18n.changeLanguage('vi');
  let view!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    view = TestRenderer.create(
      <EmptyState styles={styles} entries={[sent('a', 'expense', 'ăn trưa 90k'), sent('b', 'auto', 'ghi chú tự do')]}
        onTile={jest.fn()} onResume={jest.fn()} onReuse={jest.fn()} />,
    );
  });
  const out = JSON.stringify(view.toJSON());
  expect(out).toContain('Chi tiêu · ăn trưa 90k');
  expect(out).toContain('ghi chú tự do');
  expect(out).not.toContain('Chưa phân loại · ');
});
