
import { useEffect, useState } from "react";
import AttendanceTimer from "./AttendanceTimer";
import {
  getMyAnnouncements,
  getMyGeneralAnnouncements,
} from "./api";

export default function Dashboard({ user }) {
  
  const [announcements, setAnnouncements] = useState([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const [announcementError, setAnnouncementError] = useState("");

  const [generalAnnouncements, setGeneralAnnouncements] = useState([]);
  const [loadingGeneral, setLoadingGeneral] = useState(true);
  const [generalAnnouncementError, setGeneralAnnouncementError] = useState("");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingAnnouncements = announcements.filter((item) => {
    const assessmentDate = new Date(`${item.assessment_date}T00:00:00`);
    return assessmentDate >= today;
  });

  const pastAnnouncements = announcements.filter((item) => {
    const assessmentDate = new Date(`${item.assessment_date}T00:00:00`);
    return assessmentDate < today;
  });

  useEffect(() => {
    async function loadAnnouncements() {
      try {
        setLoadingAnnouncements(true);
        setAnnouncementError("");

        const data = await getMyAnnouncements();
        setAnnouncements(data);
      } catch (error) {
        setAnnouncementError(error.message);
      } finally {
        setLoadingAnnouncements(false);
      }
    }

    loadAnnouncements();
  }, []);

  useEffect(() => {
    async function loadGeneralAnnouncements() {
      try {
        setLoadingGeneral(true);
        setGeneralAnnouncementError("");

        const data = await getMyGeneralAnnouncements();
        setGeneralAnnouncements(data);
      } catch (error) {
        setGeneralAnnouncementError(
          error.message || "Could not load class announcements."
        );
      } finally {
        setLoadingGeneral(false);
      }
    }

    loadGeneralAnnouncements();
  }, []);

  function formatDate(dateString) {
    return new Date(`${dateString}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  }

  function getAssessmentStatus(dateString) {
    const assessmentDate = new Date(`${dateString}T00:00:00`);
    const currentDate = new Date();

    currentDate.setHours(0, 0, 0, 0);

    const difference = Math.round(
      (assessmentDate - currentDate) / (1000 * 60 * 60 * 24)
    );

    if (difference < 0) return "Past";
    if (difference === 0) return "Today";
    if (difference === 1) return "Tomorrow";
    if (difference <= 7) return "Soon";

    return "Upcoming";
  }

  function getGeneralAnnouncementLabel(type) {
    const labels = {
      CANCELLATION: "Class Cancelled",
      RESCHEDULE: "Rescheduled",
      ROOM_CHANGE: "Room Change",
      EXTRA_CLASS: "Extra Class",
      DEADLINE_EXTENSION: "Deadline Extension",
      OTHER: "General Notice",
    };

    return labels[type] || "General Notice";
  }

  function formatGeneralDate(dateString) {
    if (!dateString) return "";

    return new Date(`${dateString}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  }

  return (
    <div className="dashboard-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">STUDENT WORKSPACE</p>
          <h1>Welcome back, {user.name} 👋</h1>
          <p className="page-subtitle">
            Here's what's happening with your college life.
          </p>
        </div>
      </header>

      <section className="dashboard-grid">
        <AttendanceTimer key={user.id} userId={user.id} />
        <div className="dashboard-card">
          <div className="card-icon">📚</div>
          <h3>Academic Performance</h3>
          <p>
            Keep your quizzes, midsems, endsems, assignments, and lab
            marks organized in one place.
          </p>
          <p className="coming-soon">
            Open My Marks from the sidebar
          </p>
        </div>
      </section>

      {/* GENERAL CLASS ANNOUNCEMENTS */}
      <section
        className="announcements-section"
        style={{ marginBottom: "30px" }}
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">CLASS UPDATES</p>
            <h2>Class Announcements 📢</h2>
          </div>
        </div>

        {loadingGeneral ? (
          <p>Loading class announcements...</p>
        ) : generalAnnouncementError ? (
          <p className="error-message">{generalAnnouncementError}</p>
        ) : generalAnnouncements.length === 0 ? (
          <p className="empty-message">No class announcements yet.</p>
        ) : (
          <div className="announcements-list">
            {generalAnnouncements.map((announcement) => (
              <article
                className="announcement-card"
                key={announcement.announcement_id}
                style={
                  announcement.priority === "IMPORTANT"
                    ? {
                        borderLeft: "5px solid #dc2626",
                        backgroundColor: "#fff7f7",
                      }
                    : {}
                }
              >
                <div className="announcement-card-header">
                  <span className="announcement-type">
                    {getGeneralAnnouncementLabel(
                      announcement.announcement_type
                    )}
                  </span>

                  {announcement.priority === "IMPORTANT" && (
                    <span
                      style={{ color: "#dc2626", fontWeight: "bold" }}
                    >
                      🔴 IMPORTANT
                    </span>
                  )}
                </div>

                <h3>{announcement.title}</h3>

                <p>
                  <strong>Subject:</strong> {announcement.subject_name} (
                  {announcement.subject_code})
                </p>

                <p>
                  <strong>Teacher:</strong> {announcement.teacher_name}
                </p>

                <p>{announcement.message}</p>

                {announcement.event_date && (
                  <p>
                    <strong>Original Date:</strong>{" "}
                    {formatGeneralDate(announcement.event_date)}
                  </p>
                )}

                {announcement.new_date && (
                  <p>
                    <strong>New Date:</strong>{" "}
                    {formatGeneralDate(announcement.new_date)}
                  </p>
                )}

                {announcement.new_time && (
                  <p>
                    <strong>New Time:</strong>{" "}
                    {announcement.new_time.slice(0, 5)}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* UPCOMING ASSESSMENTS */}
      <section className="announcements-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">STAY PREPARED</p>
            <h2>Upcoming Assessments 📢</h2>
          </div>
        </div>

        {loadingAnnouncements ? (
          <p>Loading announcements...</p>
        ) : announcementError ? (
          <p className="error-message">{announcementError}</p>
        ) : (
          <>
            {upcomingAnnouncements.length === 0 ? (
              <p className="empty-message">No upcoming assessments.</p>
            ) : (
              <div className="announcements-list">
                {upcomingAnnouncements.map((announcement) => (
                  <article
                    className="announcement-card"
                    key={announcement.id}
                  >
                    <div className="announcement-header">
                      <div>
                        <h3>{announcement.assessment_name}</h3>
                        <p>
                          {announcement.subject_name} (
                          {announcement.subject_code})
                        </p>
                      </div>

                      <div className="announcement-badges">
                        <span
                          className={`assessment-status status-${getAssessmentStatus(
                            announcement.assessment_date
                          ).toLowerCase()}`}
                        >
                          {getAssessmentStatus(
                            announcement.assessment_date
                          )}
                        </span>

                        <span className="announcement-marks">
                          {announcement.max_marks} marks
                        </span>
                      </div>
                    </div>

                    <div className="announcement-details">
                      <p>
                        📅 {formatDate(announcement.assessment_date)}
                      </p>

                      {announcement.assessment_time && (
                        <p>
                          🕒 {announcement.assessment_time.slice(0, 5)}
                        </p>
                      )}

                      <p>🏫 {announcement.class_name}</p>
                      <p>👨‍🏫 {announcement.teacher_name}</p>
                    </div>

                    {announcement.description && (
                      <p className="announcement-description">
                        {announcement.description}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}

            <div className="section-heading" style={{ marginTop: "32px" }}>
              <div>
                <p className="eyebrow">PREVIOUS SCHEDULES</p>
                <h2>Past Assessments</h2>
              </div>
            </div>

            {pastAnnouncements.length === 0 ? (
              <p className="empty-message">No past assessments.</p>
            ) : (
              <div className="announcements-list">
                {pastAnnouncements.map((announcement) => (
                  <article
                    className="announcement-card"
                    key={announcement.id}
                  >
                    <div className="announcement-header">
                      <div>
                        <h3>{announcement.assessment_name}</h3>
                        <p>
                          {announcement.subject_name} (
                          {announcement.subject_code})
                        </p>
                      </div>

                      <span className="announcement-marks">
                        {announcement.max_marks} marks
                      </span>
                    </div>

                    <div className="announcement-details">
                      <p>
                        📅 {formatDate(announcement.assessment_date)}
                      </p>

                      {announcement.assessment_time && (
                        <p>
                          🕒 {announcement.assessment_time.slice(0, 5)}
                        </p>
                      )}

                      <p>🏫 {announcement.class_name}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
