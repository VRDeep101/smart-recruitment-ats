
import { useState } from "react";
import { Link } from "react-router-dom";
import "../App.css";

function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.email.trim()) {
      alert("Please enter your email address.");
      return;
    }

    if (
      !formData.email.includes("@") ||
      !formData.email.includes(".")
    ) {
      alert("Please enter a valid email address.");
      return;
    }

    if (formData.password.length < 8) {
      alert("Password must contain at least 8 characters.");
      return;
    }

    alert(
      "Login details validated successfully! Backend integration is pending."
    );
  };

  return (
    <div className="auth-page">

      {/* Left Welcome Panel */}
      <div className="welcome-panel">

        <div className="brand">
          <div className="brand-icon">T</div>
          <span>TalentFlow</span>
        </div>

        <div className="welcome-content">

          <p className="eyebrow">
            SMART RECRUITMENT PLATFORM
          </p>

          <h1>
            Your next <span>opportunity</span> starts here.
          </h1>

          <p>
            Connect with opportunities, discover talented people
            and manage your career journey with TalentFlow.
          </p>

          <div className="welcome-stats">

            <div>
              <h3>Smart Hiring</h3>
              <p>Simple recruitment process</p>
            </div>

            <div>
              <h3>One Platform</h3>
              <p>Everything in one place</p>
            </div>

          </div>
        </div>

        <div className="panel-footer">
          © 2026 TalentFlow. All rights reserved.
        </div>

      </div>

      {/* Right Login Form */}
      <div className="form-panel">

        <div className="login-card">

          <div className="mobile-brand">
            <div className="brand-icon">T</div>
            <span>TalentFlow</span>
          </div>

          <p className="eyebrow">WELCOME BACK</p>

          <h2>Login</h2>

          <p className="form-description">
            Enter your details to access your account.
          </p>

          <form onSubmit={handleSubmit}>

            {/* Email Field */}
            <label htmlFor="email">
              Email Address
            </label>

            <input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Enter your email address"
              value={formData.email}
              onChange={handleChange}
              required
            />

            {/* Password Field */}
            <div className="password-heading">
              <label htmlFor="password">
                Password
              </label>
            </div>

            <div className="password-field">

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                {showPassword ? "Hide" : "Show"}
              </button>

            </div>

            {/* Remember Me */}
            <label className="remember-option">
              <input type="checkbox" />
              Remember me
            </label>

            {/* Login Button */}
            <button
              type="submit"
              className="primary-button"
            >
              Login <span>→</span>
            </button>

          </form>

          {/* Register Link */}
          <p className="signup-text">
            Don't have an account?{" "}
            <Link to="/register">
              Create Account
            </Link>
          </p>

          <p className="form-bottom">
            Secure access to your TalentFlow account.
          </p>

        </div>

      </div>

    </div>
  );
}

export default Login;
