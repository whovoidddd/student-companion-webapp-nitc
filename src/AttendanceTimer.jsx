import { useEffect, useState } from "react";

const REQUIRED_TIME = 8 * 60 * 60 * 1000; // 8 hours

export default function AttendanceTimer({ userId }) {
  const STORAGE_KEY = `attendance_session_${userId}`;

  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  });

  const [currentTime, setCurrentTime] = useState(Date.now());
  const [message, setMessage] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const elapsed = session
    ? Math.max(0, currentTime - session.punchIn)
    : 0;

  const completed = elapsed >= REQUIRED_TIME;
  const remaining = Math.max(0, REQUIRED_TIME - elapsed);

  function formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);

    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const minutes = String(
      Math.floor((totalSeconds % 3600) / 60)
    ).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");

    return `${hours}:${minutes}:${seconds}`;
  }

  // Notify once when 8 hours are completed
  useEffect(() => {
    if (!session || !completed || session.notified) return;

    const updatedSession = {
      ...session,
      notified: true,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSession));
    setSession(updatedSession);
    setMessage("🎉 8 hours completed! You can now Punch Out.");

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Attendance Timer", {
        body: "8 hours completed! You can now Punch Out.",
      });
    }
  }, [session, completed]);

  async function handlePunchIn() {
    setMessage("");

    if ("Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        // In-app notification will still work
      }
    }

    const newSession = {
      punchIn: Date.now(),
      notified: false,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));
    setSession(newSession);
    setMessage("Punch In successful. Your timer has started.");
  }

  function handlePunchOut() {
    if (!completed) return;

    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setMessage("Punch Out successful. Your session is completed.");
  }

  return (
    <div className="dashboard-card">
      <div className="card-icon">⏱️</div>

      <h2>Attendance Timer</h2>

      {!session ? (
        <>
          <p>You haven't punched in yet.</p>

          <button onClick={handlePunchIn}>
            Punch In
          </button>
        </>
      ) : (
        <>
          <p>
            Status: <strong>{completed ? "8 Hours Completed" : "Working"}</strong>
          </p>

          <h2 style={{ fontSize: "2rem", margin: "15px 0" }}>
            {formatTime(elapsed)}
          </h2>

          <p>
            Punch In Time:{" "}
            <strong>
              {new Date(session.punchIn).toLocaleTimeString()}
            </strong>
          </p>

          {!completed && (
            <p>
              Time remaining: <strong>{formatTime(remaining)}</strong>
            </p>
          )}

          {completed && (
            <p style={{ color: "green" }}>
              🎉 8 hours completed!
            </p>
          )}

          <button onClick={handlePunchOut} disabled={!completed}>
            Punch Out
          </button>

          {!completed && (
            <p style={{ fontSize: "0.9rem" }}>
              Punch Out will be available after 8 hours.
            </p>
          )}
        </>
      )}

      {message && (
        <p style={{ marginTop: "15px" }}>
          {message}
        </p>
      )}
    </div>
  );
}