/**
 * ============================================================================
 * THE REGISTRY — School Management System — Backend
 * ============================================================================
 * Paste this entire file into the Apps Script editor attached to your
 * Google Sheet (Extensions > Apps Script), replacing any starter code.
 *
 * ONE-TIME SETUP
 *   1. Select "setupSheets" from the function dropdown at the top and
 *      click Run. Approve the permissions it asks for.
 *   2. This creates all six sheet tabs with the right headers, and a
 *      default login (username: admin / password: admin123).
 *   3. Deploy > New deployment > type "Web app". Execute as "Me",
 *      access "Anyone". Copy the URL it gives you into js/config.js.
 *
 * Full walkthrough is in README.md.
 * ============================================================================
 */

const SHEET_NAMES = {
  USERS: 'Users',
  STUDENTS: 'Students',
  TEACHERS: 'Teachers',
  CLASSES: 'Classes',
  ATTENDANCE: 'Attendance',
  GRADES: 'Grades'
};

// ===== ENTRY POINTS ==========================================================

function doGet(e) {
  const action = e.parameter.action;
  let result;

  try {
    switch (action) {
      case 'login':
        result = login(e.parameter.username, e.parameter.password);
        break;

      // -- students (list views are staff-only — a Student account must
      //    never be able to pull the whole roster's contact details) --
      case 'getStudents':
        result = withStaffAuth(e, function () { return getAll(SHEET_NAMES.STUDENTS); });
        break;
      case 'addStudent':
        result = withAdminAuth(e, function () { return addRecord(SHEET_NAMES.STUDENTS, JSON.parse(e.parameter.data)); });
        break;
      case 'updateStudent':
        result = withAdminAuth(e, function () { return updateRecord(SHEET_NAMES.STUDENTS, JSON.parse(e.parameter.data)); });
        break;
      case 'deleteStudent':
        result = withAdminAuth(e, function () { return deleteRecord(SHEET_NAMES.STUDENTS, e.parameter.id); });
        break;

      // -- teachers --
      case 'getTeachers':
        result = withStaffAuth(e, function () { return getAll(SHEET_NAMES.TEACHERS); });
        break;
      case 'addTeacher':
        result = withAdminAuth(e, function () { return addRecord(SHEET_NAMES.TEACHERS, JSON.parse(e.parameter.data)); });
        break;
      case 'updateTeacher':
        result = withAdminAuth(e, function () { return updateRecord(SHEET_NAMES.TEACHERS, JSON.parse(e.parameter.data)); });
        break;
      case 'deleteTeacher':
        result = withAdminAuth(e, function () { return deleteRecord(SHEET_NAMES.TEACHERS, e.parameter.id); });
        break;

      // -- classes --
      case 'getClasses':
        result = withStaffAuth(e, function () { return getAll(SHEET_NAMES.CLASSES); });
        break;
      case 'addClass':
        result = withAdminAuth(e, function () { return addRecord(SHEET_NAMES.CLASSES, JSON.parse(e.parameter.data)); });
        break;
      case 'updateClass':
        result = withAdminAuth(e, function () { return updateRecord(SHEET_NAMES.CLASSES, JSON.parse(e.parameter.data)); });
        break;
      case 'deleteClass':
        result = withAdminAuth(e, function () { return deleteRecord(SHEET_NAMES.CLASSES, e.parameter.id); });
        break;

      // -- attendance (Admin + Teacher can see/mark everyone's) --
      case 'getAttendance':
        result = withStaffAuth(e, function () { return getAll(SHEET_NAMES.ATTENDANCE); });
        break;
      case 'saveAttendance':
        result = withStaffAuth(e, function () { return saveAttendanceBulk(JSON.parse(e.parameter.data)); });
        break;

      // -- grades (Admin + Teacher can see/enter everyone's) --
      case 'getGrades':
        result = withStaffAuth(e, function () { return getAll(SHEET_NAMES.GRADES); });
        break;
      case 'saveGrades':
        result = withStaffAuth(e, function () { return saveGradesBulk(JSON.parse(e.parameter.data)); });
        break;
      case 'deleteGrade':
        result = withStaffAuth(e, function () { return deleteRecord(SHEET_NAMES.GRADES, e.parameter.id); });
        break;

      // -- dashboard (staff only — Students get their own summary instead) --
      case 'getDashboardStats':
        result = withStaffAuth(e, function () { return getDashboardStats(); });
        break;

      // -- staff logins (Admin only) --
      case 'getUsers':
        result = withAdminAuth(e, function () {
          return getAll(SHEET_NAMES.USERS).map(function (u) {
            return { Username: u.Username, Name: u.Name, Role: u.Role, StudentID: u.StudentID || '' };
          });
        });
        break;
      case 'addUser':
        result = withAdminAuth(e, function () { return addUserAccount(JSON.parse(e.parameter.data)); });
        break;
      case 'deleteUser':
        result = withAdminAuth(e, function () { return deleteUserAccount(e.parameter.id, e.parameter.username); });
        break;

      // -- student self-service (Student only, scoped to their own record) --
      case 'getMyProfile':
        result = withStudentAuth(e, function (studentId) {
          const record = getAll(SHEET_NAMES.STUDENTS).find(function (s) { return String(s.ID) === String(studentId); });
          return record || { success: false, message: 'Your student record could not be found. Ask the school office to check your login setup.' };
        });
        break;
      case 'getMyAttendance':
        result = withStudentAuth(e, function (studentId) {
          return getAll(SHEET_NAMES.ATTENDANCE).filter(function (a) { return String(a.StudentID) === String(studentId); });
        });
        break;
      case 'getMyGrades':
        result = withStudentAuth(e, function (studentId) {
          return getAll(SHEET_NAMES.GRADES).filter(function (g) { return String(g.StudentID) === String(studentId); });
        });
        break;

      default:
        result = { success: false, message: 'Unknown action: ' + action };
    }
  } catch (err) {
    result = { success: false, message: err.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// Treat POST the same as GET (the frontend only ever sends GET, this is
// just a safety net in case something else calls the deployment with POST).
function doPost(e) {
  return doGet(e);
}

// ===== SHEET HELPERS (generic CRUD used across all entities) ================

function getSheet(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error('Sheet "' + name + '" not found. Run setupSheets first.');
  return sheet;
}

function getAll(sheetName) {
  const sheet = getSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];
  return data.slice(1)
    .filter(function (row) { return row.some(function (cell) { return cell !== '' && cell !== null; }); })
    .map(function (row) {
      const obj = {};
      headers.forEach(function (h, i) {
        let val = row[i];
        if (val instanceof Date) {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
        }
        obj[h] = val;
      });
      return obj;
    });
}

function addRecord(sheetName, data) {
  const sheet = getSheet(sheetName);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const idCol = headers[0]; // convention: first column is always the unique key
  data[idCol] = data[idCol] || generateId();
  const row = headers.map(function (h) { return data[h] !== undefined ? data[h] : ''; });
  sheet.appendRow(row);
  return { success: true, message: 'Added successfully.', id: data[idCol] };
}

function updateRecord(sheetName, data) {
  const sheet = getSheet(sheetName);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idValue = data[headers[0]];

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(idValue)) {
      const rowNum = i + 1;
      headers.forEach(function (h, colIndex) {
        if (data[h] !== undefined) sheet.getRange(rowNum, colIndex + 1).setValue(data[h]);
      });
      return { success: true, message: 'Updated successfully.' };
    }
  }
  return { success: false, message: 'Record not found.' };
}

