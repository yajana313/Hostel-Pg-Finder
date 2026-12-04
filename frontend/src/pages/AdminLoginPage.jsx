import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { login } from "../api/client";
import { useAdminAuth } from "../context/useAdminAuth";
import { LOGIN_SIDE_IMAGE } from "../constants/images";
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon } from "../components/icons";

function AdminLoginPage() {
  const { setUser } = useAdminAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.email.trim()) {
      setError("Please enter your email.");
      return;
    }
    if (!form.password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setLoading(true);
      const admin = await login({ email: form.email.trim(), password: form.password });

      if (admin.role !== "ADMIN") {
        setError("This login is for admin accounts only.");
        return;
      }

      setUser(admin);
      navigate("/admin");
    } catch (err) {
      setError(err.message || "Login failed. Please check your details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      contextText="Not an admin?"
      contextLinkText="Go to main site"
      contextLinkTo="/"
      image={LOGIN_SIDE_IMAGE}
      imageOverlay="CampusNest Admin"
    >
      <h2>Admin Login</h2>
      <p className="section-sub">
        Sign in with your admin account. This won't log out any student or owner account on this
        device.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Email Address</label>
          <div className="input-with-icon">
            <MailIcon />
            <input
              type="email"
              placeholder="Enter your admin email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label>Password</label>
          <div className="input-with-icon">
            <LockIcon />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button
              type="button"
              className="input-icon-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? "Logging In…" : "Login"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default AdminLoginPage;
