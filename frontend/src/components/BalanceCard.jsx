import React, { useState } from 'react';

export function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(Number(amount || 0));
}

export default function BalanceCard({ wallet, onOpenAction }) {
  const [copied, setCopied] = useState(false);

  function copyWalletNumber() {
    navigator.clipboard?.writeText(wallet.walletNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section className="balance-card">
      <div className="balance-top">
        <div>
          <span className="eyebrow">Available Balance</span>
          <h2 className="balance-amount">{formatCurrency(wallet.balance, wallet.currency)}</h2>
        </div>
        <span className="status-pill">{wallet.status}</span>
      </div>

      <div className="wallet-meta">
        <div>
          <span className="meta-label">Wallet ID</span>
          <div className="wallet-id-row">
            <code>{wallet.walletNumber}</code>
            <button type="button" className="copy-btn" onClick={copyWalletNumber}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
        <div>
          <span className="meta-label">Account Holder</span>
          <p className="meta-value">{wallet.ownerName}</p>
        </div>
      </div>

      <div className="action-row">
        <button type="button" className="action-btn primary" onClick={() => onOpenAction('topup')}>
          + Add Money
        </button>
        <button type="button" className="action-btn accent" onClick={() => onOpenAction('transfer')}>
          ↗ Send Money
        </button>
        <button type="button" className="action-btn ghost" onClick={() => onOpenAction('withdraw')}>
          ↙ Withdraw
        </button>
      </div>
    </section>
  );
}