function deleteRecord(sheetName, id) {
  const sheet = getSheet(sheetName);
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { success: true, message: 'Deleted successfully.' };
    }
  }
  return { success: false, message: 'Record not found.' };
}

function generateId() {
  return Utilities.getUuid().split('-')[0];
}

// ===== AUTH ===================================================================

function login(username, password) {
  username = (username || '').trim();
  const user = getUserRecord(username);
  if (!user || String(user.Password) !== String(password)) {
    return { success: false, message: 'Invalid username or password.' };
  }
  return { success: true, username: user.Username, name: user.Name, role: user.Role, studentId: user.StudentID || null };
}

function getUserRecord(username) {
  const users = getAll(SHEET_NAMES.USERS);
  return users.find(function (u) { return u.Username === username; }) || null;
}

function getUserRole(username) {
  const user = getUserRecord(username);
  return user ? user.Role : null;
}

// Server-side permission gates — the frontend also hides buttons it
// shouldn't show, but these are what actually stop an account from calling
// an action it shouldn't, since the UI alone can't be trusted.
function withAdminAuth(e, fn) {
  const username = (e.parameter.username || '').trim();
  if (getUserRole(username) !== 'Admin') {
    return { success: false, message: 'Not authorized — admin access required.' };
  }
  return fn();
}

