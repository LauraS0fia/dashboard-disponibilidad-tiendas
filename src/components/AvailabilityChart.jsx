import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

export default function AvailabilityChart({ points }) {
  const data = {
    labels: points.map((point) => new Date(point.timestamp).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })),
    datasets: [{
      label: 'Tiendas visibles',
      data: points.map((point) => point.value),
      borderColor: '#6558d3',
      backgroundColor: 'rgba(101, 88, 211, .10)',
      pointRadius: 0,
      pointHoverRadius: 4,
      borderWidth: 2,
      tension: .25,
      fill: true
    }]
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
    scales: {
      x: { ticks: { maxTicksLimit: 8, color: '#75808f' }, grid: { display: false } },
      y: { ticks: { color: '#75808f' }, grid: { color: '#edf0f5' } }
    }
  };
  return (
    <section className="panel chart-panel">
      <div className="panel-heading"><div><h2>Evolución histórica</h2><p>Promedio por intervalo de 10 minutos</p></div></div>
      <div className="chart-wrap">{points.length ? <Line data={data} options={options} /> : <div className="empty-card">No hay datos en el periodo seleccionado.</div>}</div>
    </section>
  );
}
