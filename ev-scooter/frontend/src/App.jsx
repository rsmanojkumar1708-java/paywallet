import React, { useEffect, useMemo, useState } from 'react';
import { api, money } from './api.js';
import SalesAssistant from './SalesAssistant.jsx';

const CUSTOMER_KEY = 'volt.customer.session';
const ADMIN_KEY = 'volt.admin.session';

function ScooterArt({ tone = 'mint', compact = false }) {
  return (
    <div className={`scooter-art tone-${tone} ${compact ? 'compact' : ''}`} aria-hidden="true">
      <div className="art-glow" />
      <svg viewBox="0 0 520 340" role="presentation">
        <ellipse cx="273" cy="292" rx="193" ry="17" className="art-shadow" />
        <circle cx="163" cy="250" r="52" className="wheel" />
        <circle cx="163" cy="250" r="24" className="wheel-core" />
        <circle cx="392" cy="250" r="52" className="wheel" />
        <circle cx="392" cy="250" r="24" className="wheel-core" />
        <path className="scooter-frame" d="M163 248h117c18 0 27-9 31-25l21-92c3-12 12-19 25-19h24l21 32-6 28-23 4-13-24h-16l-22 95c-7 28-26 40-57 40h-70" />
        <path className="scooter-body" d="M188 184c24-35 60-54 106-54h68c15 0 27 9 31 22l13 42c3 10-4 18-15 18H294c-12 0-19 7-22 18l-4 18h-52l-28-28c-10-10-10-24 0-36Z" />
        <path className="seat" d="M246 126h92c13 0 22-6 29-17l10-17h-88c-17 0-31 8-43 34Z" />
        <path className="handlebar" d="m411 112 18-41 25 3m-34 41 13-27" />
        <path className="headlight" d="m403 135 19 2" />
        <path className="body-line" d="M208 186c29-25 55-33 86-33h56" />
        <path className="floor-line" d="M273 223h73" />
        <circle cx="165" cy="251" r="6" className="hub" />
        <circle cx="392" cy="251" r="6" className="hub" />
      </svg>
      <span className="art-label">ELECTRIC / EVERYDAY</span>
    </div>
  );
}

function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const closeOnEscape = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-card ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-top">
          <div><span className="eyebrow">VOLT HOUSE · KOCHI</span><h2>{title}</h2></div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>×</button>
        </div>
        {children}
      </section>
    </div>
  );
}

