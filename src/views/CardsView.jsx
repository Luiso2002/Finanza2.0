import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const EMPTY_CARD = {
  bankId: '',
  name: '',
  type: 'debit',
  last4: '',
  accountId: '',
  creditLimit: '',
  statementDay: '',
  dueDay: '',
  interestRate: '',
  openingDebt: '0'
};

function amount(value) {
  return new Intl.NumberFormat('es-GT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(value || 0));
}

export default function CardsView() {
  const [cards, setCards] = useState([]);
  const [banks, setBanks] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(EMPTY_CARD);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    try {
      const [cardResult, optionsResult] = await Promise.all([
        apiRequest('/cards'),
        apiRequest('/cards/options')
      ]);
      setCards(cardResult.data);
      setBanks(optionsResult.data.banks);
      setAccounts(optionsResult.data.accounts);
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
      ...(name === 'bankId' || name === 'type' ? { accountId: '' } : {})
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const payload = {
      ...form,
      last4: form.last4 || null,
      accountId: form.type === 'debit' ? form.accountId : null,
      creditLimit: form.type === 'credit' ? form.creditLimit : null,
      statementDay: form.type === 'credit' && form.statementDay ? Number(form.statementDay) : null,
      dueDay: form.type === 'credit' && form.dueDay ? Number(form.dueDay) : null,
      interestRate: form.type === 'credit' && form.interestRate ? form.interestRate : null,
      openingDebt: form.type === 'credit' ? form.openingDebt : '0'
    };

    try {
      await apiRequest('/cards', { method: 'POST', body: JSON.stringify(payload) });
      setForm({ ...EMPTY_CARD, bankId: form.bankId });
      setNotice('Tarjeta registrada correctamente.');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const bankAccounts = accounts.filter((account) => String(account.bankId) === form.bankId);

  return (
    <>
      <section className="intro">
        <div>
          <p className="eyebrow">TU ESPACIO FINANCIERO</p>
          <h1>Tarjetas</h1>
          <p>Consulta tus tarjetas de débito y crédito.</p>
        </div>
        <div className="count">
          <strong>{cards.length}</strong>
          <span>{cards.length === 1 ? 'tarjeta' : 'tarjetas'}</span>
        </div>
      </section>

      {error && <div className="message error" role="alert">{error}</div>}
      {notice && <div className="message success" role="status">{notice}</div>}

      <section className="layout">
        <div className="panel account-panel">
          <div className="panel-title">
            <div><p className="eyebrow">RESUMEN</p><h2>Mis tarjetas</h2></div>
            <button className="button light" type="button" onClick={refresh} disabled={loading}>Actualizar</button>
          </div>
          {loading ? <div className="empty">Cargando tarjetas…</div> : cards.length === 0 ? (
            <div className="empty"><div className="empty-symbol">▱</div><h3>Aún no tienes tarjetas</h3><p>Agrega una tarjeta para comenzar a consultar su información.</p></div>
          ) : (
            <div className="card-list">
              {cards.map((card) => (
                <article className="card-item" key={card.id}>
                  <div className="account-heading">
                    <span className="account-icon">{card.type === 'credit' ? 'C' : 'D'}</span>
                    <div className="account-name"><h3>{card.name}</h3><p>{card.bankName} · {card.type === 'credit' ? 'Crédito' : 'Débito'}</p></div>
                    {card.last4 && <span className="currency">•••• {card.last4}</span>}
                  </div>

                  {card.type === 'debit' ? (
                    <div className="card-info">
                      <span>Cuenta asociada</span>
                      <strong>{card.accountName || 'Sin cuenta vinculada'}</strong>
                    </div>
                  ) : (
                    <>
                      <div className="card-metrics">
                        <div><span>Límite</span><strong>{amount(card.creditLimit)}</strong></div>
                        <div><span>Deuda actual</span><strong>{amount(card.currentDebt)}</strong></div>
                        <div><span>Disponible</span><strong>{amount(card.availableCredit)}</strong></div>
                      </div>
                      {(card.statementDay || card.dueDay) && (
                        <div className="card-info">
                          <span>Corte: {card.statementDay || '—'} · Pago: {card.dueDay || '—'}</span>
                          {card.dueDate && <strong>Próximo pago: {new Date(card.dueDate + 'T12:00:00').toLocaleDateString('es-GT')}{card.daysToDue !== null ? ' · ' + card.daysToDue + ' días' : ''}</strong>}
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="panel form-panel">
          <p className="eyebrow">NUEVO REGISTRO</p><h2>Agregar tarjeta</h2>
          <form onSubmit={submit}>
            <label>Banco
              <select name="bankId" value={form.bankId} onChange={changeForm} required>
                <option value="">Selecciona un banco</option>
                {banks.map((bank) => <option key={bank.id} value={bank.id}>{bank.name}</option>)}
              </select>
            </label>
            <label>Nombre de la tarjeta
              <input name="name" value={form.name} onChange={changeForm} placeholder="Ej. Visa principal" maxLength="120" required />
            </label>
            <div className="form-row">
              <label>Tipo
                <select name="type" value={form.type} onChange={changeForm}>
                  <option value="debit">Débito</option>
                  <option value="credit">Crédito</option>
                </select>
              </label>
              <label>Últimos 4 dígitos <span className="optional">opcional</span>
                <input name="last4" value={form.last4} onChange={changeForm} inputMode="numeric" pattern="[0-9]{4}" maxLength="4" placeholder="0000" />
              </label>
            </div>

            {form.type === 'debit' ? (
              <label>Cuenta asociada
                <select name="accountId" value={form.accountId} onChange={changeForm} required>
                  <option value="">Selecciona la cuenta</option>
                  {bankAccounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}
                </select>
              </label>
            ) : (
              <>
                <label>Límite de crédito
                  <input name="creditLimit" value={form.creditLimit} onChange={changeForm} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" placeholder="0.00" required />
                </label>
                <div className="form-row">
                  <label>Día de corte <span className="optional">opcional</span>
                    <input name="statementDay" type="number" min="1" max="31" value={form.statementDay} onChange={changeForm} placeholder="1–31" />
                  </label>
                  <label>Día de pago <span className="optional">opcional</span>
                    <input name="dueDay" type="number" min="1" max="31" value={form.dueDay} onChange={changeForm} placeholder="1–31" />
                  </label>
                </div>
                <div className="form-row">
                  <label>Deuda inicial
                    <input name="openingDebt" value={form.openingDebt} onChange={changeForm} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" required />
                  </label>
                  <label>Interés anual (%) <span className="optional">opcional</span>
                    <input name="interestRate" value={form.interestRate} onChange={changeForm} inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,3})?" placeholder="0.000" />
                  </label>
                </div>
                <p className="hint">La moneda no está definida en la tabla de tarjetas; los importes se muestran como valores numéricos.</p>
              </>
            )}

            <button className="button primary" disabled={busy || banks.length === 0 || (form.type === 'debit' && bankAccounts.length === 0)}>
              {busy ? 'Guardando…' : 'Guardar tarjeta'}
            </button>
            {banks.length === 0 && <p className="hint">Primero registra un banco.</p>}
            {form.type === 'debit' && banks.length > 0 && bankAccounts.length === 0 && <p className="hint">Ese banco no tiene una cuenta activa asociada.</p>}
          </form>
        </aside>
      </section>
    </>
  );
}