// Admin or Teacher — used for anything that touches the full roster
// (all students' contact details, all attendance, all grades).
function withStaffAuth(e, fn) {
  const username = (e.parameter.username || '').trim();
  const role = getUserRole(username);
  if (role !== 'Admin' && role !== 'Teacher') {
    return { success: false, message: 'Not authorized — staff access required.' };
  }
  return fn();
}

// Student — resolves the caller's own StudentID server-side from the Users
// sheet (never trusts a studentId supplied by the client), then hands it
// to fn() so results are scoped to that one student only.
function withStudentAuth(e, fn) {
  const username = (e.parameter.username || '').trim();
  const user = getUserRecord(username);
  if (!user || user.Role !== 'Student' || !user.StudentID) {
    return { success: false, message: 'Not authorized — student access required.' };
  }
  return fn(user.StudentID);
}

function addUserAccount(data) {
  const users = getAll(SHEET_NAMES.USERS);
  if (users.some(function (u) { return u.Username === data.Username; })) {
    return { success: false, message: 'That username is already taken.' };
  }
  if (data.Role === 'Student') {
    if (!data.StudentID) {
      return { success: false, message: 'Select which student this login belongs to.' };
    }
  } else {
    data.StudentID = '';
  }
  return addRecord(SHEET_NAMES.USERS, data);
}

function deleteUserAccount(usernameToDelete, requestingUsername) {
  if (usernameToDelete === requestingUsername) {
    return { success: false, message: "You can't delete your own account while signed in." };
  }
  const users = getAll(SHEET_NAMES.USERS);
  const target = users.find(function (u) { return u.Username === usernameToDelete; });
  if (target && target.Role === 'Admin') {
    const adminCount = users.filter(function (u) { return u.Role === 'Admin'; }).length;
    if (adminCount <= 1) {
      return { success: false, message: "You can't delete the last remaining Admin account." };
    }
  }
  return deleteRecord(SHEET_NAMES.USERS, usernameToDelete);
}

// ===== ATTENDANCE (bulk save, one call per register submission) =============

function saveAttendanceBulk(records) {
  const sheet = getSheet(SHEET_NAMES.ATTENDANCE);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const studentIdCol = headers.indexOf('StudentID');
  const dateCol = headers.indexOf('Date');
  const statusCol = headers.indexOf('Status');
  const data = sheet.getDataRange().getValues();

  records.forEach(function (rec) {
    let found = false;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][studentIdCol]) === String(rec.StudentID) && String(data[i][dateCol]) === String(rec.Date)) {
        sheet.getRange(i + 1, statusCol + 1).setValue(rec.Status);
        found = true;
        break;
      }
    }
    if (!found) {
      rec.ID = generateId();
      const row = headers.map(function (h) { return rec[h] !== undefined ? rec[h] : ''; });
      sheet.appendRow(row);
      data.push(row);
    }
  });

  return { success: true, message: 'Attendance saved.' };
}

