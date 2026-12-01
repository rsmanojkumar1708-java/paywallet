import React, { useState } from 'react';
import { formatCurrency } from './BalanceCard.jsx';

const CREDIT_TYPES = new Set(['TOP_UP', 'TRANSFER_IN']);

const LABELS = {
  TOP_UP: 'Wallet Top-Up',
  WITHDRAWAL: 'Bank Withdrawal',
  TRANSFER_IN: 'Received Transfer',
  TRANSFER_OUT: 'Sent Transfer',
};

export default function TransactionList({ transactions }) {
  const [filter, setFilter] = useState('ALL');

  const filtered = transactions.filter((tx) => {
    if (filter === 'IN') return CREDIT_TYPES.has(tx.type);
    if (filter === 'OUT') return !CREDIT_TYPES.has(tx.type);
    return true;
  });

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Transaction History</h3>
          <p className="panel-sub">Real-time double-entry ledger records</p>
        </div>
        <div className="filter-group">
          {['ALL', 'IN', 'OUT'].map((f) => (
            <button
              key={f}
              type="button"
              className={filter === f ? 'active' : ''}
              onClick={() => setFilter(f)}
            >
              {f === 'ALL' ? 'All' : f === 'IN' ? 'Money In' : 'Money Out'}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">No transactions match this filter yet.</div>
      ) : (
        <ul className="tx-list">
          {filtered.map((tx) => {
            const isCredit = CREDIT_TYPES.has(tx.type);
            const title = tx.counterpartyName
              ? `${isCredit ? 'From' : 'To'} ${tx.counterpartyName} (${tx.counterpartyWalletNumber})`
              : LABELS[tx.type] || tx.type;

            return (
              <li key={tx.id} className="tx-row">
                <div className={`tx-icon ${isCredit ? 'credit' : 'debit'}`}>
                  {isCredit ? '↓' : '↑'}
                </div>
                <div className="tx-info">
                  <div className="tx-title">{title}</div>
                  <div className="tx-meta">
                    <span>{tx.description || LABELS[tx.type]}</span>
                    <span>•</span>
                    <span>{tx.referenceId}</span>
                    <span>•</span>
                    <span>{new Date(tx.createdAt).toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div className="tx-amount-col">
                  <div className={`tx-amount ${isCredit ? 'credit' : 'debit'}`}>
                    {isCredit ? '+' : '-'}{formatCurrency(tx.amount)}
                  </div>
                  <div className="tx-balance">Bal: {formatCurrency(tx.balanceAfter)}</div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
