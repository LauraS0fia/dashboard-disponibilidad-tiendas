import { useEffect, useState } from 'react';
import { apiGet, apiPost } from './api';
import { formatDateTime, fromBogotaInput, toBogotaInput } from './format';
import DateFilter from './components/DateFilter';
import KpiCards from './components/KpiCards';
import AvailabilityChart from './components/AvailabilityChart';
import RecordsTable from './components/RecordsTable';
import ChatPanel from './components/ChatPanel';

export default function App() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [period, setPeriod] = useState(null);
  const [summary, setSummary] = useState({ indicators: [] });
  const [points, setPoints] = useState([]);
  const [records, setRecords] = useState({ rows: [], page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet('summary')
      .then((data) => {
        setPeriod(data.metadata);
        setFrom(toBogotaInput(data.metadata.from));
        setTo(toBogotaInput(data.metadata.to));
      })
      .catch((cause) => setError(cause.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!period) return;
    const params = { from: fromBogotaInput(from), to: fromBogotaInput(to) };
    setLoading(true);
    setError('');
    Promise.all([
      apiGet('summary', params),
      apiGet('timeseries', params),
      apiGet('records', { ...params, page, pageSize: 25 })
    ]).then(([summaryData, seriesData, recordsData]) => {
      setSummary(summaryData);
      setPoints(seriesData.points);
      setRecords(recordsData);
    }).catch((cause) => setError(cause.message))
      .finally(() => setLoading(false));
  }, [period, from, to, page]);

  function resetDates() {
    setPage(1);
    setFrom(toBogotaInput(period?.from));
    setTo(toBogotaInput(period?.to));
  }

  async function sendChat(message) {
    return apiPost('chat', { message, from: fromBogotaInput(from), to: fromBogotaInput(to) });
  }

  const coverage = period
    ? `${formatDateTime(period.from)} a ${formatDateTime(period.to)}`
    : 'Cargando el periodo disponible';

  return (
    <>
      <header className="masthead">
        <div className="masthead-inner">
          <div className="logo" role="img" aria-label="rappi">
            <span className="logo-word">rappi</span>
          </div>
          <div className="masthead-copy">
            <h1>Disponibilidad de tiendas</h1>
            <p>Tiendas visibles del monitoreo sintético. Las horas del tablero están en Bogotá.</p>
          </div>
          <p className="coverage">
            <span>Periodo cargado</span>
            {coverage}
          </p>
        </div>
      </header>

      <main>
        <DateFilter
          from={from}
          to={to}
          onFromChange={(value) => { setPage(1); setFrom(value); }}
          onToChange={(value) => { setPage(1); setTo(value); }}
          onReset={resetDates}
        />

        {error && <div className="error-banner" role="alert">{error}</div>}
        {loading && <p className="loading">Actualizando datos…</p>}
        <KpiCards indicators={summary.indicators} />
        <AvailabilityChart points={points} />
        <div className="bottom-grid">
          <RecordsTable result={records} onPageChange={setPage} />
          <ChatPanel onSend={sendChat} />
        </div>
        <p className="footnote">
          Cada punto es el promedio de las lecturas de <code>synthetic_monitoring_visible_stores</code> en un intervalo de 10 minutos. Los archivos no traen estados online u offline, así que el porcentaje de disponibilidad no se puede calcular por duración.
        </p>
      </main>
    </>
  );
}
