import type {
  AutomationConnection,
  EvidenceArchiveEntry,
  QuickTask,
} from '@/types/evesense';
import type {
  DispatchResult,
  DispatchTaskPayload,
} from '@/services/evesense/dispatcher';
import {
  dispatchWithArchive,
  readEvidenceReceipt,
} from '@/services/evesense/archiveDispatch';
import { evidenceArchive } from '@/services/evesense/evidenceArchiveStorage';

jest.mock('@/services/evesense/evidenceArchiveStorage', () => ({
  evidenceArchive: {
    save: jest.fn(),
    markAttempted: jest.fn(),
    finish: jest.fn(),
  },
}));
const timestamp = '2026-11-05T03:00:00.000Z';
const entry: EvidenceArchiveEntry = {
  id: 'session-12345678',
  revisionId: 'rev-12345678',
  title: 'QA',
  bytes: 100,
  fileCount: 1,
  status: 'cloud_pending',
  createdAt: timestamp,
  updatedAt: timestamp,
};
const task: QuickTask = {
  id: 'task-qa',
  name: 'QA',
  templateId: 'expense_evidence',
  templateVersion: 1,
  pinned: true,
  reviewBeforeRun: true,
  includeNote: true,
  feedbackEnabled: true,
  createdAt: timestamp,
  updatedAt: timestamp,
  archive: {
    enabled: true,
    destination: 'both',
    policyId: 'expense-evidence-v1',
    includeConversation: true,
    includeImages: true,
  },
};
const connection: AutomationConnection = {
  id: 'conn-qa',
  name: 'QA',
  provider: 'make',
  webhookUrl: 'https://example.invalid/never-called',
  createdAt: timestamp,
  updatedAt: timestamp,
};
const payload: DispatchTaskPayload = {
  eventId: 'event-qa',
  routingMode: 'hybrid_auto',
  note: '65000 VND',
  imageBase64: 'fixture',
};
function result(): DispatchResult {
  return {
    success: true,
    processingState: 'completed',
    remoteAttempted: true,
    delivery: 'remote',
    message: 'Business done',
    data: {
      status: 'SUCCESS',
      eventId: payload.eventId,
      aiReply: 'Actual reply',
      evidence: {
        policyId: task.archive!.policyId,
        image: { id: 'proof_id' },
        requestSnapshot: { id: 'request_id' },
      },
    },
  };
}
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(evidenceArchive.save).mockResolvedValue(entry);
  jest.mocked(evidenceArchive.markAttempted).mockResolvedValue(undefined);
  jest.mocked(evidenceArchive.finish).mockResolvedValue(entry);
});
test('archive-OFF calls the legacy dispatcher without touching files or index', async () => {
  const send = jest.fn(async () => result());
  await dispatchWithArchive(
    connection,
    { ...task, archive: undefined },
    payload,
    send,
  );
  expect(send).toHaveBeenCalledTimes(1);
  expect(evidenceArchive.save).not.toHaveBeenCalled();
});
test('both commits local request and attempted marker before sending; correlated proof confirms Drive', async () => {
  const order: string[] = [];
  jest.mocked(evidenceArchive.save).mockImplementation(async () => {
    order.push('local');
    return entry;
  });
  jest.mocked(evidenceArchive.markAttempted).mockImplementation(async () => {
    order.push('attempt');
  });
  const send = jest.fn(async () => {
    order.push('send');
    return result();
  });
  const received = await dispatchWithArchive(connection, task, payload, send);
  expect(order).toEqual(['local', 'attempt', 'send']);
  expect(received.archive).toMatchObject({
    localSaved: true,
    cloudSaved: true,
    pending: false,
  });
  expect(evidenceArchive.finish).toHaveBeenCalledWith(
    entry.id,
    expect.objectContaining({
      cloudFileIds: ['request_id', 'proof_id'],
      reply: expect.objectContaining({ text: 'Actual reply' }),
    }),
    true,
  );
});
test('local write or attempted-marker failure prevents any outbound request', async () => {
  const send = jest.fn(async () => result());
  jest
    .mocked(evidenceArchive.save)
    .mockRejectedValueOnce(new Error('archiveFull'));
  expect(
    (await dispatchWithArchive(connection, task, payload, send)).success,
  ).toBe(false);
  jest
    .mocked(evidenceArchive.markAttempted)
    .mockRejectedValueOnce(new Error('storageUnavailable'));
  expect(
    (await dispatchWithArchive(connection, task, payload, send)).success,
  ).toBe(false);
  expect(send).not.toHaveBeenCalled();
});
test('Edge Local both saves locally without a Cloud attempt; Drive-only refuses instead of copying privately', async () => {
  const send = jest.fn(
    async (): Promise<DispatchResult> => ({
      success: true,
      delivery: 'local',
      message: 'Saved',
    }),
  );
  const edge = { ...payload, routingMode: 'edge_local' as const };
  const local = await dispatchWithArchive(undefined, task, edge, send);
  expect(local.archive).toMatchObject({
    localSaved: true,
    cloudSaved: false,
    pending: true,
  });
  expect(evidenceArchive.markAttempted).not.toHaveBeenCalled();
  jest.clearAllMocks();
  const drive = {
    ...task,
    archive: { ...task.archive!, destination: 'drive' as const },
  };
  expect(
    (await dispatchWithArchive(connection, drive, edge, send)).success,
  ).toBe(false);
  expect(send).not.toHaveBeenCalled();
  expect(evidenceArchive.save).not.toHaveBeenCalled();
});
test('HTTP/business success without complete evidence never confirms Drive', async () => {
  const incomplete = {
    ...result(),
    data: { status: 'SUCCESS', eventId: payload.eventId },
  };
  const received = await dispatchWithArchive(
    connection,
    task,
    payload,
    async () => incomplete,
  );
  expect(received.archive?.pending).toBe(true);
  expect(received.archive?.cloudSaved).toBe(false);
  const drive = {
    ...task,
    archive: { ...task.archive!, destination: 'drive' as const },
  };
  expect(
    (
      await dispatchWithArchive(
        connection,
        drive,
        payload,
        async () => incomplete,
      )
    ).success,
  ).toBe(false);
});
test('mismatched events, wrong policies and reused IDs do not confirm evidence', () => {
  for (const data of [
    { eventId: 'other-event', evidence: { policyId: task.archive!.policyId } },
    { eventId: payload.eventId, evidence: { policyId: 'wrong-policy' } },
    {
      eventId: payload.eventId,
      evidence: {
        policyId: task.archive!.policyId,
        image: { id: 'same_id' },
        requestSnapshot: { id: 'same_id' },
      },
    },
  ])
    expect(
      readEvidenceReceipt({ ...result(), data }, task, payload).cloudSaved,
    ).toBe(false);
});
test('additional files need receipts for every source ID', () => {
  const withFile = {
    ...payload,
    files: [
      {
        id: 'pdf-one',
        name: 'proof.pdf',
        mimeType: 'application/pdf' as const,
        base64: 'JVBERi0=',
        byteLength: 5,
      },
    ],
  };
  expect(readEvidenceReceipt(result(), task, withFile).cloudSaved).toBe(false);
  const data = result().data as { evidence: Record<string, unknown> };
  data.evidence.files = [{ sourceId: 'pdf-one', id: 'pdf_drive_id' }];
  expect(
    readEvidenceReceipt({ ...result(), data }, task, withFile).cloudSaved,
  ).toBe(true);
});
test('timeout keeps attempted status and rejects another send of the same event', async () => {
  const send = jest.fn(
    async (): Promise<DispatchResult> => ({
      success: false,
      remoteAttempted: true,
      delivery: 'queued',
      message: 'Timeout',
    }),
  );
  const first = await dispatchWithArchive(connection, task, payload, send);
  expect(first.archive?.pending).toBe(true);
  expect(evidenceArchive.markAttempted).not.toHaveBeenCalledWith(
    entry.id,
    false,
  );
  jest
    .mocked(evidenceArchive.save)
    .mockRejectedValueOnce(new Error('archiveAlreadyAttempted'));
  await dispatchWithArchive(connection, task, payload, send);
  expect(send).toHaveBeenCalledTimes(1);
});
test('validation failure before fetch unlocks the same local event for correction', async () => {
  await dispatchWithArchive(connection, task, payload, async () => ({
    success: false,
    message: 'Too large',
  }));
  expect(evidenceArchive.markAttempted).toHaveBeenCalledWith(entry.id, false);
});
test('receipt write failure after sending does not retry or discard the local request', async () => {
  jest.mocked(evidenceArchive.finish).mockRejectedValueOnce(new Error('full'));
  const send = jest.fn(async () => result());
  const received = await dispatchWithArchive(connection, task, payload, send);
  expect(send).toHaveBeenCalledTimes(1);
  expect(received.archive).toMatchObject({
    localSaved: true,
    cloudSaved: false,
    pending: true,
  });
});
test('opted-out/Drive-only reply content and response credentials never reach the local receipt', async () => {
  const send = async () => ({
    ...result(),
    data: { ...(result().data as object), authHeaderValue: 'secret-token' },
  });
  const privateTask = {
    ...task,
    archive: { ...task.archive!, includeConversation: false },
  };
  await dispatchWithArchive(connection, privateTask, payload, send);
  const written = jest.mocked(evidenceArchive.finish).mock.calls[0][1];
  expect(written.reply).toBeUndefined();
  expect(JSON.stringify(written)).not.toContain('secret-token');
});
