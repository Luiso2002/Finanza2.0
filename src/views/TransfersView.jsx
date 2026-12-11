import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { formatMoney, localDate } from '../utils/finance';

const EMPTY_TRANSFER = {
  fromAccountId: '',
  toAccountId: '',
  amount: '',
  occurredOn: localDate(),
  note: ''
};

export default function TransfersView() {
  const [transfers, setTransfers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(EMPTY_TRANSFER);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    try {
      const [transferResult, optionsResult] = await Promise.all([
        apiRequest('/transfers'),
        apiRequest('/transfers/options')
      ]);
      setTransfers(transferResult.data);
      setAccounts(optionsResult.data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  function changeForm(event) {
    const { name, value } = event.target;
    setForm((old) => ({
      ...old,
      [name]: value,
      ...(name === 'fromAccountId' && value === old.toAccountId ? { toAccountId: '' } : {})
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/transfers', { method: 'POST', body: JSON.stringify(form) });
      setForm({ ...EMPTY_TRANSFER, fromAccountId: form.fromAccountId });
      setNotice('Transferencia registrada en ambas cuentas.');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const sourceAccount = accounts.find((account) => String(account.id) === form.fromAccountId);
  const destinations = accounts.filter((account) =>
    String(account.id) !== form.fromAccountId &&
    (!sourceAccount || account.currency === sourceAccount.currency)
  );

  return (
    <>
      <section className="intro">
        <div><p className="eyebrow">TU ESPACIO FINANCIERO</p><h1>Transferencias</h1><p>Mueve dinero entre tus propias cuentas.</p></div>
        <div className="count"><strong>{transfers.length}</strong><span>{transfers.length === 1 ? 'transferencia' : 'transferencias'}</span></div>
      </section>

      {error && <div className="message error" role="alert">{error}</div>}
      {notice && <div className="message success" role="status">{notice}</div>}

      <section className="layout">
        <div className="panel account-panel">
          <div className="panel-title"><div><p className="eyebrow">ENTRE TUS CUENTAS</p><h2>Historial de transferencias</h2></div><button className="button light" type="button" onClick={refresh} disabled={loading}>Actualizar</button></div>
          {loading ? <div className="empty">Cargando transferencias…</div> : transfers.length === 0 ? (
            <div className="empty"><div className="empty-symbol">⇄</div><h3>Aún no hay transferencias</h3><p>Los traslados entre tus cuentas no se cuentan como ingreso ni gasto.</p></div>
          ) : (
            <div className="transaction-list">{transfers.map((transfer) => (
              <article className="transaction" key={transfer.id}>
                <div className="transaction-symbol transfer">⇄</div>
                <div className="transaction-info">
                  <strong>{transfer.fromAccountName} → {transfer.toAccountName}</strong>
                  <span>{transfer.note || 'Transferencia entre cuentas'}</span>
                  <time>{new Date(transfer.occurredOn + 'T12:00:00').toLocaleDateString('es-GT')}</time>
                </div>
                <strong className="transaction-amount">{formatMoney(transfer.amount, transfer.currency)}</strong>
              </article>
            ))}</div>
          )}
        </div>

        <aside className="panel form-panel">
          <p className="eyebrow">NUEVO TRASLADO</p><h2>Transferir entre cuentas</h2>
          <form onSubmit={submit}>
            <label>Cuenta de origen
              <select name="fromAccountId" value={form.fromAccountId} onChange={changeForm} required>
                <option value="">Selecciona la cuenta que envía</option>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}
              </select>
            </label>
            <label>Cuenta de destino
              <select name="toAccountId" value={form.toAccountId} onChange={changeForm} required>
                <option value="">Selecciona la cuenta que recibe</option>
                {destinations.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}
              </select>
            </label>
            {sourceAccount && <p className="hint">El monto se registra en {sourceAccount.currency}; ambas cuentas deben usar esa moneda.</p>}
            <div className="form-row">
              <label>Monto<input name="amount" value={form.amount} onChange={changeForm} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" placeholder="0.00" required /></label>
              <label>Fecha<input name="occurredOn" type="date" value={form.occurredOn} onChange={changeForm} required /></label>
            </div>
            <label>Descripción <span className="optional">opcional</span>
              <input name="note" value={form.note} onChange={changeForm} maxLength="500" placeholder="Ej. Traslado de ahorro" />
            </label>
            <button className="button primary" disabled={busy || accounts.length < 2}>{busy ? 'Guardando…' : 'Registrar transferencia'}</button>
            {accounts.length < 2 && <p className="hint">Necesitas al menos dos cuentas activas para transferir.</p>}
          </form>
        </aside>
      </section>
    </>
  );
}
