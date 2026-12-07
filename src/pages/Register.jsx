
import { useState } from "react";
import { Link } from "react-router-dom";
import "./Register.css";

function Register() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "Candidate",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("Please enter your full name.");
      return;
    }

    if (
      !formData.email.includes("@") ||
      !formData.email.includes(".")
    ) {
      alert("Please enter a valid email address.");
      return;
    }

    if (formData.password.length < 6) {
      alert("Password must contain at least 6 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    alert(
      "Registration form submitted! Backend integration is pending."
    );
  };

  return (
    <div className="register-container">

      {/* Left Welcome Section */}
      <div className="register-left">

        <h1>TalentFlow</h1>

        <p className="tagline">
          SMART RECRUITMENT PLATFORM
        </p>

        <h2>Create your future with us.</h2>

        <p>
          Join TalentFlow and discover new opportunities,
          connect with employers and build your career.
        </p>

        <div className="left-footer">
          Your career journey starts here.
        </div>

      </div>

      {/* Right Registration Section */}
      <div className="register-right">

        <form
          className="register-form"
          onSubmit={handleSubmit}
        >

          <p className="welcome">GET STARTED</p>

          <h2>Create your account</h2>

          <p className="subtitle">
            Enter your details to join TalentFlow.
          </p>

          <div className="form-grid">

            {/* Full Name */}
            <div className="form-group">

              <label htmlFor="name">
                Full Name
              </label>

              <input
                id="name"
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required
              />

            </div>

            {/* Email */}
            <div className="form-group">

              <label htmlFor="email">
                Email Address
              </label>

              <input
                id="email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />

            </div>

            {/* Password */}
            <div className="form-group">

              <label htmlFor="password">
                Password
              </label>

              <input
                id="password"
                type="password"
                name="password"
                autoComplete="new-password"
                placeholder="Create password"
                value={formData.password}
                onChange={handleChange}
                minLength={6}
                required
              />

            </div>

            {/* Confirm Password */}
            <div className="form-group">

              <label htmlFor="confirmPassword">
                Confirm Password
              </label>

              <input
                id="confirmPassword"
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Confirm password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />

            </div>

            {/* Role */}
            <div className="form-group full-width">

              <label htmlFor="role">
                Select Role
              </label>

              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
              >
                <option value="Candidate">Candidate</option>
                <option value="HR">HR</option>
              </select>

            </div>

          </div>

          {/* Register Button */}
          <button type="submit">
            Create Account →
          </button>

          {/* Login Link */}
          <p className="login-link">
            Already have an account?
            {" "}
            <Link to="/login">Sign in</Link>
          </p>

        </form>

      </div>

    </div>
  );
}

export default Register;
