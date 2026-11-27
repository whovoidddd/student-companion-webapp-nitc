
import { useEffect, useState } from "react";

import {
  getMyTeacherAssignments,
  getTeacherStudents,
  getTeacherAssessments,
  getTeacherAssessmentMarks,
  saveTeacherMark,
  publishTeacherAssessment,
} from "../api";

export default function TeacherDashboard({ user }) {
  // Assigned classes
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Selected assignment and students
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");

  // Assessments
  const [assessments, setAssessments] = useState([]);
  const [assessmentsLoading, setAssessmentsLoading] = useState(false);
  const [assessmentsError, setAssessmentsError] = useState("");

  // Selected assessment and marks
  const [selectedAssessment, setSelectedAssessment] = useState(null);
  const [assessmentData, setAssessmentData] = useState(null);
  const [marks, setMarks] = useState({});
  const [marksLoading, setMarksLoading] = useState(false);
  const [marksError, setMarksError] = useState("");

  // Saving and publishing
  const [savingStudentId, setSavingStudentId] = useState(null);
  const [publishing, setPublishing] = useState(false);

  // Load teacher assignments
  useEffect(() => {
    async function loadAssignments() {
      try {
        const data = await getMyTeacherAssignments();
        setAssignments(data);
      } catch (err) {
        setError(err.message || "Could not load assignments.");
      } finally {
        setLoading(false);
      }
    }

    loadAssignments();
  }, []);

  // Load students and assessments for selected assignment
  async function handleViewStudents(assignment) {
    setSelectedAssignment(assignment);

    // Reset students
    setStudents([]);
    setStudentsError("");
    setStudentsLoading(true);

    // Reset assessments
    setAssessments([]);
    setAssessmentsError("");
    setAssessmentsLoading(true);

    // Reset selected assessment and marks
    setSelectedAssessment(null);
    setAssessmentData(null);
    setMarks({});
    setMarksError("");

    // Load students
    try {
      const data = await getTeacherStudents(
        assignment.subject_id,
        assignment.class_id
      );

      setStudents(data.students);
    } catch (err) {
      setStudentsError(err.message || "Could not load students.");
    } finally {
      setStudentsLoading(false);
    }

    // Load assessments
    try {
      const data = await getTeacherAssessments(
        assignment.subject_id,
        assignment.class_id
      );

      setAssessments(data);
    } catch (err) {
      setAssessmentsError(
        err.message || "Could not load assessments."
      );
    } finally {
      setAssessmentsLoading(false);
    }
  }

  // Open an assessment and load its marks
  async function handleOpenAssessment(assessment) {
    setSelectedAssessment(assessment);
    setAssessmentData(null);
    setMarks({});
    setMarksError("");
    setMarksLoading(true);

    try {
      const data = await getTeacherAssessmentMarks(
        assessment.assessment_id
      );

      setAssessmentData(data);

      // Store existing marks in a format usable by input boxes
      const marksMap = {};

      data.students.forEach((student) => {
        marksMap[student.student_id] =
          student.obtained_marks === null ||
          student.obtained_marks === undefined
            ? ""
            : String(student.obtained_marks);
      });

      setMarks(marksMap);
    } catch (err) {
      setMarksError(
        err.message || "Could not load assessment marks."
      );
    } finally {
      setMarksLoading(false);
    }
  }

  // Save marks for one student
  async function handleSaveMark(studentId) {
    const value = marks[studentId];

    if (value === "" || value === undefined) {
      setMarksError("Please enter marks before saving.");
      return;
    }

    const numericMarks = Number(value);

    if (
      isNaN(numericMarks) ||
      numericMarks < 0 ||
      numericMarks > selectedAssessment.max_marks
    ) {
      setMarksError(
        `Marks must be between 0 and ${selectedAssessment.max_marks}.`
      );
      return;
    }

    setMarksError("");
    setSavingStudentId(studentId);

    try {
      await saveTeacherMark(
        studentId,
        selectedAssessment.assessment_id,
        numericMarks
      );

      // Update displayed data after successful save
      setAssessmentData((prev) => ({
        ...prev,
        students: prev.students.map((student) =>
          student.student_id === studentId
            ? { ...student, obtained_marks: numericMarks }
            : student
        ),
      }));
    } catch (err) {
      setMarksError(err.message || "Could not save marks.");
    } finally {
      setSavingStudentId(null);
    }
  }

  // Publish assessment marks
  async function handlePublishMarks() {
    if (!assessmentData || !selectedAssessment) return;

    // Check if every student has saved marks
    const missingMarks = assessmentData.students.filter(
      (student) => student.obtained_marks === null
    );

    if (missingMarks.length > 0) {
      setMarksError(
        `Cannot publish. ${missingMarks.length} student(s) still have missing marks.`
      );
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to publish these marks? Students will be able to see them. You can still correct marks later."
    );

    if (!confirmed) return;

    setMarksError("");
    setPublishing(true);

    try {
      await publishTeacherAssessment(
        selectedAssessment.assessment_id
      );

      // Mark assessment as published in UI
      setSelectedAssessment((prev) => ({
        ...prev,
        is_published: true,
      }));

      setAssessmentData((prev) => ({
        ...prev,
        is_published: true,
      }));

      // Update status in assessments list
      setAssessments((prev) =>
        prev.map((assessment) =>
          assessment.assessment_id ===
          selectedAssessment.assessment_id
            ? { ...assessment, is_published: true }
            : assessment
        )
      );
    } catch (err) {
      setMarksError(err.message || "Could not publish marks.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="dashboard-page">

      {/* Teacher Header */}
      <header className="page-header">
        <div>
          <p className="eyebrow">TEACHER WORKSPACE</p>

          <h1>Welcome, {user.name} 👋</h1>

          <p className="page-subtitle">
            Manage your assigned subjects, classes, and students.
          </p>
        </div>
      </header>

      {/* Assigned Classes */}
      <section>
        <h2>My Assigned Classes 📚</h2>

        {loading && (
          <p>Loading your assignments...</p>
        )}

        {error && (
          <p role="alert">{error}</p>
        )}

        {!loading && !error && assignments.length === 0 && (
          <div className="dashboard-card">
            <h3>No assignments yet</h3>
            <p>
              Your assigned subjects and classes will appear here.
            </p>
          </div>
        )}

        {!loading && !error && assignments.length > 0 && (
          <div className="dashboard-grid">
            {assignments.map((assignment) => (
              <div
                className="dashboard-card"
                key={assignment.assignment_id}
              >
                <div className="card-icon">📚</div>

                <h3>{assignment.subject_name}</h3>

                <p>
                  Subject Code:{" "}
                  <strong>{assignment.subject_code}</strong>
                </p>

                <p>
                  Class:{" "}
                  <strong>{assignment.class_name}</strong>
                </p>

                <button
                  onClick={() => handleViewStudents(assignment)}
                >
                  View Students
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Students List */}
      {selectedAssignment && (
        <section style={{ marginTop: "30px" }}>
          <h2>
            Students - {selectedAssignment.subject_name}
          </h2>

          <p className="page-subtitle">
            Class: {selectedAssignment.class_name}
          </p>

          {studentsLoading && (
            <p>Loading students...</p>
          )}

          {studentsError && (
            <p role="alert">{studentsError}</p>
          )}

          {!studentsLoading &&
            !studentsError &&
            students.length === 0 && (
              <div className="dashboard-card">
                <p>No students enrolled in this class yet.</p>
              </div>
            )}

          {!studentsLoading &&
            !studentsError &&
            students.length > 0 && (
              <div className="dashboard-card">
                <h3>Total Students: {students.length}</h3>

                {students.map((student) => (
                  <div
                    key={student.id}
                    className="assessment-row"
                  >
                    <div>
                      <strong>{student.name}</strong>
                      <p>{student.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </section>
      )}

      {/* Assessments List */}
      {selectedAssignment && (
        <section style={{ marginTop: "30px" }}>
          <h2>Assessments 📝</h2>

          {assessmentsLoading && (
            <p>Loading assessments...</p>
          )}

          {assessmentsError && (
            <p role="alert">{assessmentsError}</p>
          )}

          {!assessmentsLoading &&
            !assessmentsError &&
            assessments.length === 0 && (
              <div className="dashboard-card">
                <p>
                  No assessments have been created for this class yet.
                </p>
              </div>
            )}

          {!assessmentsLoading &&
            !assessmentsError &&
            assessments.length > 0 && (
              <div className="dashboard-grid">
                {assessments.map((assessment) => (
                  <div
                    className="dashboard-card"
                    key={assessment.assessment_id}
                  >
                    <div className="card-icon">📝</div>

                    <h3>{assessment.name}</h3>

                    <p>
                      Maximum Marks:{" "}
                      <strong>{assessment.max_marks}</strong>
                    </p>

                    <p>
                      Status:{" "}
                      <strong>
                        {assessment.is_published
                          ? "Published 🔒"
                          : "Not Published"}
                      </strong>
                    </p>

                    <button
                      onClick={() =>
                        handleOpenAssessment(assessment)
                      }
                    >
                      Enter / View Marks
                    </button>
                  </div>
                ))}
              </div>
            )}
        </section>
      )}

      {/* Marks Entry Section */}
      {selectedAssessment && (
        <section style={{ marginTop: "30px" }}>
          <h2>Marks Entry ✍️</h2>

          <div className="dashboard-card">
            <h3>{selectedAssessment.name}</h3>

            <p>
              Maximum Marks: {selectedAssessment.max_marks}
            </p>

            <p>
              Status:{" "}
              <strong>
                {selectedAssessment.is_published
                  ? "Published 🔒"
                  : "Not Published"}
              </strong>
            </p>

            {marksLoading && (
              <p>Loading marks...</p>
            )}

            {marksError && (
              <p role="alert" style={{ color: "red" }}>
                {marksError}
              </p>
            )}

            {!marksLoading && assessmentData && (
              <>
                <p>
                  Total Students: {assessmentData.total_students}
                </p>

                {assessmentData.students.map((student) => (
                  <div
                    key={student.student_id}
                    className="assessment-row"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      padding: "15px 0",
                    }}
                  >
                    <div>
                      <strong>{student.name}</strong>
                      <p>{student.email}</p>

                      <p>
                        Saved Marks:{" "}
                        {student.obtained_marks === null
                          ? "Not entered"
                          : `${student.obtained_marks} / ${selectedAssessment.max_marks}`}
                      </p>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      {/* Marks Input - editable even after publication */}
                      <input
                        type="number"
                        min="0"
                        max={selectedAssessment.max_marks}
                        step="0.5"
                        value={marks[student.student_id] ?? ""}
                        onChange={(e) =>
                          setMarks((prev) => ({
                            ...prev,
                            [student.student_id]: e.target.value,
                          }))
                        }
                        placeholder="Enter marks"
                        style={{
                          width: "110px",
                          padding: "10px",
                        }}
                      />

                      {/* Save Button - always visible */}
                      <button
                        onClick={() =>
                          handleSaveMark(student.student_id)
                        }
                        disabled={
                          savingStudentId === student.student_id
                        }
                      >
                        {savingStudentId === student.student_id
                          ? "Saving..."
                          : "Save"}
                      </button>
                    </div>
                  </div>
                ))}

                {/* Publish Marks - only before publication */}
                {!selectedAssessment.is_published && (
                  <div style={{ marginTop: "20px" }}>
                    <button
                      onClick={handlePublishMarks}
                      disabled={publishing}
                    >
                      {publishing
                        ? "Publishing..."
                        : "Publish Marks"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
