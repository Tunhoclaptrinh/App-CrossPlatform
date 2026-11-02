import { BASE_URL, TIMEOUT } from '@/config';
export class RequestError extends Error {
  constructor(
    public type: 'network' | 'timeout' | 'http',
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'RequestError';
  }
}
export default async function request<T>(
  method: string,
  url: string,
  body?: unknown,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(`${BASE_URL}${url}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok)
      throw new RequestError(
        'http',
        response.status,
        `Máy chủ trả lỗi ${response.status}. Vui lòng thử lại.`,
      );
    return response.status === 204 ? (undefined as T) : await response.json();
  } catch (error) {
    if (error instanceof RequestError) throw error;
    if (controller.signal.aborted)
      throw new RequestError(
        'timeout',
        408,
        'Kết nối quá 10 giây. Vui lòng thử lại.',
      );
    throw new RequestError(
      'network',
      0,
      'Không kết nối được máy chủ. Kiểm tra mạng và json-server.',
    );
  } finally {
    clearTimeout(timer);
  }
}
