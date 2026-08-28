/**
 * ============================================================================
 * THE REGISTRY — School Management System
 * Main application logic: state, rendering, and event wiring.
 * ============================================================================
 */

// ===== ICONS (reused across dynamically-rendered UI) =====================

const ICONS = {
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"/></svg>',
  alertTriangle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  students: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5-10-5z"/><path d="M6 11v5c0 1.5 2.5 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/></svg>',
  teachers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="1.5"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/><path d="M7 10l3 2 4-4"/></svg>',
  classes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>',
  attendance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16" rx="2"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><line x1="8" y1="2.5" x2="8" y2="6.5"/><line x1="16" y1="2.5" x2="16" y2="6.5"/><path d="M8.5 14l2 2 4-4"/></svg>'
};

// ===== STATE ================================================================

const State = {
  user: null,
  students: [],
  teachers: [],
  classes: [],
  attendance: [],
  grades: [],
  users: [],
  myProfile: null,
  myAttendance: [],
  myGrades: [],
  loaded: { attendance: false, grades: false, users: false, myAttendance: false, myGrades: false }
};

let attendanceDraft = {};

const VIEW_TITLES = {
  dashboard: 'Dashboard', students: 'Students', teachers: 'Teachers',
  classes: 'Classes', attendance: 'Attendance', grades: 'Grades', users: 'Logins',
  myprofile: 'My Profile', myattendance: 'My Attendance', mygrades: 'My Grades'
};

// ===== UTILITIES ============================================================

