
import { useEffect, useState } from "react";
import { getMyElectives, submitMyElectives } from "./api";

export default function MyElectivesPage() {
  const [electiveData, setElectiveData] = useState(null);
  const [commonChoice, setCommonChoice] = useState("");
  const [branchChoice, setBranchChoice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadElectives() {
    setError("");

    try {
      const data = await getMyElectives(1);

      setElectiveData(data);

      setCommonChoice(
        data.selections.common?.subject_id?.toString() || ""
      );

      setBranchChoice(
        data.selections.branch?.subject_id?.toString() || ""
      );
    } catch (err) {
      setError(err.message || "Could not load electives.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadElectives();
  }, []);

  const commonSelection = electiveData?.selections.common;
  const branchSelection = electiveData?.selections.branch;

  const commonLocked =
    commonSelection &&
    commonSelection.approval_status !== "REJECTED";

  const branchLocked =
    branchSelection &&
    branchSelection.approval_status !== "REJECTED";

  const canSubmit =
    !commonSelection ||
    commonSelection.approval_status === "REJECTED" ||
    !branchSelection ||
    branchSelection.approval_status === "REJECTED";

  async function handleSubmit() {
    setError("");
    setMessage("");

    if (!commonChoice || !branchChoice) {
      setError("Please select one elective from each group.");
      return;
    }

    if (
      commonSelection?.approval_status === "REJECTED" &&
      Number(commonChoice) === commonSelection.subject_id
    ) {
      setError("Please choose a different common elective.");
      return;
    }

    if (
      branchSelection?.approval_status === "REJECTED" &&
      Number(branchChoice) === branchSelection.subject_id
    ) {
      setError("Please choose a different branch elective.");
      return;
    }

    setSaving(true);

    try {
      await submitMyElectives(
        Number(commonChoice),
        Number(branchChoice),
        1
      );

      setMessage("Elective selections submitted successfully!");

      await loadElectives();
    } catch (err) {
      setError(err.message || "Could not submit electives.");
    } finally {
      setSaving(false);
    }
  }

  function statusText(selection) {
    return selection?.approval_status || "NOT SELECTED";
  }

  if (loading) {
    return <p>Loading your electives...</p>;
  }

  if (!electiveData) {
    return <p role="alert">{error || "Electives unavailable."}</p>;
  }

  return (
    <div className="electives-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">ACADEMICS</p>
          <h1>My Electives 📚</h1>
          <p className="page-subtitle">
            View your selected electives and their approval status.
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

      <div className="elective-selection-grid">
        <div className="dashboard-card">
          <h3>Common Elective</h3>
          <p>Your selected common elective.</p>

          <select
            value={commonChoice}
            disabled={Boolean(commonLocked)}
            onChange={(e) => setCommonChoice(e.target.value)}
          >
            <option value="">Select a subject</option>

            {electiveData.common_electives.map((subject) => (
              <option
                key={subject.subject_id}
                value={subject.subject_id}
              >
                {subject.subject_name} ({subject.subject_code})
              </option>
            ))}
          </select>

          <p>
            Status: <strong>{statusText(commonSelection)}</strong>
          </p>
        </div>

        <div className="dashboard-card">
          <h3>Branch Elective</h3>
          <p>Your selected branch elective.</p>

          <select
            value={branchChoice}
            disabled={Boolean(branchLocked)}
            onChange={(e) => setBranchChoice(e.target.value)}
          >
            <option value="">Select a subject</option>

            {electiveData.branch_electives.map((subject) => (
              <option
                key={subject.subject_id}
                value={subject.subject_id}
              >
                {subject.subject_name} ({subject.subject_code})
              </option>
            ))}
          </select>

          <p>
            Status: <strong>{statusText(branchSelection)}</strong>
          </p>
        </div>
      </div>

      {canSubmit && (
        <button
          className="approve-button"
          onClick={handleSubmit}
          disabled={saving}
        >
          {saving ? "Submitting..." : "Submit Replacement"}
        </button>
      )}

      <p className="page-subtitle">
        Approved and pending electives cannot be changed.
        Rejected electives can be replaced.
      </p>
    </div>
  );
}
