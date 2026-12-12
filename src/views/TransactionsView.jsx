import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { formatMoney, localDate } from '../utils/finance';

const EMPTY_TRANSACTION = {
  kind: 'expense',
  accountId: '',
  fundId: '',
  categoryId: '',
  amount: '',
  occurredOn: localDate(),
  description: ''
};

export default function TransactionsView() {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [funds, setFunds] = useState([]);
  const [form, setForm] = useState(EMPTY_TRANSACTION);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    try {
      const [transactionResult, optionsResult] = await Promise.all([
        apiRequest('/transactions'),
        apiRequest('/transactions/options')
      ]);
      setTransactions(transactionResult.data);
      setAccounts(optionsResult.data.accounts);
      setFunds(optionsResult.data.funds);
      setCategories(optionsResult.data.categories);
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
      ...(name === 'kind' ? { categoryId: '' } : {}),
      ...(name === 'accountId' ? { fundId: '' } : {})
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/transactions', { method: 'POST', body: JSON.stringify(form) });
      setForm({ ...EMPTY_TRANSACTION, accountId: form.accountId });
      setNotice('Movimiento registrado correctamente.');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const matchingCategories = categories.filter((category) => category.kind === form.kind);
  const matchingFunds = funds.filter((fund) => String(fund.accountId) === String(form.accountId));
  const categoryName = (category) => {
    if (!category.parentId) return category.name;
    const parent = categories.find((item) => String(item.id) === String(category.parentId));
    return parent ? parent.name + ' / ' + category.name : category.name;
  };

  return (
    <>
      <section className="intro">
        <div><p className="eyebrow">TU ESPACIO FINANCIERO</p><h1>Movimientos</h1><p>Registra y revisa tus ingresos y gastos.</p></div>
        <div className="count"><strong>{transactions.length}</strong><span>{transactions.length === 1 ? 'movimiento' : 'movimientos'}</span></div>
      </section>

      {error && <div className="message error" role="alert">{error}</div>}
      {notice && <div className="message success" role="status">{notice}</div>}

      <section className="layout">
        <div className="panel account-panel">
          <div className="panel-title"><div><p className="eyebrow">ACTIVIDAD</p><h2>Últimos movimientos</h2></div><button className="button light" type="button" onClick={refresh} disabled={loading}>Actualizar</button></div>
          {loading ? <div className="empty">Cargando movimientos…</div> : transactions.length === 0 ? (
            <div className="empty"><div className="empty-symbol">↕</div><h3>Aún no hay movimientos</h3><p>Registra un ingreso o gasto desde el formulario.</p></div>
          ) : (
            <div className="transaction-list">{transactions.map((transaction) => (
              <article className="transaction" key={transaction.id}>
                <div className={'transaction-symbol ' + transaction.kind}>{transaction.kind === 'income' ? '＋' : '−'}</div>
                <div className="transaction-info">
                  <strong>{transaction.description || (transaction.kind === 'income' ? 'Ingreso' : 'Gasto')}</strong>
                  <span>{transaction.accountName || transaction.creditCardName}{transaction.categoryName ? ' · ' + transaction.categoryName : ''}{transaction.fundName ? ' · ' + transaction.fundName : ''}</span>
                  <time>{new Date(transaction.occurredOn + 'T12:00:00').toLocaleDateString('es-GT')}</time>
                </div>
                <strong className={'transaction-amount ' + transaction.kind}>{transaction.kind === 'income' ? '+' : '−'}{formatMoney(transaction.amount, transaction.currency)}</strong>
              </article>
            ))}</div>
          )}
        </div>

        <aside className="panel form-panel transaction-form-panel">
          <p className="eyebrow">NUEVO REGISTRO</p><h2>Agregar movimiento</h2>
          <form onSubmit={submit}>
            <label>Tipo de movimiento
              <select name="kind" value={form.kind} onChange={changeForm}><option value="expense">Gasto</option><option value="income">Ingreso</option></select>
            </label>
            <label>Cuenta
              <select name="accountId" value={form.accountId} onChange={changeForm} required>
                <option value="">Selecciona una cuenta</option>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}
              </select>
            </label>
            {form.accountId && matchingFunds.length > 0 && <label>Apartado <span className="optional">opcional</span>
              <select name="fundId" value={form.fundId} onChange={changeForm}><option value="">Sin apartado</option>{matchingFunds.map((fund) => <option key={fund.id} value={fund.id}>{fund.name}</option>)}</select>
            </label>}
            <label>Categoría
              <select name="categoryId" value={form.categoryId} onChange={changeForm}>
                <option value="">Sin categoría</option>
                {matchingCategories.map((category) => {
                  const parent = categories.find((item) => String(item.id) === String(category.parentId));
                  return <option key={category.id} value={category.id}>{parent ? parent.name + ' / ' + category.name : categoryName(category)}</option>;
                })}
              </select>
            </label>
            <div className="form-row">
              <label>Monto<input name="amount" value={form.amount} onChange={changeForm} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" placeholder="0.00" required /></label>
              <label>Fecha<input name="occurredOn" type="date" value={form.occurredOn} onChange={changeForm} required /></label>
            </div>
            <label>Descripción <span className="optional">opcional</span>
              <input name="description" value={form.description} onChange={changeForm} maxLength="500" placeholder="Ej. Compra de alimentos" />
            </label>
            <button className="button primary" disabled={busy || accounts.length === 0}>{busy ? 'Guardando…' : 'Guardar movimiento'}</button>
            {accounts.length === 0 && <p className="hint">Primero crea una cuenta para registrar movimientos.</p>}
          </form>
        </aside>
      </section>
    </>
  );
}
