import React, { useState } from 'react';
import { walletApi } from '../api/walletApi.js';

const DEMO_ACCOUNTS = [
  { name: 'Arjun Kumar', email: 'arjun@demo.com', wallet: 'WLT-1001' },
  { name: 'Priya Nair', email: 'priya@demo.com', wallet: 'WLT-1002' },
  { name: 'Karthik Raj', email: 'karthik@demo.com', wallet: 'WLT-1003' },
];

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('arjun@demo.com');
  const [password, setPassword] = useState('demo123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const auth =
        mode === 'login'
          ? await walletApi.login(email, password)
          : await walletApi.register(fullName, email, password);
      onAuthenticated(auth);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickLogin(demoEmail) {
    setError('');
    setLoading(true);
    try {
      const auth = await walletApi.login(demoEmail, 'demo123');
      onAuthenticated(auth);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="brand-row">
          <div className="brand-badge">PF</div>
          <div>
            <h1 className="brand-title">PayFlow Wallet</h1>
            <p className="brand-sub">Spring Boot + React Demo</p>
          </div>
        </div>

        <div className="tab-switch">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => { setMode('login'); setError(''); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'active' : ''}
            onClick={() => { setMode('register'); setError(''); }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          {mode === 'register' && (
            <label className="field">
              <span>Full Name</span>
              <input
                type="text"
                required
                minLength={2}
                placeholder="e.g. Meena Sundaram"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
          )}

          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              required
              placeholder="name@demo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <div className="alert-error">{error}</div>}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Wallet (+₹1,000 Bonus)'}
          </button>
        </form>

        <div className="demo-section">
          <p className="demo-label">One-Click Demo Accounts (password: demo123)</p>
          <div className="demo-grid">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="demo-chip"
                disabled={loading}
                onClick={() => handleQuickLogin(acc.email)}
              >
                <strong>{acc.name}</strong>
                <span>{acc.wallet}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
