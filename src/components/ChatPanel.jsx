import { useState } from 'react';

const examples = [
  '¿Cuál fue el promedio del periodo?',
  '¿Cuál fue el máximo observado?',
  '¿Cómo evolucionó la serie?'
];

export default function ChatPanel({ onSend }) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  async function send(text = message) {
    if (!text.trim()) return;
    setLoading(true);
    setMessages((current) => [...current, { role: 'user', text }]);
    try {
      const response = await onSend(text);
      setMessages((current) => [...current, { role: 'assistant', text: response.answer }]);
    } catch (error) {
      setMessages((current) => [...current, { role: 'assistant', text: error.message }]);
    } finally {
      setLoading(false);
      setMessage('');
    }
  }

  return (
    <section className="panel chat-panel">
      <div className="panel-heading"><div><h2>Asistente</h2><p>Consultas sobre los datos calculados</p></div></div>
      <div className="chat-messages" aria-live="polite">
        {!messages.length && <p className="chat-intro">Haz una pregunta sobre el periodo seleccionado.</p>}
        {messages.map((item, index) => <div className={`chat-message ${item.role}`} key={index}>{item.text}</div>)}
        {loading && <div className="chat-message assistant">Consultando…</div>}
      </div>
      <div className="examples">
        {examples.map((example) => <button type="button" key={example} onClick={() => send(example)}>{example}</button>)}
      </div>
      <form className="chat-form" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <input value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} placeholder="Escribe tu pregunta…" />
        <button type="submit" disabled={loading}>Enviar</button>
      </form>
    </section>
  );
}
