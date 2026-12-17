import { useEffect, useState } from 'react';
import { apiGet, apiPost } from './api';
import DateFilter from './components/DateFilter';
import KpiCards from './components/KpiCards';
import AvailabilityChart from './components/AvailabilityChart';
import RecordsTable from './components/RecordsTable';
import ChatPanel from './components/ChatPanel';

function inputDate(value) {
  return value ? value.slice(0, 16) : '';
}

function apiDate(value) {
  return value ? `${value}:00Z` : null;
}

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
        setFrom(inputDate(data.metadata.from));
        setTo(inputDate(data.metadata.to));
      })
      .catch((cause) => setError(cause.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!period) return;
    const params = { from: apiDate(from), to: apiDate(to) };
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
    setFrom(inputDate(period?.from));
    setTo(inputDate(period?.to));
  }

  async function sendChat(message) {
    return apiPost('chat', { message, from: apiDate(from), to: apiDate(to) });
  }

  return (
    <main>
      <header className="app-header">
        <div>
          <span className="eyebrow">Operaciones</span>
          <h1>Disponibilidad de tiendas</h1>
          <p>Seguimiento de la métrica de tiendas visibles reportada en los datos históricos.</p>
        </div>
        <div className="status"><span />Datos históricos</div>
      </header>

      <DateFilter
        from={from}
        to={to}
        onFromChange={(value) => { setPage(1); setFrom(value); }}
        onToChange={(value) => { setPage(1); setTo(value); }}
        onReset={resetDates}
      />

      {error && <div className="error-banner">{error}</div>}
      {loading && <div className="loading">Actualizando datos…</div>}
      <KpiCards indicators={summary.indicators} />
      <AvailabilityChart points={points} />
      <div className="bottom-grid">
        <RecordsTable result={records} onPageChange={setPage} />
        <ChatPanel onSend={sendChat} />
      </div>
    </main>
  );
}
