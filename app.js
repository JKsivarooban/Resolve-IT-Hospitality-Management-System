/* =====================================================================
   Resolve IT – NEAM Health Care  |  app.js
   One script shared by all four pages. Each page has
   <body data-page="..."> and the matching init function runs.

   Sections
   1. Constants & small helpers
   2. "Database" (localStorage) + demo seed data
   3. Session (sessionStorage) & shared UI (header, toast)
   4. Login page
   5. Patient page (with "New Complaint" modal)
   6. Management page
   7. Resolver page
   ===================================================================== */
'use strict';

/* ---------- 1. Constants & helpers ---------- */
const DB_KEY = 'resolveit_db_v2';
const SESSION_KEY = 'resolveit_session';
const REMEMBER_KEY = 'resolveit_remembered_email';
const ROLE_PAGE = { patient: 'patient.html', management: 'management.html', resolver: 'resolver.html' };

// Each complaint category maps to the type of resolver who can fix it
const CATEGORIES = {
  'Water / Plumbing':      { resolver: 'Plumber',     icon: '💧' },
  'Electrical':            { resolver: 'Electrician', icon: '⚡' },
  'Cleaning / Hygiene':    { resolver: 'Cleaner',     icon: '🧹' },
  'Furniture / Carpentry': { resolver: 'Carpenter',   icon: '🪑' }
};
const WARDS = ['General Ward', 'ICU', 'Maternity', 'Pediatrics', 'Surgical Ward', 'Private Room', 'Emergency'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Emergency'];
const PRIORITY_RANK = { Emergency: 0, High: 1, Medium: 2, Low: 3 };
const STATUS_FLOW = ['Submitted', 'Assigned', 'In Progress', 'Completed'];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const now = () => new Date().toISOString();
const fmt = iso => new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

// Escape user text before putting it into innerHTML (prevents HTML/script injection)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const badge = status => `<span class="badge ${status.replace(' ', '')}">${status}</span>`;
const stars = n => `<span class="stars-read" title="${n}/5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;

function stepper(status) {
  const i = STATUS_FLOW.indexOf(status);
  const completed = status === 'Completed';
  return `<ol class="stepper">${STATUS_FLOW.map((s, k) => {
    const done = completed ? true : k < i;
    const current = !completed && k === i;
    return `<li class="${done ? 'done' : current ? 'current' : ''}"><span>${done ? '✓' : k + 1}</span>${s}</li>`;
  }).join('')}</ol>`;
}

function statCard(label, value, color = '') {
  return `<div class="stat"><span class="lbl"><i class="dot ${color}"></i>${label}</span><b>${value}</b></div>`;
}

function avgRating(list) {
  const rated = list.filter(c => c.feedback);
  if (!rated.length) return null;
  return rated.reduce((sum, c) => sum + c.feedback.rating, 0) / rated.length;
}

/* ---------- 2. Database (localStorage) ---------- */
function seedData() {
  const ago = h => new Date(Date.now() - h * 3600e3).toISOString();
  const H = (status, hrs, note) => ({ status, at: ago(hrs), note });
  return {
    counter: 1003,
    users: [
      { id: 'u1', role: 'patient',    email: 'patient@neam.com',     password: 'patient123',     name: 'Ravi Kumar' },
      { id: 'u2', role: 'management', email: 'admin@neam.com',       password: 'admin123',       name: 'Anitha' },
      { id: 'r1', role: 'resolver',   email: 'plumber@neam.com',     password: 'plumber123',     name: 'Murugan',  specialty: 'Plumber' },
      { id: 'r2', role: 'resolver',   email: 'electrician@neam.com', password: 'electrician123', name: 'Karthik',  specialty: 'Electrician' },
      { id: 'r3', role: 'resolver',   email: 'cleaner@neam.com',     password: 'cleaner123',     name: 'Lakshmi',  specialty: 'Cleaner' },
      { id: 'r4', role: 'resolver',   email: 'carpenter@neam.com',   password: 'carpenter123',   name: 'Selvam',   specialty: 'Carpenter' }
    ],
    complaints: [
      {
        id: 'RIT-1003', patientId: 'u1', patientName: 'Ravi Kumar', title: 'Room not cleaned today',
        category: 'Cleaning / Hygiene', ward: 'General Ward', room: '204', priority: 'Medium',
        description: 'Floor and bathroom were not cleaned this morning.',
        status: 'Submitted', assignedTo: null, createdAt: ago(1), resolverNote: '', feedback: null,
        history: [H('Submitted', 1, 'Complaint registered')]
      },
      {
        id: 'RIT-1002', patientId: 'u1', patientName: 'Ravi Kumar', title: 'Light flickering near bed',
        category: 'Electrical', ward: 'General Ward', room: '204', priority: 'High',
        description: 'The light above my bed keeps flickering and sometimes switches off.',
        status: 'In Progress', assignedTo: 'r2', createdAt: ago(6), resolverNote: '', feedback: null,
        history: [H('Submitted', 6, 'Complaint registered'), H('Assigned', 5, 'Assigned to Karthik (Electrician)'), H('In Progress', 3, 'Resolver started working')]
      },
      {
        id: 'RIT-1001', patientId: 'u1', patientName: 'Ravi Kumar', title: 'Tap leaking in bathroom',
        category: 'Water / Plumbing', ward: 'General Ward', room: '204', priority: 'High',
        description: 'Bathroom tap is dripping continuously and the floor is wet.',
        status: 'Completed', assignedTo: 'r1', createdAt: ago(30), resolverNote: 'Replaced the washer. Leak fixed.', feedback: null,
        history: [H('Submitted', 30, 'Complaint registered'), H('Assigned', 28, 'Assigned to Murugan (Plumber)'), H('In Progress', 26, 'Resolver started working'), H('Completed', 24, 'Work completed')]
      }
    ]
  };
}

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* corrupted data – fall through and re-seed */ }
  const db = seedData();
  saveDB(db);
  return db;
}
function saveDB(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }

// Re-render a page automatically when another browser tab changes the data
function liveRefresh(renderFn) {
  window.addEventListener('storage', e => { if (e.key === DB_KEY) renderFn(); });
}

/* ---------- 3. Session & shared UI ---------- */
// sessionStorage is per-tab, so you can log in as Patient in one tab and Manager in another.
function getSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
}
function startSession(user) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, role: user.role, name: user.name }));
  location.href = ROLE_PAGE[user.role];
}
// Route guard: kicks the visitor back to login if the role is wrong
function requireRole(role) {
  const s = getSession();
  if (!s || s.role !== role) { location.href = 'index.html'; return null; }
  return s;
}
function mountHeader(user) {
  $('#topbar').innerHTML = `
    <div class="topbar-inner">
      <div class="brand">
        <img src="images/logo.png" alt="NEAM Health Care">
        <span class="sep"></span>
        <span class="product">Resolve IT</span>
      </div>
      <div class="spacer"></div>
      <span class="role-pill">${esc(cap(user.role))}</span>
      <span class="user-name">${esc(user.name)}</span>
      <button class="btn btn-outline btn-sm" id="logoutBtn">Logout</button>
    </div>`;
  $('#logoutBtn').onclick = () => { sessionStorage.removeItem(SESSION_KEY); location.href = 'index.html'; };
}
function toast(msg, type = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
}
function fillSelect(el, items, firstLabel) {
  el.innerHTML = (firstLabel ? `<option value="">${firstLabel}</option>` : '') + items.map(i => `<option>${esc(i)}</option>`).join('');
}

// Shared business logic used by Management (manual + auto assign)
function activeLoad(db, resolverId) {
  return db.complaints.filter(c => c.assignedTo === resolverId && c.status !== 'Completed').length;
}
function assign(db, complaint, resolverId) {
  const r = db.users.find(u => u.id === resolverId);
  const verb = complaint.assignedTo ? 'Re-assigned to' : 'Assigned to';
  complaint.assignedTo = resolverId;
  complaint.status = 'Assigned';
  complaint.history.push({ status: 'Assigned', at: now(), note: `${verb} ${r.name} (${r.specialty})` });
}

/* ---------- 4. Login page ---------- */
const DEMO = {
  patient: [['patient@neam.com', 'patient123']],
  management: [['admin@neam.com', 'admin123']],
  resolver: [['plumber@neam.com', 'plumber123'], ['electrician@neam.com', 'electrician123'], ['cleaner@neam.com', 'cleaner123'], ['carpenter@neam.com', 'carpenter123']]
};

function initLogin() {
  const s = getSession();
  if (s) { location.href = ROLE_PAGE[s.role]; return; }

  let role = 'patient';
  let register = false;
  const err = $('#err');

  // "Remember me" = pre-fill the last used email
  const remembered = localStorage.getItem(REMEMBER_KEY);
  if (remembered) { $('#email').value = remembered; $('#remember').checked = true; }

  function updateUI() {
    if (role !== 'patient') register = false;
    $$('.seg button').forEach(b => b.classList.toggle('active', b.dataset.role === role));
    $('#nameField').classList.toggle('hidden', !register);
    $('#toggleReg').classList.toggle('hidden', role !== 'patient');
    $('#toggleReg').textContent = register ? 'Already registered? Sign in' : 'New patient? Create an account';
    $('#submitBtn').textContent = register ? 'Create Account' : 'Sign In';
    $('#cardTitle').textContent = register ? 'Create your account' : 'Hospital Services';
    $('#cardSub').textContent = register ? 'Register as a patient to raise and track complaints' : 'Sign in to access your healthcare portal';
    $('#demo').innerHTML = '<b>Demo logins (click to fill)</b>' +
      DEMO[role].map(([u, p]) => `<button type="button" class="chip" data-u="${u}" data-p="${p}">${u} / ${p}</button>`).join('');
    err.textContent = '';
  }

  $$('.seg button').forEach(b => b.addEventListener('click', () => { role = b.dataset.role; updateUI(); }));
  $('#toggleReg').addEventListener('click', () => { register = !register; updateUI(); });
  $('#demo').addEventListener('click', e => {
    const chip = e.target.closest('[data-u]');
    if (!chip) return;
    $('#email').value = chip.dataset.u;
    $('#password').value = chip.dataset.p;
  });
  $('#forgotBtn').addEventListener('click', () => toast('Please contact IT Support to reset your password'));
  $('#supportBtn').addEventListener('click', () => toast('IT Support: itsupport@neam.com'));
  $('#resetBtn').addEventListener('click', () => {
    localStorage.removeItem(DB_KEY);
    toast('Demo data reset');
  });

  $('#loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#email').value.trim().toLowerCase();
    const password = $('#password').value;
    const db = loadDB();

    if (register) {
      const name = $('#fullName').value.trim();
      if (!name || password.length < 4) {
        err.textContent = 'Enter your name and a password of at least 4 characters.';
        return;
      }
      if (db.users.some(u => u.email === email)) { err.textContent = 'This email is already registered.'; return; }
      const user = { id: 'u' + Date.now(), role: 'patient', email, password, name };
      db.users.push(user);
      saveDB(db);
      startSession(user);
      return;
    }

    const user = db.users.find(u => u.role === role && u.email === email && u.password === password);
    if (!user) { err.textContent = `Invalid email or password for ${role}.`; return; }
    if ($('#remember').checked) localStorage.setItem(REMEMBER_KEY, email); else localStorage.removeItem(REMEMBER_KEY);
    startSession(user);
  });

  updateUI();
}

/* ---------- 5. Patient page ---------- */
function initPatient() {
  const user = requireRole('patient');
  if (!user) return;
  mountHeader(user);

  fillSelect($('#category'), Object.keys(CATEGORIES), 'Select category');
  fillSelect($('#ward'), WARDS);
  fillSelect($('#priority'), PRIORITIES);
  fillSelect($('#fStatus'), STATUS_FLOW, 'All statuses');
  $('#priority').value = 'Medium';
  $('#patientName').value = user.name;

  // --- Modal open / close ---
  const modal = $('#modal');
  const openModal = () => { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); setTimeout(() => $('#title').focus(), 50); };
  const closeModal = () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); };
  $('#openForm').addEventListener('click', openModal);
  $('#cancelForm').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });   // click on dark area
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  // --- Submit a new complaint ---
  $('#complaintForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const db = loadDB();
    const id = 'RIT-' + (++db.counter);
    db.complaints.unshift({
      id, patientId: user.id, patientName: user.name,
      title: f.get('title').trim(), category: f.get('category'), ward: f.get('ward'),
      room: f.get('room').trim(), priority: f.get('priority'), description: f.get('description').trim(),
      status: 'Submitted', assignedTo: null, createdAt: now(), resolverNote: '', feedback: null,
      history: [{ status: 'Submitted', at: now(), note: 'Complaint registered' }]
    });
    saveDB(db);
    e.target.reset();
    $('#priority').value = 'Medium';
    closeModal();
    toast(`Complaint ${id} submitted`);
    render();
  });

  $('#search').addEventListener('input', render);
  $('#fStatus').addEventListener('change', render);

  // One click listener for the whole list (event delegation)
  $('#list').addEventListener('click', e => {
    const star = e.target.closest('[data-star]');
    if (star) {
      const box = star.parentElement;
      const n = +star.dataset.star;
      box.dataset.value = n;
      $$('[data-star]', box).forEach(b => b.classList.toggle('on', +b.dataset.star <= n));
      return;
    }
    const btn = e.target.closest('[data-action="feedback"]');
    if (!btn) return;
    const wrap = btn.closest('.fb');
    const rating = +$('.star-input', wrap).dataset.value;
    if (!rating) { toast('Please select a star rating', 'err'); return; }
    const db = loadDB();
    const c = db.complaints.find(x => x.id === btn.dataset.id);
    c.feedback = { rating, comment: $('textarea', wrap).value.trim(), at: now() };
    c.history.push({ status: 'Completed', at: now(), note: 'Patient submitted feedback' });
    saveDB(db);
    toast('Thank you for your feedback!');
    render();
  });

  function feedbackBlock(c) {
    if (c.status !== 'Completed') return '';
    if (c.feedback) {
      return `<div class="fb done"><p>Your feedback</p>${stars(c.feedback.rating)}
        ${c.feedback.comment ? `<div class="meta">“${esc(c.feedback.comment)}”</div>` : ''}</div>`;
    }
    return `<div class="fb"><p>Work completed – how did we do?</p>
      <div class="star-input" data-value="0">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}">★</button>`).join('')}</div>
      <textarea placeholder="Write a short comment (optional)"></textarea>
      <button class="btn btn-sm btn-success" data-action="feedback" data-id="${c.id}">Submit feedback</button></div>`;
  }

  function card(c, db) {
    const r = db.users.find(u => u.id === c.assignedTo);
    return `<article class="ccard">
      <div class="chead">
        <div><span class="cid">${c.id}</span>
          <span class="chip">${CATEGORIES[c.category].icon} ${esc(c.category)}</span>
          <span class="chip pri ${c.priority.toLowerCase()}">${c.priority}</span></div>
        ${badge(c.status)}
      </div>
      <h3>${esc(c.title)}</h3>
      <p class="muted">${esc(c.description)}</p>
      <p class="meta">Room ${esc(c.room)} · ${esc(c.ward)} · Raised ${fmt(c.createdAt)}</p>
      ${stepper(c.status)}
      <p class="meta">${r ? `Assigned to <b>${esc(r.name)}</b> (${r.specialty})` : 'Waiting for management to assign a resolver'}</p>
      ${c.resolverNote ? `<p class="note"><b>Resolver note:</b> ${esc(c.resolverNote)}</p>` : ''}
      <details><summary>View activity log</summary>
        <ul class="log">${c.history.map(h => `<li><b>${h.status}</b> – ${esc(h.note)} (${fmt(h.at)})</li>`).join('')}</ul>
      </details>
      ${feedbackBlock(c)}
    </article>`;
  }

  function render() {
    const db = loadDB();
    const q = $('#search').value.trim().toLowerCase();
    const fs = $('#fStatus').value;
    const mine = db.complaints.filter(c => c.patientId === user.id);
    $('#stats').innerHTML =
      statCard('My complaints', mine.length) +
      statCard('Open', mine.filter(c => c.status !== 'Completed').length, 'amber') +
      statCard('Resolved', mine.filter(c => c.status === 'Completed').length, 'green');
    const list = mine.filter(c => (!fs || c.status === fs) && (!q || `${c.id} ${c.title} ${c.category}`.toLowerCase().includes(q)));
    $('#list').innerHTML = list.length
      ? list.map(c => card(c, db)).join('')
      : '<div class="empty">No complaints found. Click <b>New Complaint</b> to raise your first one.</div>';
  }

  liveRefresh(render);
  render();
}

/* ---------- 6. Management page ---------- */
function initManagement() {
  const user = requireRole('management');
  if (!user) return;
  mountHeader(user);

  fillSelect($('#fStatus'), STATUS_FLOW, 'All statuses');
  fillSelect($('#fCat'), Object.keys(CATEGORIES), 'All categories');
  ['#fStatus', '#fCat'].forEach(s => $(s).addEventListener('change', render));
  $('#search').addEventListener('input', render);

  // Manual assign / re-assign
  $('#rows').addEventListener('click', e => {
    const btn = e.target.closest('[data-assign]');
    if (!btn) return;
    const id = btn.dataset.assign;
    const resolverId = $('#sel-' + id).value;
    if (!resolverId) { toast('No resolver available for this category', 'err'); return; }
    const db = loadDB();
    assign(db, db.complaints.find(c => c.id === id), resolverId);
    saveDB(db);
    toast(`${id} assigned`);
    render();
  });

  // Auto-assign: right resolver type + the one with the lightest workload
  $('#autoBtn').addEventListener('click', () => {
    const db = loadDB();
    let count = 0;
    db.complaints.filter(c => c.status === 'Submitted').forEach(c => {
      const needed = CATEGORIES[c.category].resolver;
      const pool = db.users
        .filter(u => u.role === 'resolver' && u.specialty === needed)
        .sort((a, b) => activeLoad(db, a.id) - activeLoad(db, b.id));
      if (pool[0]) { assign(db, c, pool[0].id); count++; }
    });
    saveDB(db);
    toast(count ? `${count} complaint(s) auto-assigned` : 'No new complaints to assign');
    render();
  });

  function row(c, db) {
    const resolvers = db.users.filter(u => u.role === 'resolver' && u.specialty === CATEGORIES[c.category].resolver);
    const current = db.users.find(u => u.id === c.assignedTo);
    let resolverCell;
    if (c.status === 'Submitted' || c.status === 'Assigned') {
      resolverCell = resolvers.length
        ? `<div class="assign-box">
             <select class="row-sel" id="sel-${c.id}">${resolvers.map(r =>
               `<option value="${r.id}" ${r.id === c.assignedTo ? 'selected' : ''}>${esc(r.name)} – ${r.specialty} (${activeLoad(db, r.id)} active)</option>`).join('')}</select>
             <button class="btn btn-sm" data-assign="${c.id}">${c.assignedTo ? 'Re-assign' : 'Assign'}</button>
           </div>`
        : '<span class="muted">No resolver available</span>';
    } else {
      resolverCell = current ? `<b>${esc(current.name)}</b><div class="meta">${current.specialty}</div>` : '—';
    }
    const fb = c.feedback
      ? `${stars(c.feedback.rating)}${c.feedback.comment ? `<div class="meta">“${esc(c.feedback.comment)}”</div>` : ''}`
      : '<span class="muted">—</span>';
    return `<tr>
      <td><b>${c.id}</b><div class="meta">${fmt(c.createdAt)}</div></td>
      <td>${esc(c.patientName)}<div class="meta">Room ${esc(c.room)} · ${esc(c.ward)}</div></td>
      <td><b>${esc(c.title)}</b><div class="meta">${CATEGORIES[c.category].icon} ${esc(c.category)}</div></td>
      <td><span class="chip pri ${c.priority.toLowerCase()}">${c.priority}</span></td>
      <td>${badge(c.status)}</td>
      <td>${resolverCell}</td>
      <td>${fb}</td>
    </tr>`;
  }

  function render() {
    const db = loadDB();
    const all = db.complaints;
    const rated = avgRating(all);
    $('#stats').innerHTML =
      statCard('Total complaints', all.length) +
      statCard('Unassigned', all.filter(c => c.status === 'Submitted').length, 'amber') +
      statCard('Assigned', all.filter(c => c.status === 'Assigned').length, 'blue') +
      statCard('In progress', all.filter(c => c.status === 'In Progress').length, 'purple') +
      statCard('Completed', all.filter(c => c.status === 'Completed').length, 'green') +
      statCard('Avg. rating', rated ? rated.toFixed(1) + ' ★' : '—', 'orange');

    const fs = $('#fStatus').value, fc = $('#fCat').value, q = $('#search').value.trim().toLowerCase();
    const list = all
      .filter(c => (!fs || c.status === fs) && (!fc || c.category === fc) &&
        (!q || `${c.id} ${c.patientName} ${c.room} ${c.title}`.toLowerCase().includes(q)))
      // Unassigned first, then by priority
      .sort((a, b) => (a.status === 'Submitted' ? 0 : 1) - (b.status === 'Submitted' ? 0 : 1) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    $('#rows').innerHTML = list.length ? list.map(c => row(c, db)).join('') : '<tr><td colspan="7" class="empty">No complaints match the filters.</td></tr>';

    const resolvers = db.users.filter(u => u.role === 'resolver');
    $('#perf').innerHTML = `<thead><tr><th>Resolver</th><th>Role</th><th>Assigned</th><th>Completed</th><th>Avg. rating</th></tr></thead><tbody>` +
      resolvers.map(r => {
        const mine = all.filter(c => c.assignedTo === r.id);
        const a = avgRating(mine);
        return `<tr><td><b>${esc(r.name)}</b></td><td>${r.specialty}</td><td>${mine.length}</td>
          <td>${mine.filter(c => c.status === 'Completed').length}</td><td>${a ? stars(Math.round(a)) + ' ' + a.toFixed(1) : '—'}</td></tr>`;
      }).join('') + '</tbody>';
  }

  liveRefresh(render);
  render();
}

/* ---------- 7. Resolver page ---------- */
function initResolver() {
  const user = requireRole('resolver');
  if (!user) return;
  mountHeader(user);
  const spec = loadDB().users.find(u => u.id === user.id)?.specialty || '';
  $('#pageTitle').textContent = `My Work Queue${spec ? ' – ' + spec : ''}`;

  $('#list').addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const db = loadDB();
    const c = db.complaints.find(x => x.id === btn.dataset.id);
    if (btn.dataset.action === 'start') {
      c.status = 'In Progress';
      c.history.push({ status: 'In Progress', at: now(), note: 'Resolver started working' });
      toast(`Started ${c.id}`);
    } else if (btn.dataset.action === 'complete') {
      c.status = 'Completed';
      c.resolverNote = $('#note-' + c.id).value.trim();
      c.history.push({ status: 'Completed', at: now(), note: 'Work completed' + (c.resolverNote ? ' – ' + c.resolverNote : '') });
      toast(`${c.id} marked as completed`);
    }
    saveDB(db);
    render();
  });

  function card(c) {
    let actions = '';
    if (c.status === 'Assigned') {
      actions = `<button class="btn btn-sm" data-action="start" data-id="${c.id}">Start work</button>`;
    } else if (c.status === 'In Progress') {
      actions = `<div class="field" style="margin-bottom:10px"><label>Work note (optional – visible to the patient)</label>
          <textarea id="note-${c.id}" placeholder="e.g. Replaced the faulty switch"></textarea></div>
        <button class="btn btn-sm btn-success" data-action="complete" data-id="${c.id}">Mark as completed</button>`;
    } else {
      actions = c.feedback
        ? `<div class="fb done"><p>Patient feedback</p>${stars(c.feedback.rating)}${c.feedback.comment ? `<div class="meta">“${esc(c.feedback.comment)}”</div>` : ''}</div>`
        : '<p class="meta">Waiting for the patient’s feedback…</p>';
    }
    return `<article class="ccard">
      <div class="chead">
        <div><span class="cid">${c.id}</span>
          <span class="chip">${CATEGORIES[c.category].icon} ${esc(c.category)}</span>
          <span class="chip pri ${c.priority.toLowerCase()}">${c.priority}</span></div>
        ${badge(c.status)}
      </div>
      <h3>${esc(c.title)}</h3>
      <p class="muted">${esc(c.description)}</p>
      <p class="meta">Patient: ${esc(c.patientName)} · Room ${esc(c.room)} · ${esc(c.ward)} · Raised ${fmt(c.createdAt)}</p>
      <div style="margin-top:14px">${actions}</div>
    </article>`;
  }

  function render() {
    const db = loadDB();
    const mine = db.complaints.filter(c => c.assignedTo === user.id);
    $('#stats').innerHTML =
      statCard('Total assigned to me', mine.length) +
      statCard('To start', mine.filter(c => c.status === 'Assigned').length, 'amber') +
      statCard('In progress', mine.filter(c => c.status === 'In Progress').length, 'purple') +
      statCard('Completed', mine.filter(c => c.status === 'Completed').length, 'green');
    // Active jobs first (highest priority on top), completed ones at the bottom
    const sorted = [...mine].sort((a, b) =>
      (a.status === 'Completed') - (b.status === 'Completed') || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    $('#list').innerHTML = sorted.length ? sorted.map(card).join('') : '<div class="empty">No complaints assigned to you yet. New work will appear here.</div>';
  }

  liveRefresh(render);
  render();
}

/* ---------- Boot: run the init for the current page ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  const inits = { login: initLogin, patient: initPatient, management: initManagement, resolver: initResolver };
  if (inits[page]) inits[page]();
});
