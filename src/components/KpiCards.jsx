import { formatStores } from '../format';

export default function KpiCards({ indicators }) {
  return (
    <section className="kpi-grid" aria-label="Indicadores">
      {indicators.map((indicator) => (
        <article className="kpi-card" key={indicator.name}>
          <h2>{indicator.name}</h2>
          <p className="kpi-value">
            <strong>{formatStores(indicator.value)}</strong>
            <span>{indicator.unit}</span>
          </p>
          <p className="kpi-definition">{indicator.definition}</p>
        </article>
      ))}
      {!indicators.length && <div className="empty-card">No hay datos en el periodo seleccionado.</div>}
    </section>
  );
}
