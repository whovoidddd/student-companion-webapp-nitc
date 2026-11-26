export default function AdminDashboard({ user, onNavigate }) {
  return (
    <div className="dashboard-page">
      <header className="page-header">
        <p className="eyebrow">ADMIN WORKSPACE</p>
        <h1>Welcome, {user.name} 👋</h1>
        <p className="page-subtitle">
          Manage student registrations and elective approvals.
        </p>
      </header>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <div className="card-icon">🛡️</div>
          <h3>Student Approvals</h3>
          <p>
            Review and approve student account registration requests.
          </p>
          <button
            className="button button-primary"
            onClick={() => onNavigate("admin")}
          >
            Open Student Approvals
          </button>
        </div>

        <div className="dashboard-card">
          <div className="card-icon">📚</div>
          <h3>Elective Approvals</h3>
          <p>
            Review student elective selections and manage approvals.
          </p>
          <button
            className="button button-primary"
            onClick={() => onNavigate("elective-admin")}
          >
            Open Elective Approvals
          </button>
        </div>
      </div>
    </div>
  );
}