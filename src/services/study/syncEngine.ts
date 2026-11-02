import { useAppStore } from '@/hooks/useAppStore';
import request, { RequestError } from '@/api/client';
import * as students from '@/api/studentService';
import * as courses from '@/api/courseService';
import * as sessions from '@/api/sessionService';
import * as assignments from '@/api/assignmentService';
import * as grades from '@/api/gradeService';
import type { OutboxAction, RemoteState } from '@/api/types';
import { decodeSnapshot, type Snapshot } from './adapter';
import { createStudyBackup, parseStudyData } from '@/utils/studyData';
import { studentEditSchema } from '@/utils/study';
import { remoteBridge } from './remoteBridge';
const store = () => useAppStore.getState();
const remote = async (patch: Partial<RemoteState>) => {
  await useAppStore.setState({
    studyRemote: { ...store().studyRemote, ...patch },
  });
};
let work: Promise<unknown> = Promise.resolve();
function exclusive<T>(run: () => Promise<T>): Promise<T> {
  const next = work.then(run, run);
  work = next.catch(() => undefined);
  return next;
}
function project(snapshot: Snapshot, actions: OutboxAction[]) {
  const copy = JSON.parse(JSON.stringify(snapshot)) as Snapshot;
  for (const action of actions) {
    if (action.resource === 'students') {
      copy.student = { ...copy.student, ...action.body };
      continue;
    }
    const rows = copy[action.resource] as unknown as Record<string, unknown>[];
    const index = rows.findIndex(row => String(row.id) === action.entityId);
    if (action.method === 'DELETE') {
      if (index >= 0) rows.splice(index, 1);
    } else if (index >= 0) rows[index] = { ...rows[index], ...action.body };
    else if (action.method === 'POST') rows.push({ ...action.body });
  }
  return copy;
}
async function applySnapshot(snapshot: Snapshot) {
  const current = store();
  const result = decodeSnapshot(
    project(snapshot, current.studyRemote.outbox),
    current.studyData.term,
  );
  parseStudyData(result.studyData);
  studentEditSchema.parse(result.studentProfile);
  await useAppStore.setState({ ...result, assignmentCompletion: {} });
}
async function fetchSnapshot() {
  const [student, courseList, sessionList, assignmentList, gradeList] =
    await Promise.all([
      students.getById('1'),
      courses.getAll(),
      sessions.getAll(),
      assignments.getAll(),
      grades.getAll(),
    ]);
  const snapshot: Snapshot = {
    student,
    courses: courseList,
    sessions: sessionList,
    assignments: assignmentList,
    grades: gradeList,
  };
  // Validate all resources before replacing a previously valid cache.
  const decoded = decodeSnapshot(snapshot, store().studyData.term);
  parseStudyData(decoded.studyData);
  studentEditSchema.parse(decoded.studentProfile);
  const savedAt = new Date().toISOString();
  await remote({
    cache: {
      ...store().studyRemote.cache,
      snapshot: { data: snapshot, savedAt },
      'students:1': { data: student, savedAt },
      courses: { data: courseList, savedAt },
      sessions: { data: sessionList, savedAt },
      assignments: { data: assignmentList, savedAt },
      grades: { data: gradeList, savedAt },
    },
  });
  await applySnapshot(snapshot);
}
async function replay(throwHttp = false) {
  if (!store().studyRemote.online) return;
  await remote({ syncing: true });
  let count = 0,
    conflicts = 0;
  try {
    while (store().studyRemote.outbox.length && store().studyRemote.online) {
      const item = store().studyRemote.outbox[0];
      try {
        if (item.method === 'POST') {
          // Stable client IDs make a retry after a lost response idempotent.
          try {
            await request(
              'GET',
              `/${item.resource}/${encodeURIComponent(item.entityId)}`,
            );
          } catch (error) {
            if (error instanceof RequestError && error.status === 404)
              await request(item.method, item.url, item.body);
            else throw error;
          }
        } else {
          let current: { updatedAt?: string } | undefined;
          try {
            current = await request('GET', item.url);
          } catch (error) {
            if (
              !(
                item.method === 'DELETE' &&
                error instanceof RequestError &&
                error.status === 404
              )
            )
              throw error;
          }
          if (
            current?.updatedAt &&
            Date.parse(current.updatedAt) > Date.parse(item.createdAt)
          ) {
            conflicts++;
            await remote({
              outbox: store().studyRemote.outbox.filter(
                a =>
                  !(
                    a.resource === item.resource &&
                    a.entityId === item.entityId &&
                    Date.parse(a.createdAt) < Date.parse(current!.updatedAt!)
                  ),
              ),
            });
            continue;
          }
          if (current) await request(item.method, item.url, item.body);
        }
        await remote({
          outbox: store().studyRemote.outbox.filter(a => a.id !== item.id),
        });
        count++;
      } catch (error) {
        await remote({
          error:
            error instanceof Error
              ? error.message
              : 'Chưa thể đồng bộ. Hãy thử lại.',
        });
        if (throwHttp && error instanceof RequestError && error.type === 'http')
          throw error;
        break; // Preserve FIFO: never send a later action past a failed action.
      }
    }
    if (count || conflicts) {
      await remote({
        notice: `${count ? `Đã đồng bộ ${count} thay đổi. ` : ''}${
          conflicts
            ? `${conflicts} xung đột: ưu tiên dữ liệu máy chủ mới hơn.`
            : ''
        }`,
      });
      await fetchSnapshot();
    }
  } finally {
    await remote({ syncing: false });
  }
}
export const syncNow = () =>
  exclusive(async () => {
    await remote({ error: null });
    await replay();
    if (store().studyRemote.online) await fetchSnapshot();
  });
