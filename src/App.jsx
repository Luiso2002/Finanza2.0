import { useEffect, useState } from 'react';
import AccountsView from './views/AccountsView';
import CardsView from './views/CardsView';
import FundsView from './views/FundsView';
import CardPurchasesView from './views/CardPurchasesView';
import TransactionsView from './views/TransactionsView';
import TransfersView from './views/TransfersView';
import { apiRequest } from './services/api';
import './App.css';

const sections = [
  ['accounts', 'Cuentas'],
  ['transactions', 'Movimientos'],
  ['transfers', 'Transferencias'],
  ['cards', 'Tarjetas'],
  ['cardPurchases', 'Compras con crédito'],
  ['funds', 'Apartados']
];

export default function App() {
  const [section, setSection] = useState('accounts');
  const [dbStatus, setDbStatus] = useState('checking');

  useEffect(() => {
    apiRequest('/health')
      .then(() => setDbStatus('connected'))
      .catch(() => setDbStatus('disconnected'));
  }, []);

  const connectionClass = dbStatus === 'connected'
    ? 'online'
    : dbStatus === 'checking'
      ? 'checking'
      : 'offline';

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark">F</span>
          finanzas<span className="brand-period">.</span>
        </a>
        <div className={'connection ' + connectionClass}>
          <span className="dot" />
          {dbStatus === 'checking'
            ? 'Comprobando conexión'
            : dbStatus === 'connected'
              ? 'PostgreSQL conectado'
              : 'Sin conexión con PostgreSQL'}
        </div>
      </header>

      <nav className="tabs" aria-label="Secciones de la aplicación">
        {sections.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={section === id ? 'tab active' : 'tab'}
            onClick={() => setSection(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {section === 'accounts' && <AccountsView />}
      {section === 'transactions' && <TransactionsView />}
      {section === 'transfers' && <TransfersView />}
      {section === 'cards' && <CardsView />}
      {section === 'funds' && <FundsView />}
      {section === 'cardPurchases' && <CardPurchasesView />}

      <footer>
        <span>Finanzas personales</span>
        <span>Los saldos se calculan desde los movimientos registrados.</span>
      </footer>
    </main>
  );
}