// ===== GRADES (bulk save: updates in place if ID matches, else appends) =====

function saveGradesBulk(records) {
  const sheet = getSheet(SHEET_NAMES.GRADES);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const idCol = headers.indexOf('ID');
  const data = sheet.getDataRange().getValues();

  records.forEach(function (rec) {
    if (rec.Marks !== undefined && rec.Marks !== '') rec.Marks = Number(rec.Marks);
    if (rec.MaxMarks !== undefined && rec.MaxMarks !== '') rec.MaxMarks = Number(rec.MaxMarks);

    let found = false;
    if (rec.ID) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][idCol]) === String(rec.ID)) {
          headers.forEach(function (h, colIndex) {
            if (rec[h] !== undefined) sheet.getRange(i + 1, colIndex + 1).setValue(rec[h]);
          });
          found = true;
          break;
        }
      }
    }
    if (!found) {
      rec.ID = generateId();
      const row = headers.map(function (h) { return rec[h] !== undefined ? rec[h] : ''; });
      sheet.appendRow(row);
      data.push(row);
    }
  });

  return { success: true, message: 'Grades saved.' };
}

// ===== DASHBOARD ==============================================================

function getDashboardStats() {
  const students = getAll(SHEET_NAMES.STUDENTS);
  const teachers = getAll(SHEET_NAMES.TEACHERS);
  const classes = getAll(SHEET_NAMES.CLASSES);
  const attendance = getAll(SHEET_NAMES.ATTENDANCE);

  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const todayAttendance = attendance.filter(function (a) { return a.Date === today; });
  // "Late" counts toward the attendance rate — the student did show up.
  const presentToday = todayAttendance.filter(function (a) { return a.Status === 'Present' || a.Status === 'Late'; }).length;
  const totalMarkedToday = todayAttendance.length;

  return {
    success: true,
    totalStudents: students.length,
    totalTeachers: teachers.length,
    totalClasses: classes.length,
    todayMarked: totalMarkedToday,
    todayAttendancePercent: totalMarkedToday > 0 ? Math.round((presentToday / totalMarkedToday) * 100) : null
  };
}

// ===== ONE-TIME SETUP =========================================================

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const schemas = {
    Users: ['Username', 'Password', 'Name', 'Role', 'StudentID'],
    Students: ['ID', 'Name', 'Class', 'RollNo', 'Gender', 'DOB', 'ParentName', 'ContactNumber', 'Address', 'AdmissionDate'],
    Teachers: ['ID', 'Name', 'Subject', 'ContactNumber', 'Email', 'Qualification', 'JoiningDate'],
    Classes: ['ID', 'Name', 'ClassTeacher'],
    Attendance: ['ID', 'Date', 'StudentID', 'StudentName', 'Class', 'Status'],
    Grades: ['ID', 'StudentID', 'StudentName', 'Class', 'Subject', 'ExamType', 'Marks', 'MaxMarks', 'Term', 'Date']
  };

  Object.keys(schemas).forEach(function (name) {
    let sheet = ss.getSheetByName(name);
    if (!sheet) sheet = ss.insertSheet(name);
    const width = schemas[name].length;
    sheet.getRange(1, 1, 1, width).setValues([schemas[name]]);
    sheet.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#23392F').setFontColor('#F5F1E6');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, width);
  });

  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }

  const usersSheet = ss.getSheetByName('Users');
  if (usersSheet.getLastRow() < 2) {
    usersSheet.appendRow(['admin', 'admin123', 'Administrator', 'Admin']);
  }

  const message = 'Setup complete! All sheets are ready.\n\n' +
    'Default login —  Username: admin   Password: admin123\n\n' +
    'Sign in and change this right away from the Staff Logins screen.';
  try {
    SpreadsheetApp.getUi().alert(message);
  } catch (uiErr) {
    Logger.log(message);
  }
}
