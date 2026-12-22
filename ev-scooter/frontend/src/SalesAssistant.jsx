import React, { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { classifyAssistantIntent, getAssistantReply, matchModel } from './assistantRules.js';

const INITIAL_MESSAGE = {
  role: 'assistant',
  text: 'Hi, I’m the Volt House automated showroom assistant. I use local rules and this showroom’s catalog—no LLM. Ask about scooters, price, range, stock, or start a no-payment booking request.',
  suggestions: ['Browse scooters', 'Check availability', 'Book a test ride', 'Payment information'],
};

function Message({ message, onSuggestion, disabled }) {
  return (
    <div className={`assistant-message assistant-${message.role}`}>
      <div className="assistant-bubble">{message.text}</div>
      {message.booking && (
        <div className="assistant-booking-summary">
          <strong>Booking request summary</strong>
          <span>{message.booking.modelName} · {message.booking.branchName}</span>
          <span>{message.booking.fullName} · {message.booking.email} · {message.booking.phone}</span>
          <small>No payment will be taken. The showroom will review this request.</small>
        </div>
      )}
      {message.reference && (
        <div className="assistant-reference">
          <span>Request reference</span>
          <strong>{message.reference}</strong>
          <small>Pending showroom confirmation · No payment taken</small>
        </div>
      )}
      {message.suggestions?.length > 0 && (
        <div className="assistant-suggestions">
          {message.suggestions.map((suggestion) => (
            <button type="button" key={suggestion} disabled={disabled} onClick={() => onSuggestion(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SalesAssistant({ models, branches, branchId, customer, onBookingCreated }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [draft, setDraft] = useState('');
  const [booking, setBooking] = useState(null);
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const activeBranch = branches.find((branch) => String(branch.id) === String(branchId));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, open]);

  function reply(text, extra = {}) {
    setMessages((current) => [...current, { role: 'assistant', text, ...extra }]);
  }

  function startBooking(preselectedModel = null) {
    if (!models.length || !activeBranch) {
      reply('The catalog or selected showroom is not ready yet. Please try again once the page finishes loading.');
      return;
    }
    const availableModels = models.filter((model) => model.availableCount > 0);
    if (!availableModels.length) {
      reply('There are no bookable scooters at this showroom right now. You can choose another showroom from the page header and check again.');
      return;
    }
    const initial = {
      step: 'model',
      model: null,
      branchId: Number(branchId),
      branchName: activeBranch.name,
      fullName: customer?.fullName || '',
      email: customer?.email || '',
      phone: customer?.phone || '',
    };
    setBooking(initial);
    if (preselectedModel) {
      chooseModel(preselectedModel, initial);
      return;
    }
    reply(`Which scooter would you like to request a visit for at ${activeBranch.name}?`, {
      suggestions: availableModels.map((model) => `Book ${model.name}`),
    });
  }

  function chooseModel(model, currentBooking = booking) {
    if (model.availableCount < 1) {
      reply(`${model.name} is currently unavailable at this showroom. Please choose another model or showroom.`);
      return;
    }
    const next = { ...currentBooking, model };
    if (!next.fullName) {
      next.step = 'name';
      setBooking(next);
      reply(`A ${model.name} booking request is for ${next.branchName}. What name should I put on the request?`);
    } else if (!next.email) {
      next.step = 'email';
      setBooking(next);
      reply(`What email address should the showroom use to contact you, ${next.fullName}?`);
    } else if (!next.phone) {
      next.step = 'phone';
      setBooking(next);
      reply('What phone number should the showroom use to contact you?');
    } else {
      next.step = 'confirm';
      setBooking(next);
      reply('Please review the request below. Submit it only if the details are correct.', {
        booking: { ...next, modelName: model.name },
        suggestions: ['Confirm booking request', 'Cancel booking'],
      });
    }
  }

  async function submitBookingRequest() {
    if (!booking?.model || busy) return;
    setBusy(true);
    try {
      const result = await api('/bookings', {
        method: 'POST',
        ...(customer?.token ? { token: customer.token } : {}),
        body: JSON.stringify({
          modelId: booking.model.id,
          branchId: booking.branchId,
          fullName: booking.fullName,
          email: booking.email,
          phone: booking.phone,
          note: 'Requested through Volt House automated showroom assistant.',
        }),
      });
      setBooking(null);
      reply(`Your request to visit for the ${result.modelName} has been sent to ${result.branchName}. The showroom will confirm it with you.`, {
        reference: result.referenceCode,
        suggestions: ['Browse scooters', 'Check availability'],
      });
      onBookingCreated?.();
    } catch (error) {
      reply(`I couldn’t submit the booking request: ${error.message}. Your details are still here; you can try again or cancel.`);
    } finally {
      setBusy(false);
    }
  }

  function handleBookingInput(text) {
    if (/\b(cancel|stop|never mind)\b/i.test(text)) {
      setBooking(null);
      reply('Okay, I cancelled the booking draft. No request was sent.');
      return true;
    }
    if (booking.step === 'model') {
      const model = matchModel(text, models);
      if (model) chooseModel(model);
      else reply('I couldn’t match that to a model in the current catalog. Please choose one of the listed scooters.', {
        suggestions: models.filter((item) => item.availableCount > 0).map((item) => `Book ${item.name}`),
      });
      return true;
    }
    if (booking.step === 'name') {
      const fullName = text.trim().replace(/\s+/g, ' ');
      if (!fullName || fullName.length > 120) {
        reply('Please enter a name between 1 and 120 characters.');
        return true;
      }
      setBooking((current) => ({ ...current, fullName, step: 'email' }));
      reply(`Thanks, ${fullName}. What email address should the showroom use to contact you?`);
      return true;
    }
    if (booking.step === 'email') {
      const email = text.trim();
      if (email.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        reply('That email doesn’t look complete. Please enter a valid email address under 180 characters.');
        return true;
      }
      setBooking((current) => ({ ...current, email, step: 'phone' }));
      reply('What phone number should the showroom use to contact you?');
      return true;
    }
    if (booking.step === 'phone') {
      const phone = text.trim();
      if (phone.length > 30 || !/^[+()\d\s.-]+$/.test(phone) || phone.replace(/\D/g, '').length < 7) {
        reply('Please enter a phone number with at least 7 digits.');
        return true;
      }
      const next = { ...booking, phone, step: 'confirm' };
      setBooking(next);
      reply('Please review the request below. Submit it only if the details are correct.', {
        booking: { ...next, modelName: booking.model.name },
        suggestions: ['Confirm booking request', 'Cancel booking'],
      });
      return true;
    }
    if (booking.step === 'confirm') {
      if (/^(yes|confirm|submit|confirm booking request)$/i.test(text.trim())) {
        submitBookingRequest();
      } else {
        reply('Please use “Confirm booking request” to send it, or “Cancel booking” to discard it.');
      }
      return true;
    }
    return false;
  }

  function processMessage(rawText, recordUser = true) {
    const text = rawText.trim();
    if (!text || busy) return;
    if (recordUser) setMessages((current) => [...current, { role: 'user', text }]);

    if (booking) {
      handleBookingInput(text);
      return;
    }

    const lower = text.toLowerCase();
    if (/\b(start a booking request|book a test ride|book a visit|place a booking)\b/.test(lower)) {
      startBooking();
      return;
    }

    const intent = classifyAssistantIntent(text, models);
    if (intent.type === 'booking') {
      startBooking();
      return;
    }
    const response = getAssistantReply({ ...intent, message: text }, { models, branches, branchId });
    reply(response.text, { suggestions: response.suggestions });
  }

  function handleSuggestion(suggestion) {
    setMessages((current) => [...current, { role: 'user', text: suggestion }]);
    if (/^confirm booking request$/i.test(suggestion)) {
      submitBookingRequest();
    } else if (/^cancel booking$/i.test(suggestion)) {
      setBooking(null);
      reply('Okay, I cancelled the booking draft. No request was sent.');
    } else if (/^book /i.test(suggestion)) {
      const model = matchModel(suggestion, models);
      if (model && !booking) startBooking(model);
      else if (model) chooseModel(model);
    } else {
      processMessage(suggestion, false);
    }
  }

  function send(event) {
    event.preventDefault();
    const text = draft;
    setDraft('');
    processMessage(text);
  }

  return (
    <div className={`sales-assistant ${open ? 'assistant-open' : ''}`}>
      {open && (
        <section className="assistant-panel" aria-label="Volt House showroom assistant">
          <header className="assistant-header">
            <span className="assistant-avatar">V</span>
            <span><strong>Volt House guide</strong><small>Automated rules · no LLM</small></span>
            <button type="button" className="assistant-close" aria-label="Close assistant" onClick={() => setOpen(false)}>×</button>
          </header>
          <div className="assistant-messages" aria-live="polite">
            {messages.map((message, index) => (
              <Message
                key={`${index}-${message.text}`}
                message={message}
                onSuggestion={handleSuggestion}
                disabled={busy || index !== messages.length - 1}
              />
            ))}
            {busy && <div className="assistant-typing" role="status">Submitting your request…</div>}
            <div ref={endRef} />
          </div>
          {booking?.step === 'confirm' && (
            <p className="assistant-payment-note">Booking request only. No online payment or confirmed purchase.</p>
          )}
          <form className="assistant-input" onSubmit={send}>
            <input
              aria-label="Ask the Volt House assistant"
              placeholder={booking?.step === 'confirm' ? 'Confirm or cancel using the buttons above' : 'Ask about scooters or booking…'}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={busy || booking?.step === 'confirm'}
              maxLength={booking?.step === 'name' ? 120 : booking?.step === 'email' ? 180 : booking?.step === 'phone' ? 30 : 240}
            />
            <button type="submit" disabled={busy || booking?.step === 'confirm' || !draft.trim()} aria-label="Send message">↑</button>
          </form>
          <small className="assistant-disclaimer">Uses showroom catalog and preset answers. It may not know every policy.</small>
        </section>
      )}
      <button
        type="button"
        className="assistant-launcher"
        aria-label={open ? 'Close Volt House assistant' : 'Open Volt House assistant'}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{open ? '×' : '✦'}</span>
        {!open && <span>Ask Volt House</span>}
      </button>
    </div>
  );
}
