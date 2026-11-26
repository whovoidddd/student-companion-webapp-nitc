
const API_BASE = "http://127.0.0.1:8000";

export async function registerStudent(studentData) {
  return request("/api/register", {
    method: "POST",
    body: JSON.stringify(studentData),
  });
}

export async function loginStudent(email, password) {
  const data = await request("/api/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  localStorage.setItem("access_token", data.access_token);
  return data;
}

export async function getMyProfile() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  return request("/api/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function logoutStudent() {
  localStorage.removeItem("access_token");
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : "Something went wrong. Please try again.";

    throw new Error(message);
  }

  return data;
}

export async function getMyMarks() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  return request("/api/my-marks", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// ===============================
// STUDENT ANNOUNCEMENT APIs
// ===============================

export async function getMyAnnouncements() {
  return request("/api/announcements", {
    headers: getAuthHeaders(),
  });
}

export async function getDepartments() {
  return request("/api/departments");
}

export async function getBranches(departmentId) {
  return request(`/api/departments/${departmentId}/branches`);
}


export async function getPendingStudents() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  return request("/api/admin/pending-students", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function approveStudent(studentId) {
  const token = localStorage.getItem("access_token");

  return request(`/api/admin/students/${studentId}/approve`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function rejectStudent(studentId) {
  const token = localStorage.getItem("access_token");

  return request(`/api/admin/students/${studentId}/reject`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}


// ===============================
// STUDENT ELECTIVE APIs
// ===============================

export async function getMyElectives(semester = 1) {
  const token = localStorage.getItem("access_token");

  return request(`/api/my-electives?semester=${semester}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function submitMyElectives(
  commonSubjectId,
  branchSubjectId,
  semester = 1
) {
  const token = localStorage.getItem("access_token");

  return request(`/api/my-electives?semester=${semester}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      common_subject_id: commonSubjectId,
      branch_subject_id: branchSubjectId,
    }),
  });
}

// ===============================
// ADMIN ELECTIVE APPROVAL APIs
// ===============================

export async function getPendingElectiveSelections() {
  const token = localStorage.getItem("access_token");

  return request("/api/admin/elective-selections", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function approveElectiveSelection(selectionId) {
  const token = localStorage.getItem("access_token");

  return request(
    `/api/admin/elective-selections/${selectionId}/approve`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
}

export async function rejectElectiveSelection(selectionId) {
  const token = localStorage.getItem("access_token");

  return request(
    `/api/admin/elective-selections/${selectionId}/reject`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
}

// ===============================
// TEACHER APIs
// ===============================

function getAuthHeaders() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function getMyTeacherAssignments() {
  return request("/api/teacher/my-assignments", {
    headers: getAuthHeaders(),
  });
}

export async function getTeacherStudents(subjectId, classId) {
  return request(
    `/api/teacher/students?subject_id=${subjectId}&class_id=${classId}`,
    {
      headers: getAuthHeaders(),
    }
  );
}

export async function getTeacherAssessments(subjectId, classId) {
  return request(
    `/api/teacher/assessments?subject_id=${subjectId}&class_id=${classId}`,
    {
      headers: getAuthHeaders(),
    }
  );
}

export async function getTeacherAssessmentMarks(assessmentId) {
  return request(
    `/api/teacher/assessment-marks?assessment_id=${assessmentId}`,
    {
      headers: getAuthHeaders(),
    }
  );
}

export async function saveTeacherMark(studentId, assessmentId, obtainedMarks) {
  return request("/api/teacher/marks", {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      student_id: studentId,
      assessment_id: assessmentId,
      obtained_marks: obtainedMarks,
    }),
  });
}

export async function publishTeacherAssessment(assessmentId) {
  return request(`/api/teacher/assessments/${assessmentId}/publish`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
}
// ===============================
// TEACHER ANNOUNCEMENT API
// ===============================

export async function createTeacherAnnouncement(announcementData) {
  return request("/api/teacher/announcements", {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(announcementData),
  });
}

// ==========================================
// GENERAL CLASS ANNOUNCEMENTS
// ==========================================

export async function createGeneralAnnouncement(announcementData) {
  return request("/api/teacher/general-announcements", {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(announcementData),
  });
}

export async function getMyGeneralAnnouncements() {
  return request("/api/student/general-announcements", {
    method: "GET",
    headers: getAuthHeaders(),
  });
}