function AdminApp() {
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem(ADMIN_KEY) || '');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [tab, setTab] = useState('bookings');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [scooterForm, setScooterForm] = useState({ modelId: '', branchId: '', chassisNumber: '' });
  const [modelForm, setModelForm] = useState({
    name: '', description: '', rangeKm: '', topSpeedKph: '', batteryKwh: '', price: '', imageTone: 'mint',
  });
  const [branchForm, setBranchForm] = useState({ name: '', city: '' });

  async function loadDashboard(token = adminToken) {
    const result = await api('/admin/dashboard', { token });
    setDashboard(result);
    setScooterForm((current) => ({
      ...current,
      modelId: current.modelId || String(result.models[0]?.id || ''),
      branchId: current.branchId || String(result.branches[0]?.id || ''),
    }));
  }

  useEffect(() => {
    if (!adminToken) return;
    loadDashboard().catch(() => {
      localStorage.removeItem(ADMIN_KEY);
      setAdminToken('');
    });
  }, []);

  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const session = await api('/admin/session', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      localStorage.setItem(ADMIN_KEY, session.token);
      setAdminToken(session.token);
      await loadDashboard(session.token);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  async function review(booking, status) {
    setError('');
    setMessage('');
    try {
      await api(`/admin/bookings/${booking.id}`, {
        method: 'PATCH',
        token: adminToken,
        body: JSON.stringify({ status }),
      });
      setMessage(`Booking ${booking.referenceCode} ${status.toLowerCase()}.`);
      await loadDashboard();
    } catch (reviewError) {
      setError(reviewError.message);
    }
  }

  async function addScooter(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/admin/scooters', {
        method: 'POST',
        token: adminToken,
        body: JSON.stringify({
          ...scooterForm,
          modelId: Number(scooterForm.modelId),
          branchId: Number(scooterForm.branchId),
        }),
      });
      setMessage('Scooter added to showroom inventory.');
      setScooterForm((current) => ({ ...current, chassisNumber: '' }));
      await loadDashboard();
    } catch (addError) {
      setError(addError.message);
    }
  }

  async function addModel(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/admin/models', {
        method: 'POST',
        token: adminToken,
        body: JSON.stringify({
          ...modelForm,
          rangeKm: Number(modelForm.rangeKm),
          topSpeedKph: Number(modelForm.topSpeedKph),
          batteryKwh: Number(modelForm.batteryKwh),
          price: Number(modelForm.price),
        }),
      });
      setMessage('Scooter model added.');
      setModelForm({ name: '', description: '', rangeKm: '', topSpeedKph: '', batteryKwh: '', price: '', imageTone: 'mint' });
      await loadDashboard();
    } catch (addError) {
      setError(addError.message);
    }
  }

  async function addBranch(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/admin/branches', {
        method: 'POST',
        token: adminToken,
        body: JSON.stringify(branchForm),
      });
      setMessage('Showroom branch added.');
      setBranchForm({ name: '', city: '' });
      await loadDashboard();
    } catch (addError) {
      setError(addError.message);
    }
  }

  function signOut() {
    localStorage.removeItem(ADMIN_KEY);
    setAdminToken('');
    setDashboard(null);
  }

  if (!adminToken) {
    return (
      <main className="admin-login-page">
        <a href="/" className="back-home">← Return to Volt House</a>
        <form className="admin-login-card" onSubmit={signIn}>
          <span className="eyebrow">DEALERSHIP OPERATIONS</span>
          <h1>Admin sign in</h1>
          <p>Manage reservations, showroom stock and scooter details.</p>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <label className="field"><span>Username</span><input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
          <label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          <button className="button button-dark button-full" disabled={busy}>{busy ? 'Signing in…' : 'Open dashboard'} <span>↗</span></button>
          <small>Admin credentials are configured by the showroom operator.</small>
        </form>
      </main>
    );
  }

  if (!dashboard) {
    return <main className="loading-screen"><span className="loader" /> Loading showroom operations…</main>;
  }

  const pendingBookings = dashboard.bookings.filter((booking) => booking.status === 'PENDING');
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="brand" href="/"><span className="brand-icon">V</span><span>volt<span className="brand-light">house</span></span></a>
        <div className="side-label">WORKSPACE</div>
        <button className={`side-link ${tab === 'bookings' ? 'side-active' : ''}`} onClick={() => setTab('bookings')}><span>▤</span> Reservations <b>{dashboard.pendingBookings}</b></button>
        <button className={`side-link ${tab === 'inventory' ? 'side-active' : ''}`} onClick={() => setTab('inventory')}><span>◈</span> Inventory</button>
        <button className={`side-link ${tab === 'catalog' ? 'side-active' : ''}`} onClick={() => setTab('catalog')}><span>◉</span> Scooter models</button>
        <div className="sidebar-bottom">
          <div className="branch-mini"><span className="online-dot" /> {dashboard.branches[0]?.name || 'Showroom'}</div>
          <button className="side-link" onClick={signOut}><span>↪</span> Sign out</button>
          <a className="side-link side-public" href="/">View customer site ↗</a>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div><span className="eyebrow">DEALERSHIP CONSOLE</span><h1>{tab === 'bookings' ? 'Reservations' : tab === 'inventory' ? 'Live inventory' : 'Scooter models'}</h1></div>
          <div className="admin-user"><span className="admin-avatar">A</span><span><b>Showroom admin</b><small>Operations</small></span></div>
        </header>
        <div className="admin-content">
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {message && <div className="alert alert-success" role="status">{message}</div>}
          <div className="stat-grid">
            <div className="stat-card"><span>Needs review</span><strong>{dashboard.pendingBookings.toString().padStart(2, '0')}</strong><small>Customer requests</small></div>
            <div className="stat-card"><span>Available units</span><strong>{dashboard.availableUnits.toString().padStart(2, '0')}</strong><small>Across active models</small></div>
            <div className="stat-card"><span>Reserved</span><strong>{dashboard.reservedUnits.toString().padStart(2, '0')}</strong><small>Approved bookings</small></div>
            <div className="stat-card"><span>Models</span><strong>{dashboard.models.length.toString().padStart(2, '0')}</strong><small>Active showroom range</small></div>
          </div>
          {tab === 'bookings' && (
            <section className="admin-panel">
              <div className="panel-heading"><div><span className="eyebrow">CUSTOMER REQUESTS</span><h2>Booking queue</h2></div><span className="pill pill-pending">{pendingBookings.length} awaiting review</span></div>
              {dashboard.bookings.length === 0 ? <div className="empty-state"><span>◌</span><h3>No bookings yet</h3><p>Customer reservations will appear here.</p></div> : (
                <div className="table-wrap"><table className="data-table">
                  <thead><tr><th>Customer</th><th>Scooter</th><th>Showroom</th><th>Requested</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>{dashboard.bookings.map((booking) => <tr key={booking.id}>
                    <td><b>{booking.customerName}</b><small>{booking.customerEmail} · {booking.customerPhone}</small><small className="ref-code">{booking.referenceCode}</small></td>
                    <td>{booking.modelName}</td><td>{booking.branchName}</td>
                    <td>{new Date(booking.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                    <td><span className={`pill pill-${booking.status.toLowerCase()}`}>{booking.status}</span></td>
                    <td>{booking.status === 'PENDING' ? <div className="table-actions"><button className="button button-small button-approve" onClick={() => review(booking, 'APPROVED')}>Approve</button><button className="button button-small button-reject" onClick={() => review(booking, 'REJECTED')}>Decline</button></div> : booking.chassisNumber ? <small>{booking.chassisNumber}</small> : '—'}</td>
                  </tr>)}</tbody>
                </table></div>
              )}
            </section>
          )}
          {tab === 'inventory' && (
            <section className="admin-panel">
              <div className="panel-heading"><div><span className="eyebrow">UNIT-LEVEL STOCK</span><h2>Chassis register</h2></div><span className="pill pill-available">{dashboard.scooters.length} units tracked</span></div>
              <form className="inline-add-form" onSubmit={addScooter}>
                <label className="field"><span>Model</span><select value={scooterForm.modelId} onChange={(e) => setScooterForm({ ...scooterForm, modelId: e.target.value })} required>{dashboard.models.map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}</select></label>
                <label className="field"><span>Showroom</span><select value={scooterForm.branchId} onChange={(e) => setScooterForm({ ...scooterForm, branchId: e.target.value })} required>{dashboard.branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
                <label className="field"><span>Chassis number</span><input placeholder="e.g. VH-KOC-000123" value={scooterForm.chassisNumber} onChange={(e) => setScooterForm({ ...scooterForm, chassisNumber: e.target.value })} required /></label>
                <button className="button button-dark">＋ Add unit</button>
              </form>
              <div className="table-wrap"><table className="data-table">
                <thead><tr><th>Chassis number</th><th>Model</th><th>Showroom</th><th>Status</th></tr></thead>
                <tbody>{dashboard.scooters.map((unit) => <tr key={unit.id}><td className="ref-code">{unit.chassisNumber}</td><td>{unit.modelName}</td><td>{unit.branchName}</td><td><span className={`pill pill-${unit.status.toLowerCase()}`}>{unit.status}</span></td></tr>)}</tbody>
              </table></div>
            </section>
          )}
          {tab === 'catalog' && (
            <section className="admin-panel">
              <div className="panel-heading"><div><span className="eyebrow">PRODUCT RANGE</span><h2>Manage scooter models</h2></div></div>
              <form className="model-create-form" onSubmit={addModel}>
                <label className="field"><span>Model name</span><input value={modelForm.name} onChange={(e) => setModelForm({ ...modelForm, name: e.target.value })} required /></label>
                <label className="field"><span>Starting price (₹)</span><input type="number" min="1" value={modelForm.price} onChange={(e) => setModelForm({ ...modelForm, price: e.target.value })} required /></label>
                <label className="field"><span>Range (km)</span><input type="number" min="1" value={modelForm.rangeKm} onChange={(e) => setModelForm({ ...modelForm, rangeKm: e.target.value })} required /></label>
                <label className="field"><span>Top speed (km/h)</span><input type="number" min="1" value={modelForm.topSpeedKph} onChange={(e) => setModelForm({ ...modelForm, topSpeedKph: e.target.value })} required /></label>
                <label className="field"><span>Battery (kWh)</span><input type="number" min="1" step="0.1" value={modelForm.batteryKwh} onChange={(e) => setModelForm({ ...modelForm, batteryKwh: e.target.value })} required /></label>
                <label className="field"><span>Visual accent</span><select value={modelForm.imageTone} onChange={(e) => setModelForm({ ...modelForm, imageTone: e.target.value })}><option value="mint">Mint</option><option value="blue">Blue</option><option value="orange">Orange</option></select></label>
                <label className="field field-span"><span>Short description</span><textarea rows="2" value={modelForm.description} onChange={(e) => setModelForm({ ...modelForm, description: e.target.value })} required /></label>
                <button className="button button-dark">＋ Create model</button>
              </form>
              <div className="model-admin-list">{dashboard.models.map((model) => <div className="model-admin-row" key={model.id}><div className={`model-mini-icon tone-${model.imageTone}`}><span>V</span></div><div><b>{model.name}</b><small>{model.rangeKm} km · {model.topSpeedKph} km/h · {money(model.price)}</small></div><strong>{model.availableCount} available</strong></div>)}</div>
              <div className="branch-management">
                <h3>Showrooms</h3>
                <div className="branch-list">{dashboard.branches.map((branch) => <span className="branch-chip" key={branch.id}>⌖ {branch.name} · {branch.city}</span>)}</div>
                <form className="branch-add-form" onSubmit={addBranch}>
                  <label className="field"><span>New showroom name</span><input placeholder="Volt House · Thiruvananthapuram" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} required /></label>
                  <label className="field"><span>City</span><input placeholder="Thiruvananthapuram" value={branchForm.city} onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} required /></label>
                  <button className="button button-outline">＋ Add branch</button>
                </form>
              </div>
            </section>
          )}
          <footer className="admin-footer">Volt House operations · Booking approvals do not collect payment.</footer>
        </div>
      </main>
    </div>
  );
}

