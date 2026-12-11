import { useEffect, useState } from 'react'
import './App.css'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')
const TYPES = [['savings', 'Ahorro'], ['checking', 'Monetaria'], ['payroll', 'Planilla'], ['investment', 'Inversión'], ['cash', 'Efectivo'], ['other', 'Otra']]
const EMPTY_ACCOUNT = { bankId: '', name: '', type: 'checking', accountLast4: '', currency: 'GTQ', openingBalance: '0' }
const localDate = () => {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}
const EMPTY_TRANSACTION = { kind: 'expense', accountId: '', categoryId: '', amount: '', occurredOn: localDate(), description: '' }

async function request(path, options = {}) {
  const response = await fetch(API_BASE + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'No se pudo completar la solicitud.')
  return payload
}

function money(amount, currency) {
  try {
    return new Intl.NumberFormat('es-GT', { style: 'currency', currency }).format(Number(amount))
  } catch {
    return currency + ' ' + amount
  }
}

export default function App() {
  const [section, setSection] = useState('accounts')
  const [accounts, setAccounts] = useState([])
  const [banks, setBanks] = useState([])
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [accountForm, setAccountForm] = useState(EMPTY_ACCOUNT)
  const [transactionForm, setTransactionForm] = useState(EMPTY_TRANSACTION)
  const [bankName, setBankName] = useState('')
  const [dbStatus, setDbStatus] = useState('checking')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function refresh() {
    setLoading(true)
    try {
      const [accountData, bankData, transactionData, optionsData] = await Promise.all([
        request('/accounts'),
        request('/banks'),
        request('/transactions'),
        request('/transactions/options')
      ])
      setAccounts(accountData.data)
      setBanks(bankData.data)
      setTransactions(transactionData.data)
      setCategories(optionsData.data.categories)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    request('/health')
      .then(() => setDbStatus('connected'))
      .catch(() => setDbStatus('disconnected'))
    refresh()
  }, [])

  function changeAccountForm(event) {
    setAccountForm((old) => ({ ...old, [event.target.name]: event.target.value }))
  }

  function changeTransactionForm(event) {
    const { name, value } = event.target
    setTransactionForm((old) => ({
      ...old,
      [name]: value,
      ...(name === 'kind' ? { categoryId: '' } : {})
    }))
  }

  async function submitBank(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await request('/banks', { method: 'POST', body: JSON.stringify({ name: bankName }) })
      setBanks((old) => [...old, result.data].sort((a, b) => a.name.localeCompare(b.name)))
      setAccountForm((old) => ({ ...old, bankId: String(result.data.id) }))
      setBankName('')
      setNotice('Banco agregado. Ya puedes registrar una cuenta.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function submitAccount(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await request('/accounts', {
        method: 'POST',
        body: JSON.stringify({ ...accountForm, accountLast4: accountForm.accountLast4 || null })
      })
      setAccountForm({ ...EMPTY_ACCOUNT, bankId: accountForm.bankId })
      setNotice('Cuenta creada correctamente.')
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function submitTransaction(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await request('/transactions', {
        method: 'POST',
        body: JSON.stringify(transactionForm)
      })
      setTransactionForm({ ...EMPTY_TRANSACTION, accountId: transactionForm.accountId })
      setNotice('Movimiento registrado correctamente.')
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const activeAccounts = accounts.filter((account) => account.isActive)
  const filteredCategories = categories.filter((category) => category.kind === transactionForm.kind)
  const categoryName = (category) => {
    if (!category.parentId) return category.name
    const parent = categories.find((item) => String(item.id) === String(category.parentId))
    return parent ? parent.name + ' / ' + category.name : category.name
  }
  const connection = dbStatus === 'connected' ? 'online' : dbStatus === 'checking' ? 'checking' : 'offline'

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/"><span className="brand-mark">F</span> finanzas<span className="brand-period">.</span></a>
        <div className={'connection ' + connection}><span className="dot" />{dbStatus === 'checking' ? 'Comprobando conexión' : dbStatus === 'connected' ? 'PostgreSQL conectado' : 'Sin conexión con PostgreSQL'}</div>
      </header>

      <section className="intro">
        <div><p className="eyebrow">TU ESPACIO FINANCIERO</p><h1>{section === 'accounts' ? 'Mis cuentas' : 'Movimientos'}</h1><p>{section === 'accounts' ? 'Administra tus cuentas y consulta sus saldos.' : 'Registra y revisa tus ingresos y gastos.'}</p></div>
        <div className="count"><strong>{section === 'accounts' ? activeAccounts.length : transactions.length}</strong><span>{section === 'accounts' ? (activeAccounts.length === 1 ? 'cuenta activa' : 'cuentas activas') : (transactions.length === 1 ? 'movimiento' : 'movimientos')}</span></div>
      </section>

      <nav className="tabs" aria-label="Secciones de la aplicación">
        <button className={section === 'accounts' ? 'tab active' : 'tab'} onClick={() => { setSection('accounts'); setError(''); setNotice('') }}>Cuentas</button>
        <button className={section === 'transactions' ? 'tab active' : 'tab'} onClick={() => { setSection('transactions'); setError(''); setNotice('') }}>Movimientos</button>
      </nav>

      {error && <div className="message error" role="alert">{error}</div>}
      {notice && <div className="message success" role="status">{notice}</div>}

      {section === 'accounts' ? (
        <section className="layout">
          <div className="panel account-panel">
            <div className="panel-title"><div><p className="eyebrow">RESUMEN</p><h2>Cuentas registradas</h2></div><button className="button light" onClick={refresh} disabled={loading}>Actualizar</button></div>
            {loading ? <div className="empty">Cargando cuentas…</div> : activeAccounts.length === 0 ? (
              <div className="empty"><div className="empty-symbol">＋</div><h3>Aún no tienes cuentas</h3><p>Agrega un banco y registra tu primera cuenta.</p></div>
            ) : <div className="accounts">{activeAccounts.map((account) => (
              <article className="account" key={account.id}>
                <div className="account-heading"><span className="account-icon">{account.type === 'cash' ? 'Q' : 'B'}</span><div className="account-name"><h3>{account.name}</h3><p>{account.bankName} · {TYPES.find(([id]) => id === account.type)?.[1] || account.type}</p></div><span className="currency">{account.currency}</span></div>
                <p className="balance-label">Saldo actual</p><p className="balance">{money(account.balance, account.currency)}</p>
                {account.accountLast4 && <p className="last4">•••• {account.accountLast4}</p>}
              </article>
            ))}</div>}
          </div>

          <aside className="side">
            <section className="panel form-panel">
              <p className="eyebrow">NUEVO REGISTRO</p><h2>Agregar cuenta</h2>
              <form onSubmit={submitAccount}>
                <label>Banco<select name="bankId" value={accountForm.bankId} onChange={changeAccountForm} required><option value="">Selecciona un banco</option>{banks.map((bank) => <option key={bank.id} value={bank.id}>{bank.name}</option>)}</select></label>
                <label>Nombre de la cuenta<input name="name" value={accountForm.name} onChange={changeAccountForm} placeholder="Ej. Cuenta principal" maxLength="120" required /></label>
                <div className="form-row">
                  <label>Tipo<select name="type" value={accountForm.type} onChange={changeAccountForm}>{TYPES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
                  <label>Moneda<select name="currency" value={accountForm.currency} onChange={changeAccountForm}><option value="GTQ">GTQ · Quetzal</option><option value="USD">USD · Dólar</option></select></label>
                </div>
                <div className="form-row">
                  <label>Últimos 4 dígitos <span className="optional">opcional</span><input name="accountLast4" value={accountForm.accountLast4} onChange={changeAccountForm} inputMode="numeric" pattern="[0-9]{4}" maxLength="4" placeholder="0000" /></label>
                  <label>Saldo inicial<input name="openingBalance" value={accountForm.openingBalance} onChange={changeAccountForm} inputMode="decimal" pattern="-?[0-9]+(\.[0-9]{1,2})?" required /></label>
                </div>
                <button className="button primary" disabled={busy || banks.length === 0}>{busy ? 'Guardando…' : 'Crear cuenta'}</button>
                {banks.length === 0 && <p className="hint">Primero registra un banco abajo.</p>}
              </form>
            </section>

            <section className="panel bank-panel">
              <p className="eyebrow">REQUERIDO PARA LA CUENTA</p><h2>Agregar banco</h2><p className="hint">La cuenta debe pertenecer a un banco.</p>
              <form className="bank-form" onSubmit={submitBank}>
                <label className="sr-only" htmlFor="bankName">Nombre del banco</label><input id="bankName" value={bankName} onChange={(event) => setBankName(event.target.value)} placeholder="Ej. Banco local" maxLength="120" required />
                <button className="button secondary" disabled={busy}>{busy ? '…' : 'Agregar'}</button>
              </form>
            </section>
          </aside>
        </section>
      ) : (
        <section className="layout">
          <div className="panel account-panel">
            <div className="panel-title"><div><p className="eyebrow">ACTIVIDAD</p><h2>Últimos movimientos</h2></div><button className="button light" onClick={refresh} disabled={loading}>Actualizar</button></div>
            {loading ? <div className="empty">Cargando movimientos…</div> : transactions.length === 0 ? (
              <div className="empty"><div className="empty-symbol">↕</div><h3>Aún no hay movimientos</h3><p>Registra un ingreso o gasto desde el formulario.</p></div>
            ) : <div className="transaction-list">{transactions.map((transaction) => (
              <article className="transaction" key={transaction.id}>
                <div className={'transaction-symbol ' + transaction.kind}>{transaction.kind === 'income' ? '＋' : '−'}</div>
                <div className="transaction-info"><strong>{transaction.description || (transaction.kind === 'income' ? 'Ingreso' : 'Gasto')}</strong><span>{transaction.accountName}{transaction.categoryName ? ' · ' + transaction.categoryName : ''}</span><time>{new Date(transaction.occurredOn + 'T12:00:00').toLocaleDateString('es-GT')}</time></div>
                <strong className={'transaction-amount ' + transaction.kind}>{transaction.kind === 'income' ? '+' : '−'}{money(transaction.amount, transaction.currency)}</strong>
              </article>
            ))}</div>}
          </div>

          <aside className="panel form-panel transaction-form-panel">
            <p className="eyebrow">NUEVO REGISTRO</p><h2>Agregar movimiento</h2>
            <form onSubmit={submitTransaction}>
              <label>Tipo de movimiento<select name="kind" value={transactionForm.kind} onChange={changeTransactionForm}><option value="expense">Gasto</option><option value="income">Ingreso</option></select></label>
              <label>Cuenta<select name="accountId" value={transactionForm.accountId} onChange={changeTransactionForm} required><option value="">Selecciona una cuenta</option>{activeAccounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}</select></label>
              <label>Categoría<select name="categoryId" value={transactionForm.categoryId} onChange={changeTransactionForm}><option value="">Sin categoría</option>{filteredCategories.map((category) => <option key={category.id} value={category.id}>{categoryName(category)}</option>)}</select></label>
              <div className="form-row">
                <label>Monto<input name="amount" value={transactionForm.amount} onChange={changeTransactionForm} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" placeholder="0.00" required /></label>
                <label>Fecha<input name="occurredOn" type="date" value={transactionForm.occurredOn} onChange={changeTransactionForm} required /></label>
              </div>
              <label>Descripción <span className="optional">opcional</span><input name="description" value={transactionForm.description} onChange={changeTransactionForm} maxLength="500" placeholder="Ej. Compra de alimentos" /></label>
              <button className="button primary" disabled={busy || activeAccounts.length === 0}>{busy ? 'Guardando…' : 'Guardar movimiento'}</button>
              {activeAccounts.length === 0 && <p className="hint">Primero crea una cuenta para registrar movimientos.</p>}
            </form>
          </aside>
        </section>
      )}

      <footer><span>Finanzas personales</span><span>Los saldos se calculan desde los movimientos registrados.</span></footer>
    </main>
  )
}

