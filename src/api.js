export async function apiGet(path, params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const response = await fetch(`/api/${path}${search.size ? `?${search}` : ''}`);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || 'No fue posible consultar los datos.');
  return body;
}

export async function apiPost(path, body) {
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'No fue posible consultar el chat.');
  return data;
}