function Storefront() {
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState('');
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingModel, setBookingModel] = useState(null);
  const [bookingResult, setBookingResult] = useState(null);
  const [customer, setCustomer] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CUSTOMER_KEY) || 'null'); } catch { return null; }
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountMode, setAccountMode] = useState('login');
  const [myBookings, setMyBookings] = useState([]);
  const [bookingsOpen, setBookingsOpen] = useState(false);
  const [filter, setFilter] = useState('All rides');
  const [bookingForm, setBookingForm] = useState({ fullName: '', email: '', phone: '', note: '' });
  const [accountForm, setAccountForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/branches')
      .then((list) => {
        setBranches(list);
        setBranchId(String(list[0]?.id || ''));
      })
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!branchId) return;
    setLoading(true);
    api(`/catalog?branchId=${encodeURIComponent(branchId)}`)
      .then(setModels)
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, [branchId]);

  useEffect(() => {
    if (!customer?.token) return;
    api('/bookings/mine', { token: customer.token }).then(setMyBookings).catch(() => {
      localStorage.removeItem(CUSTOMER_KEY);
      setCustomer(null);
    });
  }, []);

  const visibleModels = useMemo(() => models.filter((model) => {
    if (filter === 'Long range') return model.rangeKm >= 150;
    if (filter === 'Under ₹1.5L') return Number(model.price) < 150000;
    return true;
  }), [filter, models]);

  function chooseBooking(model) {
    setBookingModel(model);
    setBookingResult(null);
    setBookingForm({
      fullName: customer?.fullName || '',
      email: customer?.email || '',
      phone: customer?.phone || '',
      note: '',
    });
  }

  async function submitBooking(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api('/bookings', {
        method: 'POST',
        ...(customer?.token ? { token: customer.token } : {}),
        body: JSON.stringify({
          ...bookingForm,
          modelId: bookingModel.id,
          branchId: Number(branchId),
        }),
      });
      setBookingResult(result);
      if (customer?.token) {
        const refreshed = await api('/bookings/mine', { token: customer.token });
        setMyBookings(refreshed);
      }
    } catch (bookingError) {
      setError(bookingError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitAccount(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api(`/auth/${accountMode === 'register' ? 'register' : 'login'}`, {
        method: 'POST',
        body: JSON.stringify(accountMode === 'register'
          ? accountForm
          : { email: accountForm.email, password: accountForm.password }),
      });
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify(data));
      setCustomer(data);
      setAccountOpen(false);
      setNotice(`Welcome${data.fullName ? `, ${data.fullName.split(' ')[0]}` : ''}. You’re signed in.`);
      setBookingForm((current) => ({
        ...current,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
      }));
      api('/bookings/mine', { token: data.token }).then(setMyBookings).catch(() => {});
    } catch (authError) {
      setError(authError.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try { await api('/auth/session', { method: 'DELETE', token: customer?.token }); } catch { /* local sign-out still completes */ }
    localStorage.removeItem(CUSTOMER_KEY);
    setCustomer(null);
    setMyBookings([]);
    setNotice('You have been signed out.');
  }

  async function cancelBooking(booking) {
    try {
      await api(`/bookings/${booking.referenceCode}/cancel`, { method: 'POST', token: customer.token });
      setMyBookings(await api('/bookings/mine', { token: customer.token }));
    } catch (cancelError) {
      setError(cancelError.message);
    }
  }

  function scrollToModels() {
    document.getElementById('scooters')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function refreshAfterAssistantBooking() {
    try {
      const refreshedModels = await api(`/catalog?branchId=${encodeURIComponent(branchId)}`);
      setModels(refreshedModels);
      if (customer?.token) {
        setMyBookings(await api('/bookings/mine', { token: customer.token }));
      }
    } catch (refreshError) {
      setNotice(`Your booking request was sent, but the page could not refresh: ${refreshError.message}`);
    }
  }

  return (
    <>
      <div className="announcement"><span>✦</span> A better kind of everyday starts here <span className="announcement-right">Kochi · Kerala</span></div>
      <header className="site-header">
        <a className="brand" href="/"><span className="brand-icon">V</span><span>volt<span className="brand-light">house</span></span></a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#scooters">The scooters</a><a href="#why-volt">Why electric</a>
        </nav>
        <div className="header-actions">
          {branches.length > 0 && <label className="showroom-select"><span>⌖</span><select aria-label="Choose showroom" value={branchId} onChange={(e) => setBranchId(e.target.value)}>{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.city}</option>)}</select><span className="chevron">⌄</span></label>}
          {customer ? <div className="account-menu"><button className="header-account" onClick={() => setBookingsOpen(true)}><span className="account-avatar">{customer.fullName?.[0] || 'R'}</span><span>My rides</span></button><button className="signout-link" onClick={signOut}>Sign out</button></div> : <button className="header-account" onClick={() => { setAccountMode('login'); setAccountOpen(true); }}><span className="account-avatar">↗</span><span>Sign in</span></button>}
          <a className="admin-shortcut" href="/admin">Admin</a>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="kicker-line" /> THE JOY OF GOING YOUR OWN WAY</div>
            <h1>Electric.<br /><em>Made everyday.</em></h1>
            <p className="hero-description">A little more freedom in every direction. Find the electric scooter that feels like you, right here in Kerala.</p>
            <div className="hero-actions"><button className="button button-dark" onClick={scrollToModels}>Find your ride <span>↘</span></button><a className="text-link" href="#why-volt">Get to know us <span>↗</span></a></div>
            <div className="hero-proof"><div className="proof-avatars"><span>V</span><span>⚡</span><span>+</span></div><div><b>Real people. Real rides.</b><small>Come see us in the showroom.</small></div></div>
          </div>
          <div className="hero-visual">
            <div className="hero-visual-top"><span>01 / 03</span><span>THE EVERYDAY COLLECTION</span></div>
            <ScooterArt tone="mint" />
            <div className="hero-model-label"><span>Meet your next <b>favorite way</b> to move.</span><span className="round-arrow">↗</span></div>
            <span className="hero-stamp">GO<br />LIGHT</span>
          </div>
          <div className="hero-index"><span>SCROLL TO EXPLORE</span><span className="index-line" /><span>01 — 03</span></div>
        </section>

        <section className="value-strip" id="why-volt">
          <div className="value-title"><span className="eyebrow">A GOOD MOVE, ALL ROUND</span><h2>More ride.<br />Less everything else.</h2></div>
          <div className="value-item"><span className="value-icon">↗</span><b>Easy on your day</b><p>Quiet starts, smooth rides, and no fuel-stop detours.</p></div>
          <div className="value-item"><span className="value-icon">⌁</span><b>Made for your map</b><p>Browse what is actually available at your chosen showroom.</p></div>
          <div className="value-item"><span className="value-icon">♡</span><b>Here when you need us</b><p>Book a visit online. Our people take it from there.</p></div>
        </section>

        <section className="collection-section" id="scooters">
          <div className="section-heading">
            <div><span className="eyebrow">THE VOLT HOUSE COLLECTION</span><h2>Pick your kind<br className="mobile-break" /> of <em>electric.</em></h2></div>
            <p>Thoughtful rides for the everyday and the out-of-the-way.<br />See one you love? Come take it for a spin.</p>
          </div>
          <div className="collection-toolbar">
            <div><span className="stock-dot" /> {loading ? 'Checking showroom stock…' : `${visibleModels.length} rides to explore`}</div>
            <div className="filters">{['All rides', 'Long range', 'Under ₹1.5L'].map((option) => <button key={option} className={filter === option ? 'filter-active' : ''} onClick={() => setFilter(option)}>{option}</button>)}</div>
          </div>
          {error && <div className="alert alert-error" role="alert">{error}<button onClick={() => setError('')}>×</button></div>}
          {notice && <div className="alert alert-success" role="status">{notice}<button onClick={() => setNotice('')}>×</button></div>}
          <div className="scooter-grid">
            {visibleModels.map((model, index) => <article className="scooter-card" key={model.id}>
              <div className="card-image"><div className="card-number">0{index + 1}</div><ScooterArt tone={model.imageTone} compact /><span className="image-spec">{model.rangeKm} KM RANGE</span></div>
              <div className="card-content">
                <div className="card-title-row"><div><span className="eyebrow">{model.slug.replaceAll('-', ' ').toUpperCase()}</span><h3>{model.name}</h3></div><span className={`availability ${model.availableCount > 0 ? '' : 'sold-out'}`}><i />{model.availableCount > 0 ? `${model.availableCount} in stock` : 'Currently out'}</span></div>
                <p className="card-description">{model.description}</p>
                <div className="spec-row"><div><b>{model.rangeKm}<small> km</small></b><span>EST. RANGE</span></div><div><b>{model.topSpeedKph}<small> km/h</small></b><span>TOP SPEED</span></div><div><b>{model.batteryKwh}<small> kWh</small></b><span>BATTERY</span></div></div>
                <div className="card-footer"><div><span>Starting at</span><b>{money(model.price)}</b></div><button className="button button-dark" disabled={model.availableCount < 1} onClick={() => chooseBooking(model)}>{model.availableCount > 0 ? 'Book a visit' : 'Join the waitlist'} <span>↗</span></button></div>
              </div>
            </article>)}
          </div>
          {!loading && visibleModels.length === 0 && <div className="empty-catalog"><span>◌</span><h3>No rides match that filter</h3><button className="text-link" onClick={() => setFilter('All rides')}>See all scooters ↗</button></div>}
          <div className="disclaimer"><span>✳</span> Range, price and specifications are indicative. Actual performance depends on riding conditions. Visit us for current on-road pricing and product details.</div>
        </section>

        <section className="visit-banner">
          <div className="visit-copy"><span className="eyebrow">NO PRESSURE. JUST A GOOD RIDE.</span><h2>Better in<br /><em>person.</em></h2><p>Come by the showroom, meet the range, and take your time. No online payment, no rush.</p><div className="visit-location"><span>⌖</span><div><b>{branches.find((branch) => String(branch.id) === branchId)?.name || 'Volt House Showroom'}</b><small>{branches.find((branch) => String(branch.id) === branchId)?.city || 'Kerala'} · Test rides by appointment</small></div></div></div>
          <div className="visit-side"><div className="visit-circle"><span>GOOD<br />THINGS<br /><em>MOVE.</em></span><i>V</i></div><span className="visit-side-note">YOUR NEXT CHAPTER<br />IS JUST A RIDE AWAY</span></div>
        </section>
      </main>
      <footer className="site-footer"><a className="brand" href="/"><span className="brand-icon">V</span><span>volt<span className="brand-light">house</span></span></a><span>Electric, made everyday. · Kerala</span><span>© 2026 Volt House</span></footer>

      <SalesAssistant
        models={models}
        branches={branches}
        branchId={branchId}
        customer={customer}
        onBookingCreated={refreshAfterAssistantBooking}
      />

      {bookingModel && <Modal title={bookingResult ? 'You’re on the list.' : `Meet the ${bookingModel.name}.`} onClose={() => { setBookingModel(null); setBookingResult(null); setError(''); }} wide>
        {bookingResult ? <div className="booking-success">
          <div className="success-mark">✓</div><span className="eyebrow">REQUEST RECEIVED</span><h3>That’s a good move.</h3>
          <p>Your visit request for the <b>{bookingResult.modelName}</b> is with our showroom team. We’ll confirm a time with you shortly.</p>
          <div className="reference-box"><span>YOUR BOOKING REFERENCE</span><b>{bookingResult.referenceCode}</b></div>
          <div className="payment-note"><span>₹</span><p><b>No payment taken.</b><br />Payment happens at the showroom, only if you decide to buy.</p></div>
          <button className="button button-dark button-full" onClick={() => { setBookingModel(null); setBookingResult(null); }}>Sounds good <span>↗</span></button>
        </div> : <div className="booking-layout">
          <div className="booking-product"><ScooterArt tone={bookingModel.imageTone} compact /><span className="eyebrow">YOUR SHORTLIST</span><h3>{bookingModel.name}</h3><p>{bookingModel.description}</p><div className="booking-price">{money(bookingModel.price)} <small>starting price</small></div><div className="booking-stock"><span className="stock-dot" /> {bookingModel.availableCount} available at selected showroom</div></div>
          <form className="booking-form" onSubmit={submitBooking}>
            <span className="eyebrow">LET’S MAKE IT HAPPEN</span><h3>Request a showroom visit</h3><p>Leave your details. The team will call to confirm your preferred time.</p>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            <label className="field"><span>Your name</span><input autoComplete="name" value={bookingForm.fullName} onChange={(e) => setBookingForm({ ...bookingForm, fullName: e.target.value })} required maxLength="120" /></label>
            <div className="form-pair"><label className="field"><span>Email</span><input type="email" autoComplete="email" value={bookingForm.email} onChange={(e) => setBookingForm({ ...bookingForm, email: e.target.value })} required maxLength="180" /></label><label className="field"><span>Phone</span><input type="tel" autoComplete="tel" value={bookingForm.phone} onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })} required maxLength="30" /></label></div>
            <label className="field"><span>Anything we should know? <small>Optional</small></span><textarea rows="2" placeholder="Best time to reach you, questions…" value={bookingForm.note} onChange={(e) => setBookingForm({ ...bookingForm, note: e.target.value })} maxLength="500" /></label>
            <div className="payment-note"><span>₹</span><p><b>Just a request, never a charge.</b><br />No online payment. Pay at the showroom if you decide to buy.</p></div>
            <button className="button button-dark button-full" disabled={busy}>{busy ? 'Sending request…' : 'Request my visit'} <span>↗</span></button>
            <small className="form-privacy">By continuing, you agree to be contacted about this request.</small>
          </form>
        </div>}
      </Modal>}

      {accountOpen && <Modal title={accountMode === 'register' ? 'Make it yours.' : 'Welcome back.'} onClose={() => { setAccountOpen(false); setError(''); }}>
        <form className="account-form" onSubmit={submitAccount}>
          <p>{accountMode === 'register' ? 'Create an account to keep your booking requests together.' : 'Sign in to see your visit requests and booking status.'}</p>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {accountMode === 'register' && <>
            <label className="field"><span>Full name</span><input autoComplete="name" value={accountForm.fullName} onChange={(e) => setAccountForm({ ...accountForm, fullName: e.target.value })} required maxLength="120" /></label>
            <label className="field"><span>Phone</span><input type="tel" autoComplete="tel" value={accountForm.phone} onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })} required maxLength="30" /></label>
          </>}
          <label className="field"><span>Email</span><input type="email" autoComplete="email" value={accountForm.email} onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })} required maxLength="180" /></label>
          <label className="field"><span>Password</span><input type="password" autoComplete={accountMode === 'register' ? 'new-password' : 'current-password'} value={accountForm.password} onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })} required minLength={accountMode === 'register' ? 10 : 1} maxLength="72" />{accountMode === 'register' && <small className="field-hint">Use at least 10 characters.</small>}</label>
          <button className="button button-dark button-full" disabled={busy}>{busy ? 'One moment…' : accountMode === 'register' ? 'Create account' : 'Sign in'} <span>↗</span></button>
          <p className="switch-mode">{accountMode === 'register' ? 'Already have an account?' : 'New to Volt House?'} <button type="button" onClick={() => { setAccountMode(accountMode === 'register' ? 'login' : 'register'); setError(''); }}>{accountMode === 'register' ? 'Sign in' : 'Create one'}</button></p>
        </form>
      </Modal>}

      {bookingsOpen && <Modal title="Your showroom visits." onClose={() => setBookingsOpen(false)} wide>
        <div className="my-bookings">
          {myBookings.length === 0 ? <div className="empty-state"><span>◌</span><h3>No requests just yet</h3><p>When you book a visit, it’ll be right here.</p><button className="button button-dark" onClick={() => { setBookingsOpen(false); scrollToModels(); }}>Explore scooters ↘</button></div> : myBookings.map((booking) => <article className="my-booking-row" key={booking.id}>
            <div className="my-booking-icon">V</div><div className="my-booking-info"><span className="eyebrow">{booking.referenceCode}</span><h3>{booking.modelName}</h3><p>{booking.branchName} · {new Date(booking.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
            <span className={`pill pill-${booking.status.toLowerCase()}`}>{booking.status}</span>
            {(booking.status === 'PENDING' || booking.status === 'APPROVED') && <button className="text-link cancel-booking" onClick={() => cancelBooking(booking)}>Cancel</button>}
          </article>)}
          <div className="payment-note"><span>₹</span><p><b>All good things happen in person.</b><br />Bookings are requests only. No online payment is collected.</p></div>
        </div>
      </Modal>}
    </>
  );
}

export default function App() {
  return window.location.pathname.startsWith('/admin') ? <AdminApp /> : <Storefront />;
}
