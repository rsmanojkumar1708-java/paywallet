import React, { useState } from 'react';
import { walletApi } from '../api/walletApi.js';

const PRESET_AMOUNTS = [500, 1000, 2500, 5000];

const TITLES = {
  topup: 'Add Money to Wallet',
  transfer: 'Send Money to Wallet',
  withdraw: 'Withdraw to Bank Account',
};

export default function ActionModal({
  type,
  recipients,
  beneficiaries,
  onClose,
  onSuccess,
  onUnauthorized,
  onBeneficiaryAdded,
}) {
  const [amount, setAmount] = useState('');
  const [recipientWallet, setRecipientWallet] = useState(recipients[0]?.walletNumber || '');
  const [note, setNote] = useState('');
  const [showBeneficiaryForm, setShowBeneficiaryForm] = useState(false);
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [beneficiaryWallet, setBeneficiaryWallet] = useState('');
  const [savingBeneficiary, setSavingBeneficiary] = useState(false);
  const [beneficiaryError, setBeneficiaryError] = useState('');
  const [beneficiaryMessage, setBeneficiaryMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleAddBeneficiary() {
    setBeneficiaryError('');
    setBeneficiaryMessage('');
    if (!beneficiaryName.trim() || !beneficiaryWallet.trim()) {
      setBeneficiaryError('Enter a beneficiary name and wallet ID.');
      return;
    }

    setSavingBeneficiary(true);
    try {
      const saved = await walletApi.addBeneficiary(beneficiaryName, beneficiaryWallet);
      onBeneficiaryAdded(saved);
      setRecipientWallet(saved.walletNumber);
      setBeneficiaryName('');
      setBeneficiaryWallet('');
      setShowBeneficiaryForm(false);
      setBeneficiaryMessage(`${saved.name} added and selected.`);
    } catch (err) {
      if (err?.status === 401) {
        onUnauthorized();
      } else {
        setBeneficiaryError(err instanceof Error ? err.message : 'Unable to add this beneficiary.');
      }
    } finally {
      setSavingBeneficiary(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (type === 'topup') {
        await walletApi.topUp(amount, note || 'UPI Demo Top-Up');
      } else if (type === 'withdraw') {
        await walletApi.withdraw(amount, note || 'Bank Withdrawal');
      } else if (type === 'transfer') {
        await walletApi.transfer(recipientWallet, amount, note || 'Wallet Transfer');
      }
      await onSuccess();
      onClose();
    } catch (err) {
      if (err?.status === 401) {
        onUnauthorized();
      } else {
        setError(err instanceof Error ? err.message : 'Unable to complete this transaction.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{TITLES[type]}</h3>
          <button type="button" className="icon-close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          {type === 'transfer' && (
            <>
              <label className="field">
                <span>Recipient Wallet ID</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. WLT-1002"
                  value={recipientWallet}
                  onChange={(e) => setRecipientWallet(e.target.value)}
                />
              </label>

              {recipients.length > 0 && (
                <div className="quick-picks">
                  <span className="meta-label-dark">Quick Pick Recipient</span>
                  <div className="chip-row">
                    {recipients.map((r) => (
                      <button
                        key={r.walletNumber}
                        type="button"
                        className={`pick-chip ${recipientWallet === r.walletNumber ? 'selected' : ''}`}
                        onClick={() => setRecipientWallet(r.walletNumber)}
                      >
                        {r.fullName} ({r.walletNumber})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {beneficiaries.length > 0 && (
                <div className="quick-picks">
                  <span className="meta-label-dark">Saved Beneficiaries</span>
                  <div className="chip-row">
                    {beneficiaries.map((beneficiary) => (
                      <button
                        key={beneficiary.id}
                        type="button"
                        className={`pick-chip ${recipientWallet === beneficiary.walletNumber ? 'selected' : ''}`}
                        onClick={() => setRecipientWallet(beneficiary.walletNumber)}
                      >
                        {beneficiary.name} ({beneficiary.walletNumber})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {beneficiaryMessage && <div className="beneficiary-success" role="status">{beneficiaryMessage}</div>}

              <div className="beneficiary-panel">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowBeneficiaryForm((show) => !show);
                    setBeneficiaryError('');
                    setBeneficiaryMessage('');
                  }}
                >
                  {showBeneficiaryForm ? 'Cancel Add Beneficiary' : '+ Add Beneficiary'}
                </button>

                {showBeneficiaryForm && (
                  <div className="beneficiary-form">
                    <label className="field">
                      <span>Beneficiary Name</span>
                      <input
                        type="text"
                        minLength={2}
                        maxLength={120}
                        placeholder="e.g. Priya Nair"
                        value={beneficiaryName}
                        onChange={(e) => setBeneficiaryName(e.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span>Beneficiary Wallet ID</span>
                      <input
                        type="text"
                        maxLength={32}
                        placeholder="e.g. WLT-1002"
                        value={beneficiaryWallet}
                        onChange={(e) => setBeneficiaryWallet(e.target.value)}
                      />
                    </label>
                    {beneficiaryError && <div className="alert-error" role="alert">{beneficiaryError}</div>}
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleAddBeneficiary}
                      disabled={savingBeneficiary}
                    >
                      {savingBeneficiary ? 'Saving...' : 'Save Beneficiary'}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          <label className="field">
            <span>Amount (INR)</span>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>

          <div className="chip-row">
            {PRESET_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                className="pick-chip"
                onClick={() => setAmount(String(val))}
              >
                +₹{val.toLocaleString('en-IN')}
              </button>
            ))}
          </div>

          <label className="field">
            <span>{type === 'transfer' ? 'Note (Optional)' : 'Description (Optional)'}</span>
            <input
              type="text"
              maxLength={120}
              placeholder={type === 'transfer' ? 'e.g. Dinner split' : 'e.g. Monthly savings'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          {error && <div className="alert-error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Processing...' : 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
