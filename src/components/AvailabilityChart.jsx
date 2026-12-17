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
import { formatChartLabel, formatDateTime, formatStores } from '../format';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function AvailabilityChart({ points }) {
  const data = {
    labels: points.map((point) => formatChartLabel(point.timestamp)),
    datasets: [{
      label: 'Tiendas visibles',
      data: points.map((point) => point.value),
      borderColor: '#ff441f',
      backgroundColor: 'rgba(255, 68, 31, 0.12)',
      pointRadius: 0,
      pointHoverRadius: 4,
      pointHoverBackgroundColor: '#ff441f',
      borderWidth: 2,
      tension: 0.25,
      fill: true
    }]
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduceMotion ? false : { duration: 400 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title(items) {
            const point = points[items[0]?.dataIndex];
            return point ? formatDateTime(point.timestamp) : '';
          },
          label(item) {
            const point = points[item.dataIndex];
            const reads = point?.count ? ` · ${formatStores(point.count)} lecturas` : '';
            return `${formatStores(item.parsed.y)} tiendas${reads}`;
          }
        }
      }
    },
    scales: {
      x: { ticks: { maxTicksLimit: 6, color: '#6b6560' }, grid: { display: false } },
      y: {
        ticks: {
          color: '#6b6560',
          callback: (value) => formatStores(value)
        },
        grid: { color: '#f0ebe6' }
      }
    }
  };
  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div>
          <h2>Evolución</h2>
          <p>Promedio de tiendas visibles por intervalo de 10 minutos</p>
        </div>
      </div>
      <div className="chart-wrap">
        {points.length ? <Line data={data} options={options} /> : <div className="empty-card">No hay datos en el periodo seleccionado.</div>}
      </div>
    </section>
  );
}
