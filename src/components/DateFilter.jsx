export default function DateFilter({ from, to, onFromChange, onToChange, onReset }) {
  return (
    <section className="filter-bar" aria-label="Filtro de fechas">
      <label>
        Desde
        <input type="datetime-local" value={from} onChange={(event) => onFromChange(event.target.value)} />
      </label>
      <label>
        Hasta
        <input type="datetime-local" value={to} onChange={(event) => onToChange(event.target.value)} />
      </label>
      <p className="filter-note">Hora de Bogotá (UTC−5). El filtro aplica a los indicadores, el gráfico y la tabla.</p>
      <button type="button" className="secondary-button" onClick={onReset}>Restablecer periodo</button>
    </section>
  );
}
