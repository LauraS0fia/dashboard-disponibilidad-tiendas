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
      <button type="button" className="secondary-button" onClick={onReset}>Restablecer</button>
    </section>
  );
}
