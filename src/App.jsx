import Dashboard from "./Dashboard";
import MarksPage from "./MarksPage";
import MyElectivesPage from "./MyElectivesPage";
import AdminDashboard from "./AdminDashboard";
import AdminApprovals from "./admin/AdminApprovals";
import AdminElectiveApprovals from "./admin/AdminElectiveApprovals";
import TeacherDashboard from "./Teacher/TeacherDashboard";
import { useEffect, useState } from "react";
import Auth from "./Auth";
import "./App.css";

import {
  getMyProfile,
  logoutStudent,
} from "./api";

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activePage, setActivePage] = useState("dashboard");

  useEffect(() => {
    async function checkLogin() {
      try {
        const token = localStorage.getItem("access_token");

        if (token) {
          const profile = await getMyProfile();
          setCurrentUser(profile);
        }
      } catch {
        logoutStudent();
      } finally {
        setCheckingAuth(false);
      }
    }

    checkLogin();
  }, []);

  function handleLogout() {
    logoutStudent();
    setCurrentUser(null);
    setActivePage("dashboard");
  }

  if (checkingAuth) {
    return (
      <div className="auth-loading">
        Loading Student Companion...
      </div>
    );
  }

  if (!currentUser) {
    return <Auth onLogin={setCurrentUser} />;
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo">S</div>
          <h2>Student Companion</h2>
        </div>

        <nav className="sidebar-nav">
          <button
            className={
              activePage === "dashboard"
                ? "nav-item active"
                : "nav-item"
            }
            onClick={() => setActivePage("dashboard")}
          >
            <span>🏠</span>
            Dashboard
          </button>

          {currentUser.role === "student" && (
            <button
              className={
                activePage === "marks"
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => setActivePage("marks")}
            >
              <span>📊</span>
              My Marks
            </button>
          )}

          {currentUser.role === "student" && (
            <button
              className={
                activePage === "electives"
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => setActivePage("electives")}
            >
              <span>📚</span>
              My Electives
            </button>
          )}

          {currentUser.role === "admin" && (
            <>
              <button
                className={
                  activePage === "admin"
                    ? "nav-item active"
                    : "nav-item"
                }
                onClick={() => setActivePage("admin")}
              >
                <span>🛡️</span>
                Admin Approvals
              </button>

              <button
                className={
                  activePage === "elective-admin"
                    ? "nav-item active"
                    : "nav-item"
                }
                onClick={() => setActivePage("elective-admin")}
              >
                <span>📝</span>
                Elective Approvals
              </button>
            </>
          )}
        </nav>

        <div className="sidebar-user">
          <div className="user-avatar">
            {currentUser.name?.charAt(0).toUpperCase()}
          </div>

          <div className="user-info">
            <strong>{currentUser.name}</strong>
            <span>{currentUser.email}</span>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
            title="Log out"
          >
            ↪
          </button>
        </div>
      </aside>

      <main className="main-content">
        {/* ADMIN PAGES */}
        {currentUser.role === "admin" &&
        activePage === "admin" ? (
          <AdminApprovals />
        ) : currentUser.role === "admin" &&
          activePage === "elective-admin" ? (
          <AdminElectiveApprovals />
        ) : currentUser.role === "admin" ? (
          <AdminDashboard
            user={currentUser}
            onNavigate={setActivePage}
          />
        ) : (
          /* TEACHER PAGES */
          currentUser.role === "teacher" ? (
            <TeacherDashboard user={currentUser} />
          ) : (
            /* STUDENT PAGES */
            currentUser.role === "student" &&
            activePage === "electives" ? (
              <MyElectivesPage />
            ) : currentUser.role === "student" &&
              activePage === "marks" ? (
              <MarksPage />
            ) : currentUser.role === "student" ? (
              <Dashboard user={currentUser} />
            ) : (
              <p>Access denied.</p>
            )
          )
        )}
      </main>
    </div>
  );
}