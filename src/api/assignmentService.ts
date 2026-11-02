import request from './client';
import type { ServerAssignment } from './types';
export const getAll = () =>
  request<ServerAssignment[]>(
    'GET',
    '/assignments?_expand=course&_sort=dueDate',
  );
export const getById = (id: string) =>
  request<ServerAssignment>('GET', `/assignments/${encodeURIComponent(id)}`);
export const update = (id: string, data: Partial<ServerAssignment>) =>
  request<ServerAssignment>(
    'PATCH',
    `/assignments/${encodeURIComponent(id)}`,
    data,
  );
export const create = (data: ServerAssignment) =>
  request<ServerAssignment>('POST', '/assignments', data);
