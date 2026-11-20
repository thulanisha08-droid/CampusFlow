import { useState } from "react";

function Login({ onLoginSuccess }) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

      // Save JWT token
      localStorage.setItem("campusflowToken", data.token);

      // Save logged-in user information
      localStorage.setItem(
        "campusflowUser",
        JSON.stringify(data.user)
      );

      // Tell App.jsx that login was successful
      onLoginSuccess(data.user);

    } catch (error) {
      console.error(error);
      setError(
        "Unable to connect to CampusFlow backend."
      );
    }

    setLoading(false);
  };

  return (
    <div>
      <h1>CampusFlow</h1>

      <p>
        Smart Academic Project Management System
      </p>

      <hr />

      <h2>Login</h2>

      {error && (
        <p>
          <strong>{error}</strong>
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div>
          <label>Email</label>
          <br />

          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter your email"
            required
          />
        </div>

        <br />

        <div>
          <label>Password</label>
          <br />

          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter your password"
            required
          />
        </div>

        <br />

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}

export default Login;