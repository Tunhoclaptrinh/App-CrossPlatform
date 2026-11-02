import request from './client';
import type { ServerStudent } from './types';
export const getAll = () => request<ServerStudent[]>('GET', '/students');
export const getById = (id: string) =>
  request<ServerStudent>('GET', `/students/${encodeURIComponent(id)}`);
export const update = (id: string, data: Partial<ServerStudent>) =>
  request<ServerStudent>('PATCH', `/students/${encodeURIComponent(id)}`, data);
export const create = (data: ServerStudent) =>
  request<ServerStudent>('POST', '/students', data);
