
import { useState } from "react";
import "./App.css";

function Signup({ onBackToLogin }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "Student",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/register",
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
        throw new Error(data.message || "Registration failed.");
      }

      setSuccess("Account created successfully! You can now sign in.");

      setFormData({
        name: "",
        email: "",
        password: "",
        role: "Student",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
          <span className="cf-login-tag">
            JOIN CAMPUSFLOW
          </span>

          <h1>
            Start your journey.
            <br />
            <span>Build your future.</span>
          </h1>

          <p>
            Create your account and bring your academic
            projects, tasks and collaboration into one
            organized workspace.
          </p>

          <div className="cf-login-feature">
            <div className="cf-login-feature-icon">✓</div>
            <div>
              <strong>Manage academic projects</strong>
              <p>Keep your projects organized.</p>
            </div>
          </div>

          <div className="cf-login-feature">
            <div className="cf-login-feature-icon">↗</div>
            <div>
              <strong>Track your progress</strong>
              <p>Stay on top of tasks and deadlines.</p>
            </div>
          </div>

          <div className="cf-login-feature">
            <div className="cf-login-feature-icon">✦</div>
            <div>
              <strong>Collaborate with others</strong>
              <p>Connect with your team and supervisors.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="cf-login-right">
        <div className="cf-login-card">
          <span className="cf-login-tag">
            CREATE ACCOUNT
          </span>

          <h2>Create your account</h2>

          <p>
            Fill in your details to join CampusFlow.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="cf-login-input-group">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="cf-login-input-group">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="cf-login-input-group">
              <label>Password</label>

              <div className="cf-login-password">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={handleChange}
                  minLength="6"
                  required
                />

                <button
                  type="button"
                  className="cf-login-toggle"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="cf-login-input-group">
              <label>Account Role</label>
              <input
                type="text"
                value="Student"
                disabled
              />
            </div>

            {error && (
              <div className="cf-login-error">
                {error}
              </div>
            )}

            {success && (
              <div className="cf-signup-success">
                {success}
              </div>
            )}

            <button
              type="submit"
              className="cf-login-submit"
              disabled={loading}
            >
              {loading
                ? "Creating Account..."
                : "Create Account →"}
            </button>
          </form>

          <div className="cf-login-security">
            🔒 Secure registration to CampusFlow
          </div>

          <div className="cf-signup-switch">
            Already have an account?{" "}
            <button
              type="button"
              onClick={onBackToLogin}
            >
              Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
