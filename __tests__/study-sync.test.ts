import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore } from '@/hooks/useAppStore';
import { seedStudyData } from '@/utils/studyData';
import { STUDENT } from '@/data/study';
import request, { RequestError } from '@/api/client';
import {
  enableRemoteStudy,
  installRemoteBridge,
  refreshStudy,
  syncNow,
} from '@/services/study/syncEngine';
import { gradeGpaAverage, getGradeClassification } from '@/utils/study';
import { accumulatedCredits } from '@/utils/gpa';
import database from '../db.json';
let db: typeof database;
let fetchMock: jest.Mock;
let offline: boolean;
let rejectPatch: boolean;
let losePostResponse: boolean;
let uninstall: () => void;
beforeEach(async () => {
  jest.restoreAllMocks();
  db = JSON.parse(JSON.stringify(database));
  offline = false;
  rejectPatch = false;
  losePostResponse = false;
  fetchMock = jest.fn(async (url: string, options: RequestInit = {}) => {
    if (offline) throw new Error('Offline');
    const path = new URL(url).pathname.split('/').filter(Boolean);
    const rows = db[path[0] as keyof typeof db] as unknown as Record<
      string,
      unknown
    >[];
    const row = rows?.find(
      item => String(item.id) === decodeURIComponent(path[1] ?? ''),
    );
    const method = options.method ?? 'GET';
    if (method === 'PATCH' && rejectPatch) return { ok: false, status: 500 };
    if (method === 'GET')
      return {
        ok: path.length === 1 || !!row,
        status: path.length === 1 || row ? 200 : 404,
        json: async () =>
          JSON.parse(JSON.stringify(path.length === 1 ? rows : row)),
      };
    if (method === 'POST') {
      rows.push(JSON.parse(String(options.body)));
      if (losePostResponse) {
        losePostResponse = false;
        throw new Error('Response lost');
      }
    }
    if (method === 'PATCH')
      Object.assign(row!, JSON.parse(String(options.body)));
    if (method === 'DELETE') rows.splice(rows.indexOf(row!), 1);
    return { ok: true, status: 200, json: async () => row ?? rows.at(-1) };
  });
  globalThis.fetch = fetchMock;
  await useAppStore.setState({
    studyData: seedStudyData(),
    studentProfile: STUDENT,
    assignmentCompletion: {},
    studyHydrated: true,
    studyHydrationFailed: false,
    studyRemote: {
      enabled: false,
      online: true,
      loading: false,
      refreshing: false,
      syncing: false,
      error: null,
      notice: null,
      cache: {},
      outbox: [],
    },
  });
  uninstall = installRemoteBridge();
});
afterEach(() => uninstall());
const online = async (value: boolean) => {
  const s = useAppStore.getState();
  await useAppStore.setState({
    studyRemote: { ...s.studyRemote, online: value },
  });
  offline = !value;
};
test('cold start failure does not fabricate API cache; cache-first boot survives offline and restart', async () => {
  offline = true;
  await enableRemoteStudy();
  expect(useAppStore.getState().studyRemote.cache.snapshot).toBeUndefined();
  expect(useAppStore.getState().studyRemote.error).toBeTruthy();
  offline = false;
  await refreshStudy();
  expect(
    useAppStore.getState().studyRemote.cache.snapshot.savedAt,
  ).toBeTruthy();
  await online(false);
  await useAppStore.persist.rehydrate();
  await enableRemoteStudy();
  expect(useAppStore.getState().studyData.courses).toHaveLength(
    db.courses.length,
  );
  expect(useAppStore.getState().studyRemote.cache.snapshot).toBeDefined();
});
test('offline two toggles and a new assignment persist then replay FIFO and clear pending', async () => {
  await enableRemoteStudy();
  await online(false);
  await useAppStore.getState().setAssignmentCompleted('mobile-03', true);
  await useAppStore.getState().setAssignmentCompleted('db-er', true);
  await useAppStore.getState().saveStudyEntity('assignment', {
    id: 'offline-new',
    courseId: 'mobile',
    title: 'Offline exercise',
    description: '',
    dueAt: '2030-11-09T12:00:00Z',
    completed: false,
  });
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(3);
  const persisted = JSON.parse(
    (await AsyncStorage.getItem('@app/unified_store'))!,
  );
  expect(persisted.state.studyRemote.outbox).toHaveLength(3);
  await useAppStore.persist.rehydrate();
  await online(true);
  await syncNow();
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(0);
  expect(db.assignments.find(a => a.id === 'mobile-03')!.status).toBe('done');
  expect(db.assignments.find(a => a.id === 'offline-new')).toBeDefined();
  const writes = fetchMock.mock.calls
    .filter(([, o]) => o.method !== 'GET')
    .map(([u, o]) => [new URL(u).pathname, o.method]);
  expect(writes).toEqual([
    ['/assignments/mobile-03', 'PATCH'],
    ['/assignments/db-er', 'PATCH'],
    ['/assignments', 'POST'],
  ]);
  expect(useAppStore.getState().studyRemote.notice).toContain('Đã đồng bộ 3');
});
test('newer server profile wins a conflict and refresh propagates it across tabs', async () => {
  await enableRemoteStudy();
  await online(false);
  await useAppStore
    .getState()
    .updateStudentProfile({ fullName: 'Offline name', email: '', phone: '' });
  db.students[0].fullName = 'Tên trên máy chủ';
  db.students[0].updatedAt = '2099-01-01T00:00:00Z';
  await online(true);
  await syncNow();
  expect(useAppStore.getState().studentProfile.fullName).toBe(
    'Tên trên máy chủ',
  );
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(0);
  expect(useAppStore.getState().studyRemote.notice).toContain('xung đột');
});
test('lost POST response retries by client ID without duplicate records', async () => {
  await enableRemoteStudy();
  losePostResponse = true;
  await useAppStore.getState().saveStudyEntity('assignment', {
    id: 'retry-new',
    courseId: 'mobile',
    title: 'Retry',
    description: '',
    dueAt: '2030-11-09T12:00:00Z',
    completed: false,
  });
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(1);
  await syncNow();
  expect(db.assignments.filter(a => a.id === 'retry-new')).toHaveLength(1);
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(0);
});
test('HTTP rejection rolls optimistic status back; network failures retain pending for retry', async () => {
  await enableRemoteStudy();
  rejectPatch = true;
  await expect(
    useAppStore.getState().setAssignmentCompleted('mobile-03', true),
  ).rejects.toBeInstanceOf(RequestError);
  expect(
    useAppStore.getState().assignmentCompletion['mobile-03'],
  ).toBeUndefined();
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(0);
  rejectPatch = false;
  offline = true;
  await useAppStore.getState().setAssignmentCompleted('mobile-03', true);
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(1);
});
test('failed outbox head blocks later writes and a refresh preserves optimistic edits', async () => {
  await enableRemoteStudy();
  await online(false);
  await useAppStore.getState().setAssignmentCompleted('mobile-03', true);
  await useAppStore.getState().setAssignmentCompleted('db-er', true);
  await online(true);
  rejectPatch = true;
  await refreshStudy();
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(2);
  expect(
    useAppStore
      .getState()
      .studyData.assignments.find(a => a.id === 'mobile-03')!.completed,
  ).toBe(true);
  expect(db.assignments.find(a => a.id === 'db-er')!.status).toBe('todo');
});
test('client standardizes HTTP and network errors and sets a ten-second abort timeout', async () => {
  offline = true;
  await expect(request('GET', '/courses')).rejects.toMatchObject({
    type: 'network',
    status: 0,
  });
  offline = false;
  await expect(request('GET', '/courses/missing')).rejects.toMatchObject({
    type: 'http',
    status: 404,
  });
  jest.useFakeTimers();
  fetchMock.mockImplementation(
    (_url, options) =>
      new Promise((_resolve, reject) =>
        options.signal.addEventListener('abort', () =>
          reject(new Error('Abort')),
        ),
      ),
  );
  const pending = request('GET', '/courses');
  await Promise.all([
    expect(pending).rejects.toMatchObject({ type: 'timeout', status: 408 }),
    jest.advanceTimersByTimeAsync(10000),
  ]);
  jest.useRealTimers();
});
test('grade conversion matches every boundary and excludes failed credits only from accumulation', () => {
  for (const [value, letter] of [
    [8.5, 'A'],
    [8, 'B+'],
    [7, 'B'],
    [6.5, 'C+'],
    [5.5, 'C'],
    [5, 'D+'],
    [4, 'D'],
    [3.9, 'F'],
  ] as const)
    expect(getGradeClassification(value).letter).toBe(letter);
  const courses = seedStudyData().courses.slice(0, 2);
  const grades = courses.map((c, i) => ({
    id: c.id,
    courseId: c.id,
    components: [{ name: 'Exam', weight: 1, score: i ? 0 : 8 }],
  }));
  expect(gradeGpaAverage(grades, courses)).toBe(1.75);
  expect(accumulatedCredits(grades, courses)).toBe(courses[0].credits);
});

