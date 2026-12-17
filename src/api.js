async function readJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function apiGet(path, params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const response = await fetch(`/api/${path}${search.size ? `?${search}` : ''}`);
  const body = await readJson(response);
  if (!response.ok) throw new Error(body?.error?.message || 'No fue posible consultar los datos.');
  if (!body) throw new Error('La respuesta del servidor no tiene un formato válido.');
  return body;
}

export async function apiPost(path, payload) {
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await readJson(response);
  if (!response.ok) throw new Error(data?.error?.message || 'No fue posible consultar el chat.');
  if (!data?.answer) throw new Error('El chat no devolvió una respuesta.');
  return data;
}
