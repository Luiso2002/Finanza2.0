import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { formatMoney } from '../utils/finance';

const TYPES = [
  ['savings', 'Ahorro'],
  ['checking', 'Monetaria'],
  ['payroll', 'Planilla'],
  ['investment', 'Inversión'],
  ['cash', 'Efectivo'],
  ['other', 'Otra']
];
const EMPTY_ACCOUNT = {
  bankId: '',
  name: '',
  type: 'checking',
  accountLast4: '',
  currency: 'GTQ',
  openingBalance: '0'
};

export default function AccountsView() {
  const [accounts, setAccounts] = useState([]);
  const [banks, setBanks] = useState([]);
  const [form, setForm] = useState(EMPTY_ACCOUNT);
  const [bankName, setBankName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    try {
      const [accountResult, bankResult] = await Promise.all([
        apiRequest('/accounts'),
        apiRequest('/banks')
      ]);
      setAccounts(accountResult.data);
      setBanks(bankResult.data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  function changeForm(event) {
    setForm((old) => ({ ...old, [event.target.name]: event.target.value }));
  }

  async function submitBank(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await apiRequest('/banks', {
        method: 'POST',
        body: JSON.stringify({ name: bankName })
      });
      setBanks((old) => [...old, result.data].sort((a, b) => a.name.localeCompare(b.name)));
      setForm((old) => ({ ...old, bankId: String(result.data.id) }));
      setBankName('');
      setNotice('Banco agregado. Ya puedes registrar una cuenta.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitAccount(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/accounts', {
        method: 'POST',
        body: JSON.stringify({ ...form, accountLast4: form.accountLast4 || null })
      });
      setForm({ ...EMPTY_ACCOUNT, bankId: form.bankId });
      setNotice('Cuenta creada correctamente.');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const activeAccounts = accounts.filter((account) => account.isActive);

  return (
    <>
      <section className="intro">
        <div>
          <p className="eyebrow">TU ESPACIO FINANCIERO</p>
          <h1>Mis cuentas</h1>
          <p>Administra tus cuentas y consulta sus saldos.</p>
        </div>
        <div className="count">
          <strong>{activeAccounts.length}</strong>
          <span>{activeAccounts.length === 1 ? 'cuenta activa' : 'cuentas activas'}</span>
        </div>
      </section>

      {error && <div className="message error" role="alert">{error}</div>}
      {notice && <div className="message success" role="status">{notice}</div>}

      <section className="layout">
        <div className="panel account-panel">
          <div className="panel-title">
            <div><p className="eyebrow">RESUMEN</p><h2>Cuentas registradas</h2></div>
            <button className="button light" type="button" onClick={refresh} disabled={loading}>Actualizar</button>
          </div>
          {loading ? <div className="empty">Cargando cuentas…</div> : activeAccounts.length === 0 ? (
            <div className="empty"><div className="empty-symbol">＋</div><h3>Aún no tienes cuentas</h3><p>Agrega un banco y registra tu primera cuenta.</p></div>
          ) : (
            <div className="accounts">
              {activeAccounts.map((account) => (
                <article className="account" key={account.id}>
                  <div className="account-heading">
                    <span className="account-icon">{account.type === 'cash' ? 'Q' : 'B'}</span>
                    <div className="account-name">
                      <h3>{account.name}</h3>
                      <p>{account.bankName} · {TYPES.find(([id]) => id === account.type)?.[1] || account.type}</p>
                    </div>
                    <span className="currency">{account.currency}</span>
                  </div>
                  <p className="balance-label">Saldo actual</p>
                  <p className="balance">{formatMoney(account.balance, account.currency)}</p>
                  {account.accountLast4 && <p className="last4">•••• {account.accountLast4}</p>}
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="side">
          <section className="panel form-panel">
            <p className="eyebrow">NUEVO REGISTRO</p><h2>Agregar cuenta</h2>
            <form onSubmit={submitAccount}>
              <label>Banco
                <select name="bankId" value={form.bankId} onChange={changeForm} required>
                  <option value="">Selecciona un banco</option>
                  {banks.map((bank) => <option key={bank.id} value={bank.id}>{bank.name}</option>)}
                </select>
              </label>
              <label>Nombre de la cuenta
                <input name="name" value={form.name} onChange={changeForm} placeholder="Ej. Cuenta principal" maxLength="120" required />
              </label>
              <div className="form-row">
                <label>Tipo
                  <select name="type" value={form.type} onChange={changeForm}>
                    {TYPES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </label>
                <label>Moneda
                  <select name="currency" value={form.currency} onChange={changeForm}>
                    <option value="GTQ">GTQ · Quetzal</option><option value="USD">USD · Dólar</option>
                  </select>
                </label>
              </div>
              <div className="form-row">
                <label>Últimos 4 dígitos <span className="optional">opcional</span>
                  <input name="accountLast4" value={form.accountLast4} onChange={changeForm} inputMode="numeric" pattern="[0-9]{4}" maxLength="4" placeholder="0000" />
                </label>
                <label>Saldo inicial
                  <input name="openingBalance" value={form.openingBalance} onChange={changeForm} inputMode="decimal" pattern="-?[0-9]+(\.[0-9]{1,2})?" required />
                </label>
              </div>
              <button className="button primary" disabled={busy || banks.length === 0}>{busy ? 'Guardando…' : 'Crear cuenta'}</button>
              {banks.length === 0 && <p className="hint">Primero registra un banco abajo.</p>}
            </form>
          </section>

          <section className="panel bank-panel">
            <p className="eyebrow">REQUERIDO PARA LA CUENTA</p><h2>Agregar banco</h2>
            <p className="hint">La cuenta debe pertenecer a un banco.</p>
            <form className="bank-form" onSubmit={submitBank}>
              <label className="sr-only" htmlFor="bankName">Nombre del banco</label>
              <input id="bankName" value={bankName} onChange={(event) => setBankName(event.target.value)} placeholder="Ej. Banco local" maxLength="120" required />
              <button className="button secondary" disabled={busy}>{busy ? '…' : 'Agregar'}</button>
            </form>
          </section>
        </aside>
      </section>
    </>
  );
}
