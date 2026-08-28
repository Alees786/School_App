/**
 * ============================================================================
 * API LAYER — talks to the Google Apps Script Web App
 * ============================================================================
 * Every call is a plain GET request with an "action" query parameter.
 * This is deliberate: a static site on GitHub Pages calling Apps Script
 * with POST + JSON bodies runs into unreliable CORS preflight behavior.
 * Simple GET requests avoid that entirely, so writes are also sent as GET
 * requests with their payload carried in a "data" parameter (JSON string).
 */

const Api = (() => {

  function buildUrl(action, params) {
    const url = new URL(CONFIG.APPS_SCRIPT_URL);
    url.searchParams.set('action', action);
    Object.keys(params || {}).forEach((key) => {
      const val = params[key];
      if (val === undefined || val === null) return;
      url.searchParams.set(key, typeof val === 'object' ? JSON.stringify(val) : val);
    });
    return url.toString();
  }

  async function call(action, params) {
    if (!CONFIG.APPS_SCRIPT_URL || CONFIG.APPS_SCRIPT_URL.indexOf('PASTE_YOUR') === 0) {
      throw new Error('This app isn\'t connected to a Google Sheet yet. Open js/config.js and paste in your Apps Script Web App URL — see README.md.');
    }

    let response;
    try {
      response = await fetch(buildUrl(action, params), { method: 'GET' });
    } catch (networkErr) {
      throw new Error('Could not reach the server. Check your internet connection and that the URL in js/config.js is correct.');
    }

    if (!response.ok) {
      throw new Error('The server returned an error (HTTP ' + response.status + '). Make sure the Apps Script is deployed with access set to "Anyone".');
    }

    let json;
    try {
      json = await response.json();
    } catch (parseErr) {
      throw new Error('Unexpected response from the server. Double-check the Apps Script deployment and that the sheet tabs match README.md.');
    }

    if (json && json.success === false) {
      throw new Error(json.message || 'Something went wrong.');
    }

    return json;
  }

  // The signed-in user is held only in memory — never written to
  // localStorage/sessionStorage — so a page refresh signs the user out.
  let currentUser = null;
  function setCurrentUser(user) { currentUser = user; }
  function getCurrentUser() { return currentUser; }
  function authParam() { return currentUser ? { username: currentUser.username } : {}; }

  return {
    // -- auth --
    login: (username, password) => call('login', { username, password }),
    setCurrentUser,
    getCurrentUser,

    // -- students (staff only, enforced server-side) --
    getStudents: () => call('getStudents', authParam()),
    addStudent: (data) => call('addStudent', { data, ...authParam() }),
    updateStudent: (data) => call('updateStudent', { data, ...authParam() }),
    deleteStudent: (id) => call('deleteStudent', { id, ...authParam() }),

    // -- teachers (staff only) --
    getTeachers: () => call('getTeachers', authParam()),
    addTeacher: (data) => call('addTeacher', { data, ...authParam() }),
    updateTeacher: (data) => call('updateTeacher', { data, ...authParam() }),
    deleteTeacher: (id) => call('deleteTeacher', { id, ...authParam() }),

    // -- classes (staff only) --
    getClasses: () => call('getClasses', authParam()),
    addClass: (data) => call('addClass', { data, ...authParam() }),
    updateClass: (data) => call('updateClass', { data, ...authParam() }),
    deleteClass: (id) => call('deleteClass', { id, ...authParam() }),

    // -- attendance (staff only) --
    getAttendance: () => call('getAttendance', authParam()),
    saveAttendance: (records) => call('saveAttendance', { data: records, ...authParam() }),

    // -- grades (staff only) --
    getGrades: () => call('getGrades', authParam()),
    saveGrades: (records) => call('saveGrades', { data: records, ...authParam() }),
    deleteGrade: (id) => call('deleteGrade', { id, ...authParam() }),

    // -- dashboard (staff only) --
    getDashboardStats: () => call('getDashboardStats', authParam()),

    // -- staff logins (admin only, enforced server-side too) --
    getUsers: () => call('getUsers', authParam()),
    addUser: (data) => call('addUser', { data, ...authParam() }),
    deleteUser: (username) => call('deleteUser', { id: username, ...authParam() }),

    // -- student self-service (Student only; server derives their own
    //    StudentID from their login, results are scoped to just them) --
    getMyProfile: () => call('getMyProfile', authParam()),
    getMyAttendance: () => call('getMyAttendance', authParam()),
    getMyGrades: () => call('getMyGrades', authParam())
  };
})();
