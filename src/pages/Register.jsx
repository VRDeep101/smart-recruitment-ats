
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Register.css";

function Register() {
  const navigate = useNavigate();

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

    // Save basic user details only.
    // Passwords are not stored in localStorage.
    const userData = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      role: formData.role,
    };

    localStorage.setItem(
      "talentflowUser",
      JSON.stringify(userData)
    );

    if (formData.role === "Candidate") {
      alert("Registration successful!");
      navigate("/candidate-dashboard");
    } else {
      alert("HR registration submitted! HR Dashboard integration is pending.");
      navigate("/login");
    }
  };

  return (
    <div className="register-container">

      {/* LEFT WELCOME SECTION */}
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

      {/* RIGHT REGISTRATION SECTION */}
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

            {/* FULL NAME */}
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

            {/* EMAIL */}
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

            {/* PASSWORD */}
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

            {/* CONFIRM PASSWORD */}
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

            {/* ROLE */}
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

                <option value="Candidate">
                  Candidate
                </option>

                <option value="HR">
                  HR
                </option>

              </select>

            </div>

          </div>

          {/* REGISTER BUTTON */}
          <button type="submit">
            Create Account →
          </button>

          {/* LOGIN LINK */}
          <p className="login-link">
            Already have an account?
            {" "}
            <Link to="/login">
              Sign in
            </Link>
          </p>

        </form>

      </div>

    </div>
  );
}

export default Register;
