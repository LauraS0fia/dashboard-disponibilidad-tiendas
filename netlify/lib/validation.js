export function validateDateRange(from, to) {
  if (!from && !to) return { ok: true };
  const start = from ? new Date(from) : null;
  const end = to ? new Date(to) : null;
  if ((from && Number.isNaN(start?.getTime())) || (to && Number.isNaN(end?.getTime()))) {
    return { ok: false, message: 'Las fechas deben tener formato ISO válido.' };
  }
  if (start && end && start > end) return { ok: false, message: 'La fecha inicial no puede ser posterior a la fecha final.' };
  return { ok: true };
}

export function validateMessage(message) {
  return typeof message === 'string' && message.trim().length > 0 && message.length <= 500;
}
