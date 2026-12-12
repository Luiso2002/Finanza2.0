import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api';
import { formatMoney, localDate } from '../utils/finance';

const newFund = { accountId: '', name: '', purpose: '', targetAmount: '' };
const newAllocation = { accountId: '', fromFundId: '', toFundId: '', amount: '', occurredOn: localDate(), note: '' };

export default function FundsView() {
  const [data, setData] = useState({ accounts: [], funds: [], allocations: [] });
  const [selectedAccount, setSelectedAccount] = useState('');
  const [fundForm, setFundForm] = useState(newFund);
  const [allocation, setAllocation] = useState(newAllocation);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    try {
      const result = await apiRequest('/funds');
      setData(result.data);
      const nextAccount = selectedAccount || String(result.data.accounts[0]?.id || '');
      setSelectedAccount(nextAccount);
      setFundForm((old) => ({ ...old, accountId: old.accountId || nextAccount }));
      setAllocation((old) => ({ ...old, accountId: old.accountId || nextAccount }));
      setError('');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);

  const account = data.accounts.find((item) => String(item.id) === selectedAccount);
  const funds = useMemo(() => data.funds.filter((item) => String(item.accountId) === selectedAccount && item.isActive), [data.funds, selectedAccount]);
  const selectedFunds = data.funds.filter((item) => String(item.accountId) === allocation.accountId && item.isActive);

  function changeAccount(value) {
    setSelectedAccount(value);
    setFundForm((old) => ({ ...old, accountId: value }));
    setAllocation((old) => ({ ...old, accountId: value, fromFundId: '', toFundId: '' }));
  }

  async function submitFund(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      await apiRequest('/funds', { method: 'POST', body: JSON.stringify(fundForm) });
      setFundForm({ ...newFund, accountId: selectedAccount }); setNotice('Apartado creado.'); await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function submitAllocation(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      await apiRequest('/funds/allocations', { method: 'POST', body: JSON.stringify({ ...allocation, fromFundId: allocation.fromFundId || null, toFundId: allocation.toFundId || null }) });
      setAllocation((old) => ({ ...newAllocation, accountId: old.accountId })); setNotice('Asignación registrada; el saldo bancario no cambió.'); await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const fundLabel = (id) => data.funds.find((item) => String(item.id) === String(id))?.name || 'Sin asignar';
  return <>
    <section className="intro"><div><p className="eyebrow">DINERO CON PROPÓSITO</p><h1>Apartados</h1><p>Separa el dinero de una cuenta por propósito sin moverlo en el banco.</p></div><div className="count"><strong>{funds.length}</strong><span>{funds.length === 1 ? 'apartado' : 'apartados'}</span></div></section>
    {error && <div className="message error" role="alert">{error}</div>}{notice && <div className="message success" role="status">{notice}</div>}
    <section className="panel form-panel" style={{ marginBottom: 16 }}><label>Cuenta que quieres organizar<select value={selectedAccount} onChange={(event) => changeAccount(event.target.value)}><option value="">Selecciona una cuenta</option>{data.accounts.map((item) => <option key={item.id} value={item.id}>{item.bank} · {item.name}</option>)}</select></label>
      {account && <div className="form-row"><p className="hint">Saldo total: <strong>{formatMoney(account.totalBalance, account.currency)}</strong></p><p className="hint">Sin asignar: <strong>{formatMoney(account.unassigned, account.currency)}</strong></p><p className="hint">En apartados: <strong>{formatMoney(account.inFunds, account.currency)}</strong></p></div>}
    </section>
    {error || notice ? null : null}
    <section className="layout">
      <div className="panel account-panel"><div className="panel-title"><div><p className="eyebrow">RESUMEN</p><h2>Apartados de la cuenta</h2></div><button className="button light" type="button" onClick={refresh} disabled={loading}>Actualizar</button></div>
        {loading ? <div className="empty">Cargando apartados…</div> : !account ? <div className="empty"><h3>Selecciona una cuenta</h3></div> : funds.length === 0 ? <div className="empty"><div className="empty-symbol">▤</div><h3>Aún no hay apartados</h3><p>Crea uno para separar dinero por propósito.</p></div> : <div className="transaction-list">{funds.map((fund) => <article className="transaction" key={fund.id}><div className="transaction-symbol income">◎</div><div className="transaction-info"><strong>{fund.name}</strong><span>{fund.purpose || 'Sin descripción'}{fund.targetAmount ? ' · Meta ' + formatMoney(fund.targetAmount, fund.currency) : ''}</span></div><strong className="transaction-amount">{formatMoney(fund.balance, fund.currency)}</strong></article>)}</div>}
        <div className="panel-title" style={{ marginTop: 24 }}><div><p className="eyebrow">HISTORIAL</p><h2>Últimas asignaciones</h2></div></div>
        {data.allocations.filter((item) => String(item.accountId) === selectedAccount).slice(0, 8).map((item) => <article className="transaction" key={item.id}><div className="transaction-symbol transfer">⇄</div><div className="transaction-info"><strong>{fundLabel(item.fromFundId)} → {fundLabel(item.toFundId)}</strong><span>{item.note || 'Asignación interna'}</span><time>{new Date(item.occurredOn + 'T12:00:00').toLocaleDateString('es-GT')}</time></div><strong className="transaction-amount">{formatMoney(item.amount, item.currency)}</strong></article>)}
      </div>
      <aside className="panel form-panel"><p className="eyebrow">CONFIGURAR</p><h2>Crear apartado</h2><form onSubmit={submitFund}><label>Cuenta<select name="accountId" value={fundForm.accountId} onChange={(e) => setFundForm({ ...fundForm, accountId: e.target.value })} required><option value="">Selecciona una cuenta</option>{data.accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Nombre<input value={fundForm.name} onChange={(e) => setFundForm({ ...fundForm, name: e.target.value })} maxLength="100" placeholder="Ej. Ahorro de papá" required /></label><label>Propósito <span className="optional">opcional</span><input value={fundForm.purpose} onChange={(e) => setFundForm({ ...fundForm, purpose: e.target.value })} maxLength="500" placeholder="Dinero que debo mantener reservado" /></label><label>Meta <span className="optional">opcional</span><input value={fundForm.targetAmount} onChange={(e) => setFundForm({ ...fundForm, targetAmount: e.target.value })} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" placeholder="0.00" /></label><button className="button primary" disabled={busy || data.accounts.length === 0}>Crear apartado</button></form>
        <hr /><p className="eyebrow">MOVER DINERO ASIGNADO</p><h2>Asignar dinero</h2><form onSubmit={submitAllocation}><label>Cuenta<select value={allocation.accountId} onChange={(e) => setAllocation({ ...allocation, accountId: e.target.value, fromFundId: '', toFundId: '' })} required><option value="">Selecciona una cuenta</option>{data.accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Desde<select value={allocation.fromFundId} onChange={(e) => setAllocation({ ...allocation, fromFundId: e.target.value, ...(e.target.value === allocation.toFundId ? { toFundId: '' } : {}) })}><option value="">Dinero sin asignar</option>{selectedFunds.map((item) => <option key={item.id} value={item.id}>{item.name} · {formatMoney(item.balance, item.currency)}</option>)}</select></label><label>Hacia<select value={allocation.toFundId} onChange={(e) => setAllocation({ ...allocation, toFundId: e.target.value })}><option value="">Dinero sin asignar</option>{selectedFunds.filter((item) => String(item.id) !== allocation.fromFundId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="form-row"><label>Monto<input value={allocation.amount} onChange={(e) => setAllocation({ ...allocation, amount: e.target.value })} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" placeholder="0.00" required /></label><label>Fecha<input type="date" value={allocation.occurredOn} onChange={(e) => setAllocation({ ...allocation, occurredOn: e.target.value })} required /></label></div><label>Nota <span className="optional">opcional</span><input value={allocation.note} onChange={(e) => setAllocation({ ...allocation, note: e.target.value })} maxLength="500" placeholder="Ej. Apartado mensual" /></label><button className="button primary" disabled={busy || !allocation.accountId || (!allocation.fromFundId && !allocation.toFundId) || (allocation.fromFundId && allocation.fromFundId === allocation.toFundId)}>{busy ? 'Guardando…' : 'Registrar asignación'}</button><p className="hint">El dinero asignado debe existir en la cuenta o apartado de origen.</p></form>
      </aside>
    </section>
  </>;
}
