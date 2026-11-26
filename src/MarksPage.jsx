
import { useEffect, useState } from "react";
import { getMyMarks } from "./api";

export default function MarksPage() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedSubject, setExpandedSubject] = useState(null);

  useEffect(() => {
    async function loadMarks() {
      try {
        const data = await getMyMarks();
        setSubjects(data);
      } catch (err) {
        setError(err.message || "Could not load marks.");
      } finally {
        setLoading(false);
      }
    }

    loadMarks();
  }, []);

  return (
    <div className="marks-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">ACADEMICS</p>
          <h1>My Marks 📊</h1>
          <p className="page-subtitle">
            Your published assessment scores, organized by subject.
          </p>
        </div>
      </header>

      {loading && <p>Loading your marks...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && subjects.length === 0 && (
        <div className="dashboard-card">
          <h3>No published marks yet</h3>
          <p>
            Your subjects and marks will appear here once assessments
            have been published for your enrolled classes.
          </p>
        </div>
      )}

      {!loading && !error && subjects.length > 0 && (
        <div className="marks-summary-grid">
          {subjects.map((subject) => {
            const obtained = Number(subject.obtained_total);
            const maximum = Number(subject.completed_max_total);

            const percentage = maximum
              ? Math.round((obtained / maximum) * 100)
              : 0;

            return (
              <div
                className="marks-summary-card"
                key={subject.subject_id}
              >
                <span className="subject-code">
                  {subject.subject_code}
                </span>

                <h3>{subject.subject_name}</h3>

                <div className="marks-total">
                  {obtained}
                  <span> / {maximum}</span>
                </div>

                <div className="marks-progress">
                  <div
                    className="marks-progress-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="marks-card-footer">
                  <span>
                    {maximum
                      ? `${percentage}% of completed assessments`
                      : "No marks recorded yet"}
                  </span>

                  <button
                    onClick={() =>
                      setExpandedSubject(
                        expandedSubject === subject.subject_id
                          ? null
                          : subject.subject_id
                      )
                    }
                  >
                    {expandedSubject === subject.subject_id
                      ? "Hide"
                      : "Details"}
                  </button>
                </div>

                {expandedSubject === subject.subject_id && (
                  <div className="assessment-list">
                    {subject.assessments.map((assessment) => (
                      <div
                        className="assessment-row"
                        key={assessment.assessment_id}
                      >
                        <span>{assessment.name}</span>

                        <strong>
                          {assessment.pending
                            ? "Pending"
                            : `${assessment.obtained_marks} / ${assessment.max_marks}`}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
