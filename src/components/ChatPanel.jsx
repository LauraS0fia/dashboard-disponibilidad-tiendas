import { useEffect, useRef, useState } from 'react';
import { formatDateTime, formatStores } from '../format';

const examples = [
  '¿Cuál fue el promedio del periodo?',
  '¿Cuál fue el máximo observado?',
  '¿Cómo evolucionó la serie?'
];

function stores(value) {
  const formatted = formatStores(value);
  return formatted === '—' ? 'sin dato' : `${formatted} tiendas`;
}

function factsFor(response) {
  if (!response || response.operation === 'cannot_answer' || !response.data) return null;
  const period = response.period
    ? `${formatDateTime(response.period.from)} – ${formatDateTime(response.period.to)}`
    : '';
  const facts = [];
  if (response.operation === 'get_summary') {
    for (const indicator of response.data.indicators || []) {
      facts.push({ label: indicator.name, value: stores(indicator.value) });
    }
  } else if (response.operation === 'get_extreme') {
    const kind = response.data.mode === 'min' ? 'Mínimo' : 'Máximo';
    facts.push({ label: kind, value: stores(response.data.value) });
    facts.push({ label: 'Intervalo', value: formatDateTime(response.data.timestamp) });
  } else if (response.operation === 'get_timeseries') {
    const data = response.data;
    facts.push({ label: 'Promedio', value: stores(data.average) });
    facts.push({ label: 'Mínimo', value: `${stores(data.minimum?.value)} · ${formatDateTime(data.minimum?.timestamp)}` });
    facts.push({ label: 'Máximo', value: `${stores(data.maximum?.value)} · ${formatDateTime(data.maximum?.timestamp)}` });
    facts.push({ label: 'Inicio', value: `${stores(data.first?.value)} · ${formatDateTime(data.first?.timestamp)}` });
    facts.push({ label: 'Cierre', value: `${stores(data.last?.value)} · ${formatDateTime(data.last?.timestamp)}` });
    facts.push({ label: 'Intervalos', value: formatStores(data.points) });
  }
  return facts.length ? { period, facts } : null;
}

export default function ChatPanel({ onSend }) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const thread = useRef(null);

  useEffect(() => {
    const node = thread.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  async function send(text = message) {
    const question = text.trim();
    if (!question || loading) return;
    setLoading(true);
    setMessages((current) => [...current, { role: 'user', text: question }]);
    setMessage('');
    try {
      const response = await onSend(question);
      setMessages((current) => [...current, {
        role: 'assistant',
        text: response.answer,
        detail: factsFor(response)
      }]);
    } catch (cause) {
      setMessages((current) => [...current, { role: 'assistant', text: cause.message, error: true }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel chat-panel">
      <div className="panel-heading">
        <div>
          <h2>Consulta</h2>
          <p>Las cifras las calcula el servidor, no el modelo</p>
        </div>
      </div>
      <div className="chat-messages" aria-live="polite" ref={thread}>
        {!messages.length && <p className="chat-intro">Pregunta por el promedio, un extremo o la evolución del periodo filtrado.</p>}
        {messages.map((item, index) => (
          <div className={`chat-message ${item.role}${item.error ? ' is-error' : ''}`} key={index}>
            <p>{item.text}</p>
            {item.detail && (
              <dl className="chat-facts">
                {item.detail.facts.map((fact) => (
                  <div key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
                {item.detail.period && <div><dt>Periodo</dt><dd>{item.detail.period}</dd></div>}
              </dl>
            )}
          </div>
        ))}
        {loading && <div className="chat-message assistant"><p>Consultando los datos…</p></div>}
      </div>
      <div className="examples">
        {examples.map((example) => (
          <button type="button" key={example} disabled={loading} onClick={() => send(example)}>{example}</button>
        ))}
      </div>
      <form className="chat-form" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <input
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={500}
          placeholder="Escribe una pregunta sobre este periodo"
          aria-label="Pregunta"
        />
        <button type="submit" disabled={loading || !message.trim()}>Enviar</button>
      </form>
    </section>
  );
}