test('session notes survive cache and updates while invalid new assignments never enter the outbox', async () => {
  db.sessions[0].note = 'Mang laptop';
  await enableRemoteStudy();
  const session = useAppStore.getState().studyData.sessions[0];
  expect(session.note).toBe('Mang laptop');
  await online(false);
  await useAppStore
    .getState()
    .saveStudyEntity('session', { ...session, room: 'A2.404' });
  expect(useAppStore.getState().studyRemote.outbox[0].body).toMatchObject({
    note: 'Mang laptop',
  });
  const assignment = {
    ...useAppStore.getState().studyData.assignments[0],
    id: 'invalid-new',
    dueAt: '2000-01-01T00:00:00Z',
  };
  await expect(
    useAppStore.getState().saveStudyEntity('assignment', assignment),
  ).rejects.toThrow('Hạn nộp');
  await expect(
    useAppStore.getState().saveStudyEntity('assignment', {
      ...assignment,
      title: '',
      dueAt: '2030-01-01T00:00:00Z',
    }),
  ).rejects.toThrow();
  expect(useAppStore.getState().studyRemote.outbox).toHaveLength(1);
});

test('concurrent tab revalidations share one request batch', async () => {
  await enableRemoteStudy();
  fetchMock.mockClear();
  await Promise.all([refreshStudy(), refreshStudy(), refreshStudy()]);
  expect(fetchMock).toHaveBeenCalledTimes(5);
  expect(useAppStore.getState().studyRemote.refreshing).toBe(false);
});