let refreshWork: Promise<void> | null = null;
export const refreshStudy = () => {
  if (refreshWork) return refreshWork;
  refreshWork = exclusive(async () => {
    if (!store().studyRemote.enabled) return;
    await remote({ refreshing: true, error: null });
    try {
      if (store().studyRemote.online) {
        await replay();
        await fetchSnapshot();
      }
    } catch (error) {
      await remote({
        error:
          error instanceof Error
            ? error.message
            : 'Dữ liệu máy chủ không hợp lệ.',
      });
    } finally {
      await remote({ loading: false, refreshing: false });
    }
  }).finally(() => {
    refreshWork = null;
  });
  return refreshWork;
};
export async function enableRemoteStudy() {
  if (!store().studyRemote.legacyBackup)
    await remote({
      legacyBackup: createStudyBackup(
        store().studyData,
        store().studentProfile,
        store().assignmentCompletion,
      ),
    });
  await remote({ enabled: true, loading: true, error: null });
  const cached = store().studyRemote.cache.snapshot;
  if (cached) {
    try {
      await applySnapshot(cached.data as Snapshot);
    } catch {
      const cache = { ...store().studyRemote.cache };
      delete cache.snapshot;
      await remote({
        cache,
        error: 'Cache không hợp lệ. Hãy kết nối máy chủ để tải lại.',
      });
    }
  }
  await refreshStudy();
}
export function installRemoteBridge() {
  remoteBridge.mutate = async () => {
    if (store().studyRemote.online) await exclusive(() => replay(true));
  };
  return () => {
    remoteBridge.mutate = undefined;
  };
}
export const getDetail = async (resource: string, id: string) => {
  if (
    !store().studyRemote.enabled ||
    !store().studyRemote.online ||
    store().studyRemote.outbox.some(
      a => a.resource === resource && a.entityId === id,
    )
  )
    return;
  const data = await request('GET', `/${resource}/${encodeURIComponent(id)}`);
  await remote({
    cache: {
      ...store().studyRemote.cache,
      [`${resource}:${id}`]: { data, savedAt: new Date().toISOString() },
    },
  });
  return data;
};
