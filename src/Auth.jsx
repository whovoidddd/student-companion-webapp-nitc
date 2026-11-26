
import { useEffect, useState } from "react";
import {
  loginStudent,
  registerStudent,
  getMyProfile,
  getDepartments,
  getBranches,
} from "./api";
import "./Auth.css";

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [departments, setDepartments] = useState([]);
  const [branches, setBranches] = useState([]);

  const [departmentId, setDepartmentId] = useState("");
  const [branchId, setBranchId] = useState("");

  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [loadingBranches, setLoadingBranches] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [registrationComplete, setRegistrationComplete] =
    useState(false);

  const [loading, setLoading] = useState(false);

  // Fetch departments when registration mode is opened.
  useEffect(() => {
    if (mode !== "register") return;

    async function loadDepartments() {
      setLoadingDepartments(true);
      setError("");

      try {
        const data = await getDepartments();
        setDepartments(data);
      } catch (err) {
        setError(err.message || "Could not load departments.");
      } finally {
        setLoadingDepartments(false);
      }
    }

    loadDepartments();
  }, [mode]);

  // Fetch branches whenever the department changes.
  useEffect(() => {
    if (!departmentId) {
      setBranches([]);
      return;
    }

    async function loadBranches() {
      setLoadingBranches(true);
      setBranchId("");
      setError("");

      try {
        const data = await getBranches(departmentId);
        setBranches(data);
      } catch (err) {
        setError(err.message || "Could not load branches.");
        setBranches([]);
      } finally {
        setLoadingBranches(false);
      }
    }

    loadBranches();
  }, [departmentId]);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (mode === "register") {
        if (!branchId) {
          setError("Please select your branch.");
          return;
        }

        await registerStudent({
          name,
          email,
          password,
          branch_id: Number(branchId),
        });

        setRegistrationComplete(true);
        setName("");
        setEmail("");
        setPassword("");
        setDepartmentId("");
        setBranchId("");
        setBranches([]);

        return;
      }

      await loginStudent(email, password);
      const profile = await getMyProfile();
      onLogin(profile);

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
    setSuccess("");
    setRegistrationComplete(false);
    setDepartmentId("");
    setBranchId("");
    setBranches([]);
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo">S</div>
          <h1>Student Companion</h1>
          <p>Your college life, organized.</p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => changeMode("login")}
          >
            Login
          </button>

          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => changeMode("register")}
          >
            Register
          </button>
        </div>

        {registrationComplete ? (
          <div className="registration-success">
            <h2>Registration successful! 🎉</h2>

            <p>
              Your account has been created successfully.
            </p>

            <p>
              Your account is currently awaiting administrator
              approval. You will be able to log in once your
              account has been approved.
            </p>

            <button
              className="auth-submit"
              type="button"
              onClick={() => changeMode("login")}
            >
              Back to Login
            </button>
          </div>
        ) : (
          <>
            <h2>
              {mode === "login"
                ? "Welcome back!"
                : "Create your account"}
            </h2>

            <p className="auth-subtitle">
              {mode === "login"
                ? "Log in to continue to your dashboard."
                : "Get started with Student Companion."}
            </p>

            <form onSubmit={handleSubmit}>
              {mode === "register" && (
                <>
                  <div className="auth-field">
                    <label htmlFor="name">Full name</label>

                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      minLength={2}
                      maxLength={100}
                      autoComplete="name"
                      required
                    />
                  </div>

                  <div className="auth-field">
                    <label htmlFor="department">
                      Department
                    </label>

                    <select
                      id="department"
                      value={departmentId}
                      onChange={(e) => {
                        setDepartmentId(e.target.value);
                        setBranchId("");
                      }}
                      required
                      disabled={loadingDepartments}
                    >
                      <option value="">
                        {loadingDepartments
                          ? "Loading departments..."
                          : "Select department"}
                      </option>

                      {departments.map((department) => (
                        <option
                          key={department.id}
                          value={department.id}
                        >
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="auth-field">
                    <label htmlFor="branch">
                      Branch
                    </label>

                    <select
                      id="branch"
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      required
                      disabled={!departmentId || loadingBranches}
                    >
                      <option value="">
                        {!departmentId
                          ? "Select department first"
                          : loadingBranches
                            ? "Loading branches..."
                            : "Select branch"}
                      </option>

                      {branches.map((branch) => (
                        <option
                          key={branch.id}
                          value={branch.id}
                        >
                          {branch.branch_code} - {branch.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="auth-field">
                <label htmlFor="email">Email address</label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="password">Password</label>

                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  minLength={8}
                  maxLength={128}
                  autoComplete={
                    mode === "login"
                      ? "current-password"
                      : "new-password"
                  }
                  required
                />
              </div>

              {error && (
                <p className="auth-message" role="alert">
                  {error}
                </p>
              )}

              {success && (
                <p className="auth-message" role="status">
                  {success}
                </p>
              )}

              <button
                className="auth-submit"
                type="submit"
                disabled={
                  loading ||
                  (mode === "register" &&
                    (loadingDepartments || loadingBranches))
                }
              >
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Log in"
                    : "Create account"}
              </button>
            </form>

            <p className="auth-footer">
              {mode === "login"
                ? "New here? Create a student account."
                : "Already have an account? Log in instead."}
            </p>
          </>
        )}
      </section>
    </main>
  );
}
