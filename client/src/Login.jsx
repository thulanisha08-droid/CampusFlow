import "./App.css";
import { useState } from "react";

function Login({ onLoginSuccess, onShowSignup }) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed.");
        setLoading(false);
        return;
      }

      localStorage.setItem("campusflowToken", data.token);
      localStorage.setItem(
        "campusflowUser",
        JSON.stringify(data.user)
      );

      onLoginSuccess(data.user);
    } catch (error) {
      console.error(error);
      setError("Unable to connect to CampusFlow backend.");
    }

    setLoading(false);
  };

  return (
    <div className="cf-login-page">
      <div className="cf-login-left">
        <div className="cf-login-brand">
          <div className="cf-login-logo">C</div>
          <div>
            <h2>CampusFlow</h2>
            <p>Academic Workspace</p>
          </div>
        </div>

        <div className="cf-login-hero">
          <span className="cf-login-tag">YOUR ACADEMIC JOURNEY</span>
          <h1>Plan smarter.<br />Work better.<br /><span>Achieve more.</span></h1>
          <p>
            Manage your academic projects, collaborate with your
            team and stay organized throughout your journey.
          </p>

          <div className="cf-login-feature">
            <div className="cf-login-feature-icon">✓</div>
            <div>
              <strong>Organize your projects</strong>
              <p>Keep your academic work in one place.</p>
            </div>
          </div>

          <div className="cf-login-feature">
            <div className="cf-login-feature-icon">↗</div>
            <div>
              <strong>Track your progress</strong>
              <p>Monitor tasks and project milestones.</p>
            </div>
          </div>

          <div className="cf-login-feature">
            <div className="cf-login-feature-icon" aria-hidden="true">
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
    <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M3.5 19c.4-3 2.2-4.8 5.5-4.8s5.1 1.8 5.5 4.8"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M16 5.5a2.7 2.7 0 0 1 0 5.2M16.5 14.5c2.2.5 3.4 2 3.8 4.5"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
</div>
            <div>
              <strong>Collaborate effectively</strong>
              <p>Connect with your team and supervisors.</p>
            </div>
          </div>
        </div>

        <div className="cf-login-footer">
          © 2026 CampusFlow · Academic Project Management
        </div>
      </div>

      <div className="cf-login-right">
        <div className="cf-login-card">
          <div className="cf-login-mobile-brand">
            <div className="cf-login-logo">C</div>
            <span>CampusFlow</span>
          </div>

          <span className="cf-login-welcome">WELCOME BACK</span>
          <h1>Sign in to your account</h1>
          <p className="cf-login-subtitle">
            Enter your credentials to access your workspace.
          </p>

          {error && (
            <div className="cf-login-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="cf-login-input-group">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email address"
                required
              />
            </div>

            <div className="cf-login-input-group">
              <label>Password</label>
              <div className="cf-login-password">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="cf-login-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="cf-login-submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <span>→</span>}
            </button>
          </form>

          <div className="cf-login-signup">
              Don't have an account?{" "}
            <button type="button" onClick={onShowSignup}>
              Create account
            </button>
          </div>

          <div className="cf-login-security">
            <span>🔒</span>
            Secure access to your academic workspace
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
