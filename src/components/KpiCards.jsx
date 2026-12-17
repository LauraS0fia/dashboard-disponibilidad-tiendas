function formatValue(value) {
  return value === null || value === undefined ? '—' : new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(value);
}

export default function KpiCards({ indicators }) {
  return (
    <section className="kpi-grid" aria-label="Indicadores">
      {indicators.map((indicator) => (
        <article className="kpi-card" key={indicator.name}>
          <span className="kpi-label">{indicator.name}</span>
          <strong>{formatValue(indicator.value)}</strong>
          <small>{indicator.unit}</small>
        </article>
      ))}
      {!indicators.length && <div className="empty-card">No hay datos en el periodo seleccionado.</div>}
    </section>
  );
}