function byId(id) { return document.getElementById(id); }

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function initials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  const a = parts[0] ? parts[0][0] : '';
  const b = parts[1] ? parts[1][0] : '';
  return (a + b).toUpperCase() || '?';
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(String(dateStr).length <= 10 ? dateStr + 'T00:00:00' : dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function todayIso() {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

function emptyState(title, desc) {
  return `<div class="empty-state">${ICONS.inbox}<strong>${escapeHtml(title)}</strong><p>${escapeHtml(desc)}</p></div>`;
}

function renderStatSkeleton() {
  return Array(4).fill(
    '<div class="stat-card"><div class="skeleton-line" style="width:55%;margin-bottom:16px;"></div><div class="skeleton-line" style="width:35%;height:28px;"></div></div>'
  ).join('');
}

// ===== TOAST =================================================================

function showToast(message, type) {
  type = type || 'info';
  const container = byId('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;
  const icon = type === 'success'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/></svg>'
    : type === 'error'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
    : '';
  const span = document.createElement('span');
  span.textContent = message;
  el.innerHTML = icon;
  el.appendChild(span);
  container.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(-8px)';
    setTimeout(() => el.remove(), 300);
  }, 3800);
}

// ===== MODAL ==================================================================

function openModal(html) {
  byId('modalContent').innerHTML = html;
  byId('modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  byId('modal').classList.add('hidden');
  byId('modalContent').innerHTML = '';
  document.body.style.overflow = '';
}

// ===== VIEW ROUTING / NAV =====================================================

function switchView(viewName) {
  document.querySelectorAll('.page-view').forEach(v => v.classList.add('hidden'));
  const target = byId('view-' + viewName);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-item[data-view]').forEach(n => n.classList.toggle('active', n.dataset.view === viewName));
  byId('mobileTitle').textContent = VIEW_TITLES[viewName] || '';
  closeSidebar();

  if (viewName === 'dashboard') renderDashboard();
  if (viewName === 'students') renderStudents();
  if (viewName === 'teachers') renderTeachers();
  if (viewName === 'classes') renderClasses();
  if (viewName === 'attendance') { if (!byId('attDate').value) byId('attDate').value = todayIso(); }
  if (viewName === 'grades') { populateGradeFilterOptions(); ensureGradesLoaded().then(renderGrades); }
  if (viewName === 'users') { ensureUsersLoaded().then(renderUsers); }
  if (viewName === 'myprofile') renderMyProfile();
  if (viewName === 'myattendance') { ensureMyAttendanceLoaded().then(renderMyAttendance); }
  if (viewName === 'mygrades') { ensureMyGradesLoaded().then(renderMyGrades); }
}

function openSidebar() { byId('sidebar').classList.add('open'); byId('sidebarBackdrop').classList.add('show'); }
function closeSidebar() { byId('sidebar').classList.remove('open'); byId('sidebarBackdrop').classList.remove('show'); }

// ===== AUTH ===================================================================

async function handleLogin(e) {
  e.preventDefault();
  const username = byId('loginUsername').value.trim();
  const password = byId('loginPassword').value;
  const errEl = byId('loginError');
  errEl.style.display = 'none';
  if (!username || !password) return;

  const btn = byId('loginBtn');
  const btnText = byId('loginBtnText');
  btn.disabled = true;
  btnText.innerHTML = '<span class="spinner"></span>';

  try {
    const res = await Api.login(username, password);
    const user = { username: res.username, name: res.name, role: res.role };
    Api.setCurrentUser(user);
    State.user = user;
    await enterApp();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  } finally {
    btn.disabled = false;
    btnText.textContent = 'Sign In';
  }
}

async function enterApp() {
  byId('loginView').classList.add('hidden');
  byId('appShell').classList.remove('hidden');

  byId('userName').textContent = State.user.name;
  byId('userRoleLabel').textContent = State.user.role;
  byId('userAvatar').textContent = initials(State.user.name);

  const role = State.user.role;
  document.querySelectorAll('.admin-only').forEach(el => el.classList.toggle('hidden', role !== 'Admin'));
  document.querySelectorAll('.staff-only').forEach(el => el.classList.toggle('hidden', role === 'Student'));
  document.querySelectorAll('.student-only').forEach(el => el.classList.toggle('hidden', role !== 'Student'));

  byId('todayDateLabel').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  if (role === 'Student') {
    try {
      State.myProfile = await Api.getMyProfile();
      switchView('myprofile');
    } catch (err) {
      showToast(err.message, 'error');
      switchView('myprofile');
    }
    return;
  }

  byId('dashGreeting').textContent = 'Welcome back, ' + (State.user.name || '').split(' ')[0];
  byId('attDate').value = todayIso();

  try {
    const [students, teachers, classes] = await Promise.all([Api.getStudents(), Api.getTeachers(), Api.getClasses()]);
    State.students = students;
    State.teachers = teachers;
    State.classes = classes;
    populateClassDropdowns();
    switchView('dashboard');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function handleLogout() {
  Api.setCurrentUser(null);
  State.user = null;
  State.students = []; State.teachers = []; State.classes = [];
  State.attendance = []; State.grades = []; State.users = [];
  State.myProfile = null; State.myAttendance = []; State.myGrades = [];
  State.loaded = { attendance: false, grades: false, users: false, myAttendance: false, myGrades: false };
  attendanceDraft = {};
  byId('loginForm').reset();
  byId('appShell').classList.add('hidden');
  byId('loginView').classList.remove('hidden');
}

function populateClassDropdowns() {
  const options = State.classes.map(c => `<option value="${escapeHtml(c.Name)}">${escapeHtml(c.Name)}</option>`).join('');
  byId('studentClassFilter').innerHTML = '<option value="">All classes</option>' + options;
  byId('attClass').innerHTML = '<option value="">Select class</option>' + options;
  byId('gradeClassFilter').innerHTML = '<option value="">All classes</option>' + options;
}

// ===== DASHBOARD ==============================================================

async function renderDashboard() {
  byId('statGrid').innerHTML = renderStatSkeleton();

  try {
    const stats = await Api.getDashboardStats();
    byId('statGrid').innerHTML = [
      statCard('Total Students', stats.totalStudents, ICONS.students),
      statCard('Total Teachers', stats.totalTeachers, ICONS.teachers),
      statCard('Classes', stats.totalClasses, ICONS.classes),
      statCard('Marked Today', stats.todayMarked, ICONS.attendance)
    ].join('');

    const pct = stats.todayAttendancePercent;
    const ring = byId('sealRingFill');
    const circumference = 264;
    if (pct === null || pct === undefined) {
      ring.style.strokeDashoffset = circumference;
      byId('sealRingText').textContent = '—';
      byId('sealHeadline').textContent = 'No attendance marked yet';
      byId('sealSub').textContent = "Mark today's attendance to see the seal fill in.";
    } else {
      ring.style.strokeDashoffset = String(circumference - (circumference * pct / 100));
      byId('sealRingText').textContent = pct + '%';
      byId('sealHeadline').textContent = pct >= 90 ? 'Excellent turnout today' : pct >= 75 ? 'Solid turnout today' : 'Attendance needs attention';
      byId('sealSub').textContent = stats.todayMarked + ' student' + (stats.todayMarked === 1 ? '' : 's') + ' marked so far today.';
    }
  } catch (err) {
    byId('statGrid').innerHTML = '';
    showToast(err.message, 'error');
  }

  renderRecentStudentsPanel();
  renderClassesOverviewPanel();
}

function statCard(label, value, icon) {
  return `<div class="stat-card"><div class="stat-label">${icon}${label}</div><div class="stat-value">${value === undefined || value === null ? 0 : value}</div></div>`;
}

function renderRecentStudentsPanel() {
  const panel = byId('recentStudentsPanel');
  if (State.students.length === 0) {
    panel.innerHTML = emptyState('No students yet', 'Add your first student from the Students tab.');
    return;
  }
  const recent = State.students.slice(-5).reverse();
  panel.innerHTML = recent.map(s => `
    <div class="list-row">
      <div class="name-with-avatar"><span class="avatar-sm">${escapeHtml(initials(s.Name))}</span>
        <div><div class="list-row-main">${escapeHtml(s.Name)}</div><div class="list-row-sub">${escapeHtml(s.Class || '—')}</div></div>
      </div>
    </div>`).join('');
}

function renderClassesOverviewPanel() {
  const panel = byId('classesOverviewPanel');
  if (State.classes.length === 0) {
    panel.innerHTML = emptyState('No classes yet', 'Set up your class structure from the Classes tab.');
    return;
  }
  panel.innerHTML = State.classes.map(c => {
    const count = State.students.filter(s => s.Class === c.Name).length;
    return `<div class="list-row">
      <div><div class="list-row-main">${escapeHtml(c.Name)}</div><div class="list-row-sub">${escapeHtml(c.ClassTeacher || 'No class teacher assigned')}</div></div>
      <span class="pill pill-teacher">${count} student${count === 1 ? '' : 's'}</span>
    </div>`;
  }).join('');
}

// ===== GENERIC ROW ACTIONS / EDIT / DELETE ====================================

function rowActionsHtml(type, id) {
  return `<div class="row-actions">
    <button class="btn-icon" data-action="edit" data-type="${type}" data-id="${escapeHtml(id)}" aria-label="Edit">${ICONS.edit}</button>
    <button class="btn-icon" data-action="delete" data-type="${type}" data-id="${escapeHtml(id)}" aria-label="Delete">${ICONS.trash}</button>
  </div>`;
}

function openEditModal(type, id) {
  const idField = type === 'users' ? 'Username' : 'ID';
  const list = State[type] || [];
  const record = list.find(r => String(r[idField]) === String(id));
  if (!record) return;
  if (type === 'students') openStudentForm(record);
  if (type === 'teachers') openTeacherForm(record);
  if (type === 'classes') openClassForm(record);
  if (type === 'grades') openGradeForm(record);
}

function confirmDelete(type, id) {
  const idField = type === 'users' ? 'Username' : 'ID';
  const list = State[type] || [];
  const record = list.find(r => String(r[idField]) === String(id));
  const label = record ? (record.Name || record.Username || 'this record') : 'this record';

  openModal(`
    <div class="modal-body" style="padding-top:26px;">
      <div class="confirm-icon">${ICONS.alertTriangle}</div>
      <h3 style="margin-bottom:8px;">Delete ${escapeHtml(label)}?</h3>
      <p class="text-muted" style="font-size:13.5px;">This can't be undone. The record will be permanently removed from the sheet.</p>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-modal-cancel>Cancel</button>
      <button class="btn btn-danger" id="confirmDeleteBtn">Delete</button>
    </div>
  `);

  byId('confirmDeleteBtn').onclick = async () => {
    const btn = byId('confirmDeleteBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';
    try {
      await deleteRecordByType(type, id);
      closeModal();
      showToast(label + ' was deleted.', 'success');
      await refreshAfterMutation(type);
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Delete';
    }
  };
}

function deleteRecordByType(type, id) {
  if (type === 'students') return Api.deleteStudent(id);
  if (type === 'teachers') return Api.deleteTeacher(id);
  if (type === 'classes') return Api.deleteClass(id);
  if (type === 'grades') return Api.deleteGrade(id);
  if (type === 'users') return Api.deleteUser(id);
}

async function refreshAfterMutation(type) {
  if (type === 'students') { State.students = await Api.getStudents(); renderStudents(); renderDashboard(); }
  if (type === 'teachers') { State.teachers = await Api.getTeachers(); renderTeachers(); renderDashboard(); }
  if (type === 'classes') { State.classes = await Api.getClasses(); populateClassDropdowns(); renderClasses(); renderDashboard(); }
  if (type === 'grades') { State.grades = await Api.getGrades(); renderGrades(); }
  if (type === 'users') { State.users = await Api.getUsers(); renderUsers(); }
}

// ===== STUDENTS ================================================================

function renderStudents() {
  const search = (byId('studentSearch').value || '').toLowerCase();
  const classFilter = byId('studentClassFilter').value;
  const canWrite = State.user.role === 'Admin';

  const rows = State.students.filter(s => {
    const matchesSearch = !search || (s.Name || '').toLowerCase().includes(search) || String(s.RollNo || '').toLowerCase().includes(search);
    const matchesClass = !classFilter || s.Class === classFilter;
    return matchesSearch && matchesClass;
  });

  const wrap = byId('studentsTableWrap');
  if (rows.length === 0) {
    wrap.innerHTML = emptyState('No students found', State.students.length === 0 ? 'Add your first student to get started.' : 'Try a different search or filter.');
    return;
  }

  const thead = `<thead><tr><th>Name</th><th>Class</th><th>Roll No.</th><th>Parent / Guardian</th><th>Contact</th>${canWrite ? '<th></th>' : ''}</tr></thead>`;

  const body = rows.map(s => `
    <tr>
      <td><div class="name-with-avatar"><span class="avatar-sm">${escapeHtml(initials(s.Name))}</span><div><div class="cell-name">${escapeHtml(s.Name)}</div><div class="cell-sub">${escapeHtml(s.Gender || '')}</div></div></div></td>
      <td>${escapeHtml(s.Class || '—')}</td>
      <td class="cell-mono">${escapeHtml(s.RollNo || '—')}</td>
      <td>${escapeHtml(s.ParentName || '—')}</td>
      <td class="cell-mono">${escapeHtml(s.ContactNumber || '—')}</td>
      ${canWrite ? `<td>${rowActionsHtml('students', s.ID)}</td>` : ''}
    </tr>`).join('');

  const cards = rows.map(s => `
    <div class="mcard">
      <div class="mcard-top"><div class="name-with-avatar"><span class="avatar-sm">${escapeHtml(initials(s.Name))}</span><span class="cell-name">${escapeHtml(s.Name)}</span></div></div>
      <div class="mcard-fields">
        <div><span>Class</span>${escapeHtml(s.Class || '—')}</div>
        <div><span>Roll No.</span>${escapeHtml(s.RollNo || '—')}</div>
        <div><span>Parent</span>${escapeHtml(s.ParentName || '—')}</div>
        <div><span>Contact</span>${escapeHtml(s.ContactNumber || '—')}</div>
      </div>
      ${canWrite ? `<div class="mcard-actions">${rowActionsHtml('students', s.ID)}</div>` : ''}
    </div>`).join('');

  wrap.innerHTML = `<table>${thead}<tbody>${body}</tbody></table><div class="mobile-cards">${cards}</div>`;
}

function openStudentForm(record) {
  const isEdit = !!record;
  const classOptions = State.classes.map(c => `<option value="${escapeHtml(c.Name)}" ${record && record.Class === c.Name ? 'selected' : ''}>${escapeHtml(c.Name)}</option>`).join('');

  openModal(`
    <div class="modal-header"><h3>${isEdit ? 'Edit Student' : 'Add Student'}</h3><button class="modal-close" data-modal-cancel>${ICONS.close}</button></div>
    <form id="studentForm">
      <div class="modal-body">
        <div class="form-grid">
          <div class="field field-full"><label>Full Name</label><input type="text" name="Name" required value="${escapeHtml(record && record.Name || '')}"></div>
          <div class="field"><label>Class</label><select name="Class" required><option value="">Select class</option>${classOptions}</select></div>
          <div class="field"><label>Roll No.</label><input type="text" name="RollNo" value="${escapeHtml(record && record.RollNo || '')}"></div>
          <div class="field">
            <label>Gender</label>
            <select name="Gender">
              <option value="">—</option>
              <option value="Female" ${record && record.Gender === 'Female' ? 'selected' : ''}>Female</option>
              <option value="Male" ${record && record.Gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Other" ${record && record.Gender === 'Other' ? 'selected' : ''}>Other</option>
            </select>
          </div>
          <div class="field"><label>Date of Birth</label><input type="date" name="DOB" value="${escapeHtml(record && record.DOB || '')}"></div>
          <div class="field"><label>Parent / Guardian</label><input type="text" name="ParentName" value="${escapeHtml(record && record.ParentName || '')}"></div>
          <div class="field"><label>Contact Number</label><input type="tel" name="ContactNumber" value="${escapeHtml(record && record.ContactNumber || '')}"></div>
          <div class="field field-full"><label>Address</label><input type="text" name="Address" value="${escapeHtml(record && record.Address || '')}"></div>
          <div class="field"><label>Admission Date</label><input type="date" name="AdmissionDate" value="${escapeHtml(record && record.AdmissionDate || todayIso())}"></div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
        <button type="submit" class="btn btn-primary" id="studentFormSubmit">${isEdit ? 'Save Changes' : 'Add Student'}</button>
      </div>
    </form>`);

  byId('studentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (isEdit) data.ID = record.ID;
    const btn = byId('studentFormSubmit');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    try {
      if (isEdit) await Api.updateStudent(data); else await Api.addStudent(data);
      closeModal();
      showToast('Student ' + (isEdit ? 'updated' : 'added') + '.', 'success');
      State.students = await Api.getStudents();
      renderStudents();
      renderDashboard();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false; btn.textContent = isEdit ? 'Save Changes' : 'Add Student';
    }
  });
}

// ===== TEACHERS ================================================================

function renderTeachers() {
  const search = (byId('teacherSearch').value || '').toLowerCase();
  const canWrite = State.user.role === 'Admin';
  const rows = State.teachers.filter(t => !search || (t.Name || '').toLowerCase().includes(search) || (t.Subject || '').toLowerCase().includes(search));

  const wrap = byId('teachersTableWrap');
  if (rows.length === 0) {
    wrap.innerHTML = emptyState('No teachers found', State.teachers.length === 0 ? 'Add your first teacher to get started.' : 'Try a different search.');
    return;
  }

  const thead = `<thead><tr><th>Name</th><th>Subject</th><th>Contact</th><th>Email</th>${canWrite ? '<th></th>' : ''}</tr></thead>`;
  const body = rows.map(t => `
    <tr>
      <td><div class="name-with-avatar"><span class="avatar-sm">${escapeHtml(initials(t.Name))}</span><span class="cell-name">${escapeHtml(t.Name)}</span></div></td>
      <td>${escapeHtml(t.Subject || '—')}</td>
      <td class="cell-mono">${escapeHtml(t.ContactNumber || '—')}</td>
      <td>${escapeHtml(t.Email || '—')}</td>
      ${canWrite ? `<td>${rowActionsHtml('teachers', t.ID)}</td>` : ''}
    </tr>`).join('');

  const cards = rows.map(t => `
    <div class="mcard">
      <div class="mcard-top"><div class="name-with-avatar"><span class="avatar-sm">${escapeHtml(initials(t.Name))}</span><span class="cell-name">${escapeHtml(t.Name)}</span></div></div>
      <div class="mcard-fields">
        <div><span>Subject</span>${escapeHtml(t.Subject || '—')}</div>
        <div><span>Contact</span>${escapeHtml(t.ContactNumber || '—')}</div>
        <div><span>Email</span>${escapeHtml(t.Email || '—')}</div>
        <div><span>Joined</span>${formatDateDisplay(t.JoiningDate)}</div>
      </div>
      ${canWrite ? `<div class="mcard-actions">${rowActionsHtml('teachers', t.ID)}</div>` : ''}
    </div>`).join('');

  wrap.innerHTML = `<table>${thead}<tbody>${body}</tbody></table><div class="mobile-cards">${cards}</div>`;
}

function openTeacherForm(record) {
  const isEdit = !!record;
  openModal(`
    <div class="modal-header"><h3>${isEdit ? 'Edit Teacher' : 'Add Teacher'}</h3><button class="modal-close" data-modal-cancel>${ICONS.close}</button></div>
    <form id="teacherForm">
      <div class="modal-body">
        <div class="form-grid">
          <div class="field field-full"><label>Full Name</label><input type="text" name="Name" required value="${escapeHtml(record && record.Name || '')}"></div>
          <div class="field"><label>Subject</label><input type="text" name="Subject" value="${escapeHtml(record && record.Subject || '')}"></div>
          <div class="field"><label>Qualification</label><input type="text" name="Qualification" value="${escapeHtml(record && record.Qualification || '')}"></div>
          <div class="field"><label>Contact Number</label><input type="tel" name="ContactNumber" value="${escapeHtml(record && record.ContactNumber || '')}"></div>
          <div class="field"><label>Email</label><input type="email" name="Email" value="${escapeHtml(record && record.Email || '')}"></div>
          <div class="field field-full"><label>Joining Date</label><input type="date" name="JoiningDate" value="${escapeHtml(record && record.JoiningDate || todayIso())}"></div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
        <button type="submit" class="btn btn-primary" id="teacherFormSubmit">${isEdit ? 'Save Changes' : 'Add Teacher'}</button>
      </div>
    </form>`);

  byId('teacherForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (isEdit) data.ID = record.ID;
    const btn = byId('teacherFormSubmit');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    try {
      if (isEdit) await Api.updateTeacher(data); else await Api.addTeacher(data);
      closeModal();
      showToast('Teacher ' + (isEdit ? 'updated' : 'added') + '.', 'success');
      State.teachers = await Api.getTeachers();
      renderTeachers();
      renderDashboard();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false; btn.textContent = isEdit ? 'Save Changes' : 'Add Teacher';
    }
  });
}

// ===== CLASSES ==================================================================

function renderClasses() {
  const canWrite = State.user.role === 'Admin';
  const rows = State.classes;
  const wrap = byId('classesTableWrap');

  if (rows.length === 0) {
    wrap.innerHTML = emptyState('No classes yet', 'Add a class (e.g. "Grade 5 - A") before adding students.');
    return;
  }

  const countFor = (name) => State.students.filter(s => s.Class === name).length;
  const thead = `<thead><tr><th>Class</th><th>Class Teacher</th><th>Students</th>${canWrite ? '<th></th>' : ''}</tr></thead>`;
  const body = rows.map(c => `
    <tr>
      <td class="cell-name">${escapeHtml(c.Name)}</td>
      <td>${escapeHtml(c.ClassTeacher || '—')}</td>
      <td class="cell-mono">${countFor(c.Name)}</td>
      ${canWrite ? `<td>${rowActionsHtml('classes', c.ID)}</td>` : ''}
    </tr>`).join('');

  const cards = rows.map(c => `
    <div class="mcard">
      <div class="mcard-top"><span class="cell-name">${escapeHtml(c.Name)}</span></div>
      <div class="mcard-fields"><div><span>Class Teacher</span>${escapeHtml(c.ClassTeacher || '—')}</div><div><span>Students</span>${countFor(c.Name)}</div></div>
      ${canWrite ? `<div class="mcard-actions">${rowActionsHtml('classes', c.ID)}</div>` : ''}
    </div>`).join('');

  wrap.innerHTML = `<table>${thead}<tbody>${body}</tbody></table><div class="mobile-cards">${cards}</div>`;
}

function openClassForm(record) {
  const isEdit = !!record;
  const teacherOptions = State.teachers.map(t => `<option value="${escapeHtml(t.Name)}" ${record && record.ClassTeacher === t.Name ? 'selected' : ''}>${escapeHtml(t.Name)}</option>`).join('');

  openModal(`
    <div class="modal-header"><h3>${isEdit ? 'Edit Class' : 'Add Class'}</h3><button class="modal-close" data-modal-cancel>${ICONS.close}</button></div>
    <form id="classForm">
      <div class="modal-body">
        <div class="form-grid">
          <div class="field field-full"><label>Class Name</label><input type="text" name="Name" required placeholder="e.g. Grade 5 - A" value="${escapeHtml(record && record.Name || '')}"></div>
          <div class="field field-full"><label>Class Teacher</label><select name="ClassTeacher"><option value="">— None assigned —</option>${teacherOptions}</select></div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
        <button type="submit" class="btn btn-primary" id="classFormSubmit">${isEdit ? 'Save Changes' : 'Add Class'}</button>
      </div>
    </form>`);

  byId('classForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (isEdit) data.ID = record.ID;
    const btn = byId('classFormSubmit');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    try {
      if (isEdit) await Api.updateClass(data); else await Api.addClass(data);
      closeModal();
      showToast('Class ' + (isEdit ? 'updated' : 'added') + '.', 'success');
      State.classes = await Api.getClasses();
      populateClassDropdowns();
      renderClasses();
      renderDashboard();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false; btn.textContent = isEdit ? 'Save Changes' : 'Add Class';
    }
  });
}

// ===== ATTENDANCE ================================================================

async function loadAttendanceRegister() {
  const className = byId('attClass').value;
  const date = byId('attDate').value;
  const listEl = byId('attendanceList');

  if (!className || !date) {
    showToast('Choose both a class and a date first.', 'error');
    return;
  }

  listEl.innerHTML = `<div class="empty-state"><span class="spinner" style="color:var(--chalkboard-light);width:22px;height:22px;"></span><p style="margin-top:10px;">Loading register…</p></div>`;

  try {
    if (!State.loaded.attendance) {
      State.attendance = await Api.getAttendance();
      State.loaded.attendance = true;
    }
  } catch (err) {
    showToast(err.message, 'error');
    listEl.innerHTML = emptyState('Could not load attendance', err.message);
    return;
  }

  const classStudents = State.students.filter(s => s.Class === className);
  if (classStudents.length === 0) {
    listEl.innerHTML = emptyState('No students in this class', 'Add students to this class first.');
    return;
  }

  attendanceDraft = {};
  classStudents.forEach(s => {
    const existing = State.attendance.find(a => String(a.StudentID) === String(s.ID) && a.Date === date);
    attendanceDraft[s.ID] = existing ? existing.Status : 'Present';
  });

  listEl.innerHTML = classStudents.map(s => `
    <div class="attendance-row" data-student-id="${escapeHtml(s.ID)}">
      <div class="attendance-who">
        <span class="avatar-sm">${escapeHtml(initials(s.Name))}</span>
        <span class="cell-name">${escapeHtml(s.Name)}</span>
        <span class="roll">${escapeHtml(s.RollNo || '')}</span>
      </div>
      <div class="status-toggle">
        <button type="button" class="status-btn st-present ${attendanceDraft[s.ID] === 'Present' ? 'active' : ''}" data-status="Present">Present</button>
        <button type="button" class="status-btn st-late ${attendanceDraft[s.ID] === 'Late' ? 'active' : ''}" data-status="Late">Late</button>
        <button type="button" class="status-btn st-absent ${attendanceDraft[s.ID] === 'Absent' ? 'active' : ''}" data-status="Absent">Absent</button>
      </div>
    </div>`).join('');
}

async function saveAttendanceRegister() {
  const className = byId('attClass').value;
  const date = byId('attDate').value;
  if (!className || !date || Object.keys(attendanceDraft).length === 0) {
    showToast('Load a register before saving.', 'error');
    return;
  }

  const records = State.students.filter(s => s.Class === className).map(s => ({
    Date: date, StudentID: s.ID, StudentName: s.Name, Class: className,
    Status: attendanceDraft[s.ID] || 'Present'
  }));

  const btn = byId('attSaveBtn');
  const original = btn.textContent;
  btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';

  try {
    await Api.saveAttendance(records);
    records.forEach(rec => {
      const idx = State.attendance.findIndex(a => String(a.StudentID) === String(rec.StudentID) && a.Date === rec.Date);
      if (idx >= 0) State.attendance[idx] = Object.assign({}, State.attendance[idx], rec);
      else State.attendance.push(rec);
    });
    showToast('Attendance saved for ' + records.length + ' students.', 'success');
    if (byId('view-dashboard') && !byId('view-dashboard').classList.contains('hidden')) renderDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
}

// ===== GRADES =====================================================================

async function ensureGradesLoaded() {
  if (!State.loaded.grades) {
    State.grades = await Api.getGrades();
    State.loaded.grades = true;
  }
}

function populateGradeFilterOptions() {
  const studentOptions = State.students.map(s => `<option value="${escapeHtml(s.ID)}">${escapeHtml(s.Name)}</option>`).join('');
  byId('gradeStudentFilter').innerHTML = '<option value="">All students</option>' + studentOptions;
}

function renderGrades() {
  const classFilter = byId('gradeClassFilter').value;
  const studentFilter = byId('gradeStudentFilter').value;
  let rows = State.grades.filter(g => (!classFilter || g.Class === classFilter) && (!studentFilter || String(g.StudentID) === String(studentFilter)));
  rows = rows.slice().sort((a, b) => String(b.Date || '').localeCompare(String(a.Date || '')));

  const wrap = byId('gradesTableWrap');
  if (rows.length === 0) {
    wrap.innerHTML = emptyState('No grade entries found', State.grades.length === 0 ? 'Add your first grade entry to get started.' : 'Try a different filter.');
    return;
  }

  const thead = `<thead><tr><th>Student</th><th>Class</th><th>Subject</th><th>Exam</th><th>Marks</th><th>Term</th><th>Date</th><th></th></tr></thead>`;
  const body = rows.map(g => `
    <tr>
      <td class="cell-name">${escapeHtml(g.StudentName)}</td>
      <td>${escapeHtml(g.Class || '—')}</td>
      <td>${escapeHtml(g.Subject || '—')}</td>
      <td>${escapeHtml(g.ExamType || '—')}</td>
      <td class="cell-mono">${escapeHtml(g.Marks)}/${escapeHtml(g.MaxMarks)}</td>
      <td>${escapeHtml(g.Term || '—')}</td>
      <td class="cell-sub">${formatDateDisplay(g.Date)}</td>
      <td>${rowActionsHtml('grades', g.ID)}</td>
    </tr>`).join('');

  const cards = rows.map(g => `
    <div class="mcard">
      <div class="mcard-top"><span class="cell-name">${escapeHtml(g.StudentName)}</span><span class="pill pill-teacher">${escapeHtml(g.Marks)}/${escapeHtml(g.MaxMarks)}</span></div>
      <div class="mcard-fields">
        <div><span>Class</span>${escapeHtml(g.Class || '—')}</div>
        <div><span>Subject</span>${escapeHtml(g.Subject || '—')}</div>
        <div><span>Exam</span>${escapeHtml(g.ExamType || '—')}</div>
        <div><span>Term</span>${escapeHtml(g.Term || '—')}</div>
      </div>
      <div class="mcard-actions">${rowActionsHtml('grades', g.ID)}</div>
    </div>`).join('');

  wrap.innerHTML = `<table>${thead}<tbody>${body}</tbody></table><div class="mobile-cards">${cards}</div>`;
}

function openGradeForm(record) {
  const isEdit = !!record;
  const studentOptions = State.students.map(s => `<option value="${escapeHtml(s.ID)}" data-name="${escapeHtml(s.Name)}" data-class="${escapeHtml(s.Class || '')}" ${record && String(record.StudentID) === String(s.ID) ? 'selected' : ''}>${escapeHtml(s.Name)} — ${escapeHtml(s.Class || '')}</option>`).join('');
  const examTypes = ['Quiz', 'Unit Test', 'Midterm', 'Final', 'Assignment'];

  openModal(`
    <div class="modal-header"><h3>${isEdit ? 'Edit Grade Entry' : 'Add Grade Entry'}</h3><button class="modal-close" data-modal-cancel>${ICONS.close}</button></div>
    <form id="gradeForm">
      <div class="modal-body">
        <div class="form-grid">
          <div class="field field-full"><label>Student</label><select name="StudentID" id="gradeStudentSelect" required><option value="">Select student</option>${studentOptions}</select></div>
          <div class="field"><label>Subject</label><input type="text" name="Subject" required value="${escapeHtml(record && record.Subject || '')}"></div>
          <div class="field"><label>Exam Type</label><select name="ExamType">${examTypes.map(o => `<option ${record && record.ExamType === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
          <div class="field"><label>Marks Obtained</label><input type="number" step="0.01" name="Marks" required value="${escapeHtml(record && record.Marks !== undefined ? record.Marks : '')}"></div>
          <div class="field"><label>Max Marks</label><input type="number" step="0.01" name="MaxMarks" required value="${escapeHtml(record && record.MaxMarks !== undefined ? record.MaxMarks : 100)}"></div>
          <div class="field"><label>Term</label><input type="text" name="Term" placeholder="e.g. Term 1" value="${escapeHtml(record && record.Term || '')}"></div>
          <div class="field"><label>Date</label><input type="date" name="Date" value="${escapeHtml(record && record.Date || todayIso())}"></div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
        <button type="submit" class="btn btn-primary" id="gradeFormSubmit">${isEdit ? 'Save Changes' : 'Add Entry'}</button>
      </div>
    </form>`);

  byId('gradeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const sel = byId('gradeStudentSelect');
    const opt = sel.options[sel.selectedIndex];
    data.StudentName = opt ? opt.dataset.name : '';
    data.Class = opt ? opt.dataset.class : '';
    if (isEdit) data.ID = record.ID;

    const btn = byId('gradeFormSubmit');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    try {
      await Api.saveGrades([data]);
      closeModal();
      showToast('Grade entry ' + (isEdit ? 'updated' : 'added') + '.', 'success');
      State.grades = await Api.getGrades();
      renderGrades();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false; btn.textContent = isEdit ? 'Save Changes' : 'Add Entry';
    }
  });
}

// ===== STAFF LOGINS (ADMIN ONLY) ====================================================

async function ensureUsersLoaded() {
  if (!State.loaded.users) {
    State.users = await Api.getUsers();
    State.loaded.users = true;
  }
}

function rowActionsForUser(username) {
  return `<div class="row-actions"><button class="btn-icon" data-action="delete" data-type="users" data-id="${escapeHtml(username)}" aria-label="Delete">${ICONS.trash}</button></div>`;
}

function pillClassForRole(role) {
  if (role === 'Admin') return 'pill-admin';
  if (role === 'Student') return 'pill-student';
  return 'pill-teacher';
}

function linkedStudentName(u) {
  if (u.Role !== 'Student' || !u.StudentID) return '—';
  const s = State.students.find(st => String(st.ID) === String(u.StudentID));
  return s ? s.Name : '(student not found)';
}

function renderUsers() {
  const rows = State.users;
  const wrap = byId('usersTableWrap');
  if (rows.length === 0) {
    wrap.innerHTML = emptyState('No staff logins yet', 'Add a login so staff and students can sign in.');
    return;
  }

  const thead = `<thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Linked Student</th><th></th></tr></thead>`;
  const body = rows.map(u => `
    <tr>
      <td class="cell-name">${escapeHtml(u.Name)}</td>
      <td class="cell-mono">${escapeHtml(u.Username)}</td>
      <td><span class="pill ${pillClassForRole(u.Role)}">${escapeHtml(u.Role)}</span></td>
      <td class="cell-sub">${escapeHtml(linkedStudentName(u))}</td>
      <td>${u.Username === State.user.username ? '' : rowActionsForUser(u.Username)}</td>
    </tr>`).join('');

  const cards = rows.map(u => `
    <div class="mcard">
      <div class="mcard-top"><span class="cell-name">${escapeHtml(u.Name)}</span><span class="pill ${pillClassForRole(u.Role)}">${escapeHtml(u.Role)}</span></div>
      <div class="mcard-fields"><div><span>Username</span>${escapeHtml(u.Username)}</div><div><span>Linked Student</span>${escapeHtml(linkedStudentName(u))}</div></div>
      ${u.Username === State.user.username ? '' : `<div class="mcard-actions">${rowActionsForUser(u.Username)}</div>`}
    </div>`).join('');

  wrap.innerHTML = `<table>${thead}<tbody>${body}</tbody></table><div class="mobile-cards">${cards}</div>`;
}

function openUserForm() {
  const studentOptions = State.students.map(s => `<option value="${escapeHtml(s.ID)}">${escapeHtml(s.Name)} — ${escapeHtml(s.Class || '')}</option>`).join('');

  openModal(`
    <div class="modal-header"><h3>Add Login</h3><button class="modal-close" data-modal-cancel>${ICONS.close}</button></div>
    <form id="userForm">
      <div class="modal-body">
        <div class="form-grid">
          <div class="field field-full"><label>Full Name</label><input type="text" name="Name" required></div>
          <div class="field"><label>Username</label><input type="text" name="Username" required autocomplete="off"></div>
          <div class="field"><label>Temporary Password</label><input type="text" name="Password" required autocomplete="off"></div>
          <div class="field field-full">
            <label>Role</label>
            <select name="Role" id="userRoleSelect" required>
              <option value="Teacher">Teacher</option>
              <option value="Admin">Admin</option>
              <option value="Student">Student</option>
            </select>
          </div>
          <div class="field field-full hidden" id="studentLinkField">
            <label>Which student is this?</label>
            <select name="StudentID" id="studentLinkSelect">
              <option value="">Select student</option>
              ${studentOptions}
            </select>
          </div>
        </div>
        <p class="text-muted" style="font-size:12.5px;margin-top:2px;">Share this password with them directly — there's no self-service reset yet, so pick something you're comfortable sending.</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-modal-cancel>Cancel</button>
        <button type="submit" class="btn btn-primary" id="userFormSubmit">Add Login</button>
      </div>
    </form>`);

  byId('userRoleSelect').addEventListener('change', (e) => {
    byId('studentLinkField').classList.toggle('hidden', e.target.value !== 'Student');
  });

  byId('userForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (data.Role === 'Student' && !data.StudentID) {
      showToast('Choose which student this login belongs to.', 'error');
      return;
    }
    const btn = byId('userFormSubmit');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    try {
      await Api.addUser(data);
      closeModal();
      showToast('Login created for ' + data.Name + '.', 'success');
      State.users = await Api.getUsers();
      renderUsers();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false; btn.textContent = 'Add Login';
    }
  });
}

// ===== STUDENT SELF-SERVICE VIEWS ===================================================

function renderMyProfile() {
  const s = State.myProfile;
  const wrap = byId('myProfileCard');
  if (!s || s.success === false) {
    wrap.innerHTML = emptyState('Profile not found', (s && s.message) || 'Ask the school office to check your account setup.');
    return;
  }
  wrap.innerHTML = `
    <div class="profile-card">
      <div class="profile-avatar">${escapeHtml(initials(s.Name))}</div>
      <h3>${escapeHtml(s.Name)}</h3>
      <p class="text-muted">${escapeHtml(s.Class || '—')} · Roll No. ${escapeHtml(s.RollNo || '—')}</p>
      <div class="profile-fields">
        <div><span>Gender</span>${escapeHtml(s.Gender || '—')}</div>
        <div><span>Date of Birth</span>${formatDateDisplay(s.DOB)}</div>
        <div><span>Parent / Guardian</span>${escapeHtml(s.ParentName || '—')}</div>
        <div><span>Contact Number</span>${escapeHtml(s.ContactNumber || '—')}</div>
        <div><span>Address</span>${escapeHtml(s.Address || '—')}</div>
        <div><span>Admission Date</span>${formatDateDisplay(s.AdmissionDate)}</div>
      </div>
    </div>`;
}

async function ensureMyAttendanceLoaded() {
  if (!State.loaded.myAttendance) {
    State.myAttendance = await Api.getMyAttendance();
    State.loaded.myAttendance = true;
  }
}

function renderMyAttendance() {
  const rows = (State.myAttendance || []).slice().sort((a, b) => String(b.Date || '').localeCompare(String(a.Date || '')));
  const wrap = byId('myAttendanceTableWrap');

  if (rows.length === 0) {
    byId('myAttendanceSummary').textContent = 'Your attendance history.';
    wrap.innerHTML = emptyState('No attendance recorded yet', 'Your attendance history will appear here once a teacher marks it.');
    return;
  }

  const present = rows.filter(r => r.Status === 'Present' || r.Status === 'Late').length;
  const pct = Math.round((present / rows.length) * 100);
  byId('myAttendanceSummary').textContent = pct + '% present overall — ' + present + ' of ' + rows.length + ' recorded days.';

  const thead = `<thead><tr><th>Date</th><th>Status</th></tr></thead>`;
  const body = rows.map(r => `<tr><td>${formatDateDisplay(r.Date)}</td><td><span class="pill pill-${String(r.Status || '').toLowerCase()}">${escapeHtml(r.Status)}</span></td></tr>`).join('');
  const cards = rows.map(r => `<div class="mcard"><div class="mcard-top">${formatDateDisplay(r.Date)}<span class="pill pill-${String(r.Status || '').toLowerCase()}">${escapeHtml(r.Status)}</span></div></div>`).join('');

  wrap.innerHTML = `<table>${thead}<tbody>${body}</tbody></table><div class="mobile-cards">${cards}</div>`;
}

async function ensureMyGradesLoaded() {
  if (!State.loaded.myGrades) {
    State.myGrades = await Api.getMyGrades();
    State.loaded.myGrades = true;
  }
}

function renderMyGrades() {
  const rows = (State.myGrades || []).slice().sort((a, b) => String(b.Date || '').localeCompare(String(a.Date || '')));
  const wrap = byId('myGradesTableWrap');

  if (rows.length === 0) {
    wrap.innerHTML = emptyState('No grades recorded yet', 'Your exam results will appear here once entered by a teacher.');
    return;
  }

  const thead = `<thead><tr><th>Subject</th><th>Exam</th><th>Marks</th><th>Term</th><th>Date</th></tr></thead>`;
  const body = rows.map(g => `
    <tr>
      <td class="cell-name">${escapeHtml(g.Subject)}</td>
      <td>${escapeHtml(g.ExamType || '—')}</td>
      <td class="cell-mono">${escapeHtml(g.Marks)}/${escapeHtml(g.MaxMarks)}</td>
      <td>${escapeHtml(g.Term || '—')}</td>
      <td class="cell-sub">${formatDateDisplay(g.Date)}</td>
    </tr>`).join('');
  const cards = rows.map(g => `
    <div class="mcard">
      <div class="mcard-top"><span class="cell-name">${escapeHtml(g.Subject)}</span><span class="pill pill-teacher">${escapeHtml(g.Marks)}/${escapeHtml(g.MaxMarks)}</span></div>
      <div class="mcard-fields"><div><span>Exam</span>${escapeHtml(g.ExamType || '—')}</div><div><span>Term</span>${escapeHtml(g.Term || '—')}</div></div>
    </div>`).join('');

  wrap.innerHTML = `<table>${thead}<tbody>${body}</tbody></table><div class="mobile-cards">${cards}</div>`;
}

// ===== INIT ==========================================================================

function init() {
  byId('loginForm').addEventListener('submit', handleLogin);
  byId('logoutBtn').addEventListener('click', handleLogout);
  byId('menuToggle').addEventListener('click', openSidebar);
  byId('sidebarBackdrop').addEventListener('click', closeSidebar);

  document.querySelectorAll('.nav-item[data-view]').forEach(item => {
    item.addEventListener('click', () => switchView(item.dataset.view));
  });

  const addBtn = (id, fn) => { const el = byId(id); if (el) el.addEventListener('click', fn); };
  addBtn('addStudentBtn', () => openStudentForm(null));
  addBtn('addTeacherBtn', () => openTeacherForm(null));
  addBtn('addClassBtn', () => openClassForm(null));
  addBtn('addGradeBtn', () => openGradeForm(null));
  addBtn('addUserBtn', () => openUserForm());

  byId('studentSearch').addEventListener('input', renderStudents);
  byId('studentClassFilter').addEventListener('change', renderStudents);
  byId('teacherSearch').addEventListener('input', renderTeachers);
  byId('gradeClassFilter').addEventListener('change', renderGrades);
  byId('gradeStudentFilter').addEventListener('change', renderGrades);
  byId('attLoadBtn').addEventListener('click', loadAttendanceRegister);
  byId('attSaveBtn').addEventListener('click', saveAttendanceRegister);

  byId('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !byId('modal').classList.contains('hidden')) closeModal(); });

  document.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if (actionBtn) {
      const { action, type, id } = actionBtn.dataset;
      if (action === 'edit') openEditModal(type, id);
      if (action === 'delete') confirmDelete(type, id);
      return;
    }
    if (e.target.closest('[data-modal-cancel]')) { closeModal(); return; }

    const statusBtn = e.target.closest('.status-btn');
    if (statusBtn) {
      const row = statusBtn.closest('.attendance-row');
      attendanceDraft[row.dataset.studentId] = statusBtn.dataset.status;
      row.querySelectorAll('.status-btn').forEach(b => b.classList.toggle('active', b === statusBtn));
    }
  });
}

init();
