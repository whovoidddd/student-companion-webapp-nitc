
import { useEffect, useState } from "react";

import {
  getPendingElectiveSelections,
  approveElectiveSelection,
  rejectElectiveSelection,
} from "../api";

export default function AdminElectiveApprovals() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [processingId, setProcessingId] = useState(null);

  async function loadPendingElectives() {
    setError("");

    try {
      const data = await getPendingElectiveSelections();
      setStudents(data);
    } catch (err) {
      setError(err.message || "Could not load elective selections.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPendingElectives();
  }, []);

  async function handleElectiveAction(selectionId, action) {
    setProcessingId(selectionId);
    setError("");
    setMessage("");

    try {
      if (action === "approve") {
        await approveElectiveSelection(selectionId);
        setMessage("Elective approved successfully!");
      } else {
        await rejectElectiveSelection(selectionId);
        setMessage("Elective rejected successfully.");
      }

      await loadPendingElectives();
    } catch (err) {
      setError(err.message || "Could not update elective status.");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1>Elective Approvals 📝</h1>
          <p className="page-subtitle">
            Review and approve or reject individual elective choices.
          </p>
        </div>
      </header>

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
        <p>Loading elective selections...</p>
      ) : students.length === 0 ? (
        <div className="dashboard-card">
          <h3>All caught up! 🎉</h3>
          <p>There are no pending elective selections.</p>
        </div>
      ) : (
        <div className="admin-student-list">
          {students.map((student) => {
            const electives = [
              {
                label: "Common Elective",
                elective: student.common_elective,
              },
              {
                label: "Branch Elective",
                elective: student.branch_elective,
              },
            ].filter((item) => item.elective);

            return (
              <div
                className="admin-student-card"
                key={`${student.student_id}-${student.semester}`}
              >
                <div className="admin-student-info">
                  <div className="user-avatar">
                    {student.student_name?.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3>{student.student_name}</h3>
                    <p>{student.student_email}</p>
                    <span>
                      {student.branch_code} — {student.branch_name}
                    </span>
                    <p>Semester {student.semester}</p>
                  </div>
                </div>

                <div className="admin-elective-list">
                  {electives.map(({ label, elective }) => (
                    <div
                      className="admin-elective-row"
                      key={elective.selection_id}
                    >
                      <div>
                        <strong>{label}</strong>
                        <p>{elective.subject_name}</p>
                        <span>{elective.subject_code}</span>
                        <p>Status: PENDING</p>
                      </div>

                      <div className="admin-student-actions">
                        <button
                          className="approve-button"
                          disabled={processingId !== null}
                          onClick={() =>
                            handleElectiveAction(
                              elective.selection_id,
                              "approve"
                            )
                          }
                        >
                          {processingId === elective.selection_id
                            ? "Processing..."
                            : "Approve"}
                        </button>

                        <button
                          className="reject-button"
                          disabled={processingId !== null}
                          onClick={() =>
                            handleElectiveAction(
                              elective.selection_id,
                              "reject"
                            )
                          }
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
