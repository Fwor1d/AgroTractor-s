import { demoMode, demoResponse } from './demo.js';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function csrfCookie() {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

function errorMessage(data, fallback) {
  if (!data || typeof data !== 'object') return fallback;
  if (typeof data.detail === 'string') return data.detail;
  const labels = {
    inventory_code: 'Инвентарный код', name: 'Название', kind: 'Тип',
    next_diagnostic_on: 'Плановая диагностика', manufactured_year: 'Год выпуска',
    comment: 'Комментарий', non_field_errors: '',
  };
  return Object.entries(data).map(([field, messages]) => {
    const prefix = labels[field] ?? field;
    return [prefix, Array.isArray(messages) ? messages.join(' ') : String(messages)]
      .filter(Boolean).join(': ');
  }).join(' ') || fallback;
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  if (demoMode) {
    signal?.throwIfAborted();
    const [status, data] = demoResponse(path, method, body);
    if (status >= 400) throw new ApiError(status, data.detail);
    return structuredClone(data);
  }
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (!['GET', 'HEAD'].includes(method)) headers['X-CSRFToken'] = csrfCookie();
  let response;
  try {
    response = await fetch('/api' + path, {
      method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Не удалось связаться с сервером.');
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const fallback = response.status === 403
      ? 'Доступ запрещён или сеанс истёк. Обновите страницу.'
      : 'Не удалось получить данные. Убедитесь, что сервер Django запущен.';
    throw new ApiError(response.status, errorMessage(data, fallback));
  }
  if (data === null) throw new Error('Сервер вернул непредвиденный ответ.');
  return data;
}
