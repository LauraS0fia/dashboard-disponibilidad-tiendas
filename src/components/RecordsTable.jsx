function formatTimestamp(value) {
  return new Date(value).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'medium' });
}

export default function RecordsTable({ result, onPageChange }) {
  const rows = result?.rows || [];
  return (
    <section className="panel table-panel">
      <div className="panel-heading"><div><h2>Registros</h2><p>{result?.total?.toLocaleString('es-CO') ?? 0} registros encontrados</p></div></div>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Fecha y hora</th><th>Entidad</th><th>Métrica</th><th>Valor</th></tr></thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.timestamp}-${index}`}>
                <td>{formatTimestamp(row.timestamp)}</td>
                <td>{row.entity}</td>
                <td>{row.metric}</td>
                <td>{row.value.toLocaleString('es-CO')}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="4" className="empty-row">No hay registros en el periodo seleccionado.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="pagination">
        <button type="button" disabled={(result?.page || 1) <= 1} onClick={() => onPageChange((result?.page || 1) - 1)}>Anterior</button>
        <span>Página {result?.page || 1} de {result?.totalPages || 1}</span>
        <button type="button" disabled={(result?.page || 1) >= (result?.totalPages || 1)} onClick={() => onPageChange((result?.page || 1) + 1)}>Siguiente</button>
      </div>
    </section>
  );
}
