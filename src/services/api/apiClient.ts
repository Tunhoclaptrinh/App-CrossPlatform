import { AppConfig } from '@/constants/config';
import { appStorage, STORAGE_KEYS } from '@/services/storage/appStorage';
import type { ApiResponse, RequestOptions } from './types';

export * from './types';

async function request<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { timeout = AppConfig.API.TIMEOUT_MS, headers = {}, params, signal, ...rest } = options;
  if (signal?.aborted) {
    return { data: null, error: 'Request cancelled', status: 0, ok: false };
  }

  let url = endpoint.startsWith('http') ? endpoint : `${AppConfig.API.BASE_URL}${endpoint}`;

  if (params) {
    const query = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    if (query) url += (url.includes('?') ? '&' : '?') + query;
  }

  const token = await appStorage.getItem<string>(STORAGE_KEYS.AUTH_TOKEN);

  const defaultHeaders: Record<string, string> = {
    Accept: 'application/json',
  };

  // Nếu body là FormData (upload file/ảnh), trình duyệt/Hermes tự động gán Content-Type boundary
  if (!(rest.body instanceof FormData)) {
    defaultHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    defaultHeaders.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  // The caller can still cancel its own request; the timeout applies either way.
  const cancel = () => controller.abort();
  signal?.addEventListener?.('abort', cancel);

  try {
    const response = await fetch(url, {
      ...rest,
      headers: { ...defaultHeaders, ...headers },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    const responseData = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      return {
        data: null,
        error: (responseData && responseData.message) || response.statusText || 'Request failed',
        status: response.status,
        ok: false,
      };
    }

    return {
      data: responseData as T,
      error: null,
      status: response.status,
      ok: true,
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    const isAbort = err.name === 'AbortError';
    const cancelled = isAbort && Boolean(signal?.aborted);
    return {
      data: null,
      error: cancelled ? 'Request cancelled' : isAbort ? 'Request timeout' : err.message || 'Network error',
      status: isAbort && !cancelled ? 408 : 0,
      ok: false,
    };
  } finally {
    signal?.removeEventListener?.('abort', cancel);
  }
}

export const apiClient = {
  get<T = any>(endpoint: string, options?: RequestOptions) {
    return request<T>(endpoint, { ...options, method: 'GET' });
  },

  post<T = any>(endpoint: string, body?: any, options?: RequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },

  put<T = any>(endpoint: string, body?: any, options?: RequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },

  patch<T = any>(endpoint: string, body?: any, options?: RequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },

  delete<T = any>(endpoint: string, options?: RequestOptions) {
    return request<T>(endpoint, { ...options, method: 'DELETE' });
  },

  upload<T = any>(endpoint: string, formData: FormData, options?: RequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: formData,
    });
  },
};