import { formatDateTime, formatStores } from '../format';

const metricLabel = {
  synthetic_monitoring_visible_stores: 'Tiendas visibles'
};

export default function RecordsTable({ result, onPageChange }) {
  const rows = result?.rows || [];
  const page = result?.page || 1;
  const totalPages = result?.totalPages || 1;
  return (
    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <h2>Lecturas</h2>
          <p>{formatStores(result?.total ?? 0)} registros en el periodo</p>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Fecha y hora</th>
              <th>Medición</th>
              <th>Tiendas</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.timestamp}-${index}`}>
                <td>{formatDateTime(row.timestamp, true)}</td>
                <td>{metricLabel[row.metric] || row.metric}</td>
                <td className="numeric">{formatStores(row.value)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan="3" className="empty-row">No hay lecturas en el periodo seleccionado.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="pagination">
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Anterior</button>
        <span>Página {page} de {totalPages}</span>
        <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Siguiente</button>
      </div>
    </section>
  );
}
