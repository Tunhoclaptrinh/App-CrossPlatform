import { onValue, type Query, type DataSnapshot } from 'firebase/database';

/** Every subscriber owns its unsubscribe callback; no global off() calls. */
export function subscribeRecords<T>(
  query: Query,
  onData: (records: T[]) => void,
  onError: (error: Error) => void,
) {
  return onValue(
    query,
    snapshot => onData(snapshotRecords<T>(snapshot)),
    onError,
  );
}

export function snapshotRecords<T>(snapshot: DataSnapshot): T[] {
  const records: T[] = [];
  snapshot.forEach(child => {
    records.push({ ...child.val(), id: child.key } as T);
  });
  return records;
}
