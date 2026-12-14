// Всі запити до сервера йдуть через цю функцію.
// Токен підставляється сам, якщо користувач увійшов.
export async function api(url, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { ...(options.headers || {}) };

  let body = options.body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  if (token) headers.Authorization = 'Bearer ' + token;

  const res = await fetch('/api' + url, { ...options, headers, body });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) throw new Error(data.error || 'Помилка сервера');
  return data;
}

export const unitTypes = {
  box: 'Бокс',
  warehouse: 'Склад',
  office: 'Офіс'
};
