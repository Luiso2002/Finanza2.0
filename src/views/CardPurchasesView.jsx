import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { formatMoney, localDate } from '../utils/finance';

const initialForm = { kind: 'expense', creditCardId: '', categoryId: '', amount: '', occurredOn: localDate(), description: '' };

export default function CardPurchasesView() {
  const [purchases, setPurchases] = useState([]);
  const [cards, setCards] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    try {
      const [transactions, options] = await Promise.all([apiRequest('/transactions'), apiRequest('/transactions/options')]);
      setPurchases(transactions.data.filter((item) => item.creditCardId));
      setCards(options.data.creditCards);
      setCategories(options.data.categories.filter((item) => item.kind === 'expense'));
      setError('');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { refresh(); }, []);

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      await apiRequest('/transactions', { method: 'POST', body: JSON.stringify({ ...form, kind: 'expense', accountId: null }) });
      setForm({ ...initialForm, creditCardId: form.creditCardId });
      setNotice('Compra registrada. Se sumó a la deuda de la tarjeta.');
      await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const card = cards.find((item) => String(item.id) === String(form.creditCardId));

  return <>
    <section className="intro"><div><p className="eyebrow">TARJETAS DE CRÉDITO</p><h1>Compras con crédito</h1><p>Registra compras; el pago de la tarjeta se hace desde Transferencias.</p></div><div className="count"><strong>{purchases.length}</strong><span>{purchases.length === 1 ? 'compra' : 'compras'}</span></div></section>
    {error && <div className="message error" role="alert">{error}</div>}{notice && <div className="message success" role="status">{notice}</div>}
    <section className="layout">
      <div className="panel account-panel"><div className="panel-title"><div><p className="eyebrow">ACTIVIDAD</p><h2>Compras recientes</h2></div><button className="button light" type="button" onClick={refresh} disabled={loading}>Actualizar</button></div>
        {loading ? <div className="empty">Cargando compras…</div> : purchases.length === 0 ? <div className="empty"><div className="empty-symbol">▣</div><h3>Aún no hay compras</h3><p>Registra una compra con una tarjeta de crédito.</p></div> : <div className="transaction-list">{purchases.map((item) => <article className="transaction" key={item.id}><div className="transaction-symbol expense">−</div><div className="transaction-info"><strong>{item.description || 'Compra con tarjeta'}</strong><span>{item.creditCardName}{item.categoryName ? ' · ' + item.categoryName : ''}</span><time>{new Date(item.occurredOn + 'T12:00:00').toLocaleDateString('es-GT')}</time></div><strong className="transaction-amount expense">−{formatMoney(item.amount, item.currency)}</strong></article>)}</div>}
      </div>
      <aside className="panel form-panel"><p className="eyebrow">NUEVO REGISTRO</p><h2>Registrar compra</h2><form onSubmit={submit}>
        <label>Tarjeta de crédito<select name="creditCardId" value={form.creditCardId} onChange={(e) => setForm({ ...form, creditCardId: e.target.value })} required><option value="">Selecciona una tarjeta</option>{cards.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Categoría<select name="categoryId" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}><option value="">Sin categoría</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <div className="form-row"><label>Monto<input name="amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" placeholder="0.00" required /></label><label>Fecha<input name="occurredOn" type="date" value={form.occurredOn} onChange={(e) => setForm({ ...form, occurredOn: e.target.value })} required /></label></div>
        <label>Descripción <span className="optional">opcional</span><input name="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength="500" placeholder="Ej. Compra de alimentos" /></label>
        {card && <p className="hint">La compra incrementa el saldo pendiente de {card.name}. Al pagarla, registra el pago en Transferencias.</p>}
        <button className="button primary" disabled={busy || cards.length === 0}>{busy ? 'Guardando…' : 'Guardar compra'}</button>{cards.length === 0 && <p className="hint">Primero registra una tarjeta de crédito.</p>}
      </form></aside>
    </section>
  </>;
}
