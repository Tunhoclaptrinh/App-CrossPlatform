import request from './client';
import type { ServerCourse } from './types';
export const getAll = () => request<ServerCourse[]>('GET', '/courses');
export const getById = (id: string) =>
  request<ServerCourse>('GET', `/courses/${encodeURIComponent(id)}`);
export const update = (id: string, data: Partial<ServerCourse>) =>
  request<ServerCourse>('PATCH', `/courses/${encodeURIComponent(id)}`, data);
export const create = (data: ServerCourse) =>
  request<ServerCourse>('POST', '/courses', data);
