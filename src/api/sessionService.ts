import request from './client';
import type { ServerSession } from './types';
export const getAll = () =>
  request<ServerSession[]>('GET', '/sessions?_expand=course');
export const getById = (id: string) =>
  request<ServerSession>('GET', `/sessions/${encodeURIComponent(id)}`);
export const update = (id: string, data: Partial<ServerSession>) =>
  request<ServerSession>('PATCH', `/sessions/${encodeURIComponent(id)}`, data);
export const create = (data: ServerSession) =>
  request<ServerSession>('POST', '/sessions', data);
