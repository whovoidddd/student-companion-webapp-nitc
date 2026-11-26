
import { useEffect, useState } from "react";

import {
  getPendingStudents,
  approveStudent,
  rejectStudent,
} from "../api";

export default function AdminApprovals() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [processingId, setProcessingId] = useState(null);

  async function loadPendingStudents() {
    setError("");

    try {
      const data = await getPendingStudents();
      setStudents(data);
    } catch (err) {
      setError(err.message || "Could not load pending students.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPendingStudents();
  }, []);

  async function handleApproval(studentId, action) {
    setProcessingId(studentId);
    setError("");
    setMessage("");

    try {
      if (action === "approve") {
        await approveStudent(studentId);
        setMessage("Student approved successfully!");
      } else {
        await rejectStudent(studentId);
        setMessage("Student rejected successfully.");
      }

      await loadPendingStudents();
    } catch (err) {
      setError(err.message || "Action failed. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1>Student Approvals 🛡️</h1>
          <p className="page-subtitle">
            Review and manage student registration requests.
          </p>
        </div>
      </header>

      <div className="admin-summary">
        <div className="dashboard-card">
          <h3>Pending Registrations</h3>
          <div className="marks-total">{students.length}</div>
          <p>Students waiting for your approval</p>
        </div>
      </div>

      {message && (
        <p className="admin-success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="auth-message" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p>Loading pending registrations...</p>
      ) : students.length === 0 ? (
        <div className="dashboard-card">
          <h3>All caught up! 🎉</h3>
          <p>There are no pending student registrations.</p>
        </div>
      ) : (
        <div className="admin-student-list">
          {students.map((student) => (
            <div className="admin-student-card" key={student.id}>
              <div className="admin-student-info">
                <div className="user-avatar">
                  {student.name?.charAt(0).toUpperCase()}
                </div>

                <div>
                  <h3>{student.name}</h3>
                  <p>{student.email}</p>
                  <span>
                    {student.branch_code} — {student.branch_name}
                  </span>
                </div>
              </div>

              <div className="admin-student-actions">
                <button
                  className="approve-button"
                  disabled={processingId !== null}
                  onClick={() =>
                    handleApproval(student.id, "approve")
                  }
                >
                  {processingId === student.id
                    ? "Processing..."
                    : "Approve"}
                </button>

                <button
                  className="reject-button"
                  disabled={processingId !== null}
                  onClick={() =>
                    handleApproval(student.id, "reject")
                  }
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
