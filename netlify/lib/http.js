export function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    body: JSON.stringify(body)
  };
}

export function error(code, message, statusCode = 400) {
  return json(statusCode, { error: { code, message } });
}
