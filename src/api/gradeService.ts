import request from './client';
import type { ServerGrade } from './types';
export const getAll = () =>
  request<ServerGrade[]>('GET', '/grades?_expand=course');
export const getById = (id: string) =>
  request<ServerGrade>('GET', `/grades/${encodeURIComponent(id)}`);
export const update = (id: string, data: Partial<ServerGrade>) =>
  request<ServerGrade>('PATCH', `/grades/${encodeURIComponent(id)}`, data);
export const create = (data: ServerGrade) =>
  request<ServerGrade>('POST', '/grades', data);
