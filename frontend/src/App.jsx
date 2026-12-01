import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { walletApi } from './api/walletApi.js';
import AuthScreen from './components/AuthScreen.jsx';
import BalanceCard, { formatCurrency } from './components/BalanceCard.jsx';
import ActionModal from './components/ActionModal.jsx';
import TransactionList from './components/TransactionList.jsx';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('wallet_token'));
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [activeAction, setActiveAction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogout = useCallback(() => {
    localStorage.removeItem('wallet_token');
    setToken(null);
    setWallet(null);
    setTransactions([]);
    setRecipients([]);
    setBeneficiaries([]);
    setActiveAction(null);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [w, txs, recs, savedBeneficiaries] = await Promise.all([
        walletApi.getWallet(),
        walletApi.getTransactions(),
        walletApi.getRecipients(),
        walletApi.getBeneficiaries(),
      ]);
      setWallet(w);
      setTransactions(txs);
      setRecipients(recs);
      setBeneficiaries(savedBeneficiaries);
    } catch (err) {
      if (err?.status === 401) {
        handleLogout();
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load wallet data.');
      }
    } finally {
      setLoading(false);
    }
  }, [handleLogout]);

  useEffect(() => {
    if (token) {
      loadDashboard();
    }
  }, [token, loadDashboard]);

  function handleAuthenticated(auth) {
    localStorage.setItem('wallet_token', auth.token);
    setToken(auth.token);
  }

  const stats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const tx of transactions) {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'TOP_UP' || tx.type === 'TRANSFER_IN') totalIn += amt;
      else totalOut += amt;
    }
    return { totalIn, totalOut, count: transactions.length };
  }, [transactions]);

  if (!token) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-row">
          <div className="brand-badge">PF</div>
          <div>
            <h1 className="topbar-title">PayFlow Wallet</h1>
            <p className="topbar-sub">{wallet ? wallet.ownerEmail : 'Loading...'}</p>
          </div>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn-secondary" onClick={loadDashboard} disabled={loading}>
            Refresh
          </button>
          <button type="button" className="btn-secondary" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="container">
        {error && <div className="alert-error">{error}</div>}

        {wallet ? (
          <>
            <BalanceCard wallet={wallet} onOpenAction={setActiveAction} />

            <section className="stats-grid">
              <div className="stat-card">
                <span className="meta-label-dark">Total Credits</span>
                <strong className="stat-value credit">{formatCurrency(stats.totalIn)}</strong>
              </div>
              <div className="stat-card">
                <span className="meta-label-dark">Total Debits</span>
                <strong className="stat-value debit">{formatCurrency(stats.totalOut)}</strong>
              </div>
              <div className="stat-card">
                <span className="meta-label-dark">Ledger Entries</span>
                <strong className="stat-value">{stats.count}</strong>
              </div>
            </section>

            <TransactionList transactions={transactions} />
          </>
        ) : (
          <div className="panel">Loading wallet data...</div>
        )}
      </main>

      {activeAction && (
        <ActionModal
          type={activeAction}
          recipients={recipients}
          beneficiaries={beneficiaries}
          onBeneficiaryAdded={(beneficiary) => setBeneficiaries((current) => [...current, beneficiary])}
          onClose={() => setActiveAction(null)}
          onUnauthorized={handleLogout}
          onSuccess={loadDashboard}
        />
      )}
    </div>
  );
}
