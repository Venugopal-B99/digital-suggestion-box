
import React, { useEffect, useState } from "react";
import {
  LayoutDashboard, Lightbulb, Users, ThumbsUp, CheckCircle,
  XCircle, Clock, RefreshCw, LogOut, PlusCircle, Send, ArrowLeft
} from "lucide-react";

import {
  getAdminDashboard,
  getAdminSuggestions,
  updateSuggestionStatus,
  getCategories,
  createSuggestion,
  logoutUser
} from "./api";

import "./AdminDashboard.css";

export default function AdminDashboard({ user, onLogout }) {
  const [stats, setStats] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category_id: "",
    is_anonymous: false
  });

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [dashboardData, suggestionData] = await Promise.all([
        getAdminDashboard(),
        getAdminSuggestions()
      ]);

      setStats(dashboardData);
      setSuggestions(suggestionData);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load admin dashboard. Please log in again."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
      if (data.length > 0) {
        setForm((old) => ({
          ...old,
          category_id: String(data[0].id)
        }));
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load suggestion categories."
      );
    }
  };

  useEffect(() => {
    loadDashboard();
    loadCategories();
  }, []);

  const changeStatus = async (id, status) => {
    try {
      setUpdatingId(id);
      setError("");
      await updateSuggestionStatus(id, status);
      await loadDashboard();
      setSuccess("Suggestion status updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to update suggestion status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.description.trim() || !form.category_id) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await createSuggestion({
        title: form.title.trim(),
        description: form.description.trim(),
        category_id: Number(form.category_id),
        is_anonymous: form.is_anonymous
      });

      setForm({
        title: "",
        description: "",
        category_id: categories.length
          ? String(categories[0].id)
          : "",
        is_anonymous: false
      });

      setSuccess("Your suggestion has been submitted successfully!");
      await loadDashboard();
      setPage("dashboard");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to submit suggestion. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    if (onLogout) onLogout();
  };

  const statCards = [
    { label: "Total Suggestions", value: stats?.total_suggestions ?? 0, icon: Lightbulb, color: "purple" },
    { label: "Pending", value: stats?.pending_suggestions ?? 0, icon: Clock, color: "orange" },
    { label: "Approved", value: stats?.approved_suggestions ?? 0, icon: CheckCircle, color: "green" },
    { label: "Rejected", value: stats?.rejected_suggestions ?? 0, icon: XCircle, color: "red" },
    { label: "Total Students", value: stats?.total_students ?? 0, icon: Users, color: "blue" },
    { label: "Total Votes", value: stats?.total_votes ?? 0, icon: ThumbsUp, color: "pink" }
  ];

  if (loading && !stats) {
    return <div className="admin-loading">Loading Admin Dashboard...</div>;
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon"><Lightbulb size={25} /></div>
          <div>
            <h2>SuggestionBox</h2>
            <span>ADMIN PANEL</span>
          </div>
        </div>

        <div className="admin-menu-label">MENU</div>

        <button
          className={`admin-nav-item ${page === "dashboard" ? "active" : ""}`}
          onClick={() => {
            setPage("dashboard");
            setError("");
            setSuccess("");
          }}
        >
          <LayoutDashboard size={19} /> Dashboard
        </button>

        <button
          className={`admin-nav-item ${page === "submit" ? "active" : ""}`}
          onClick={() => {
            setPage("submit");
            setError("");
            setSuccess("");
          }}
        >
          <PlusCircle size={19} /> Submit Suggestion
        </button>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">
              {user?.full_name?.charAt(0)?.toUpperCase() || "A"}
            </div>
            <div>
              <strong>{user?.full_name || "Administrator"}</strong>
              <span>Administrator</span>
            </div>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {page === "dashboard" ? (
          <>
            <header className="admin-header">
              <div>
                <p className="admin-eyebrow">COLLEGE MANAGEMENT</p>
                <h1>Admin Dashboard</h1>
                <p>Manage student feedback and improve your campus.</p>
              </div>

              <button
                className="admin-refresh"
                onClick={loadDashboard}
                disabled={loading}
              >
                <RefreshCw size={17} /> Refresh
              </button>
            </header>

            {error && <div className="admin-error">{error}</div>}
            {success && <div className="admin-success">{success}</div>}

            <section className="admin-welcome">
              <div>
                <span>ADMINISTRATOR PORTAL</span>
                <h2>
                  Welcome back, {user?.full_name?.split(" ")[0] || "Admin"}!
                </h2>
                <p>Here's what's happening with your college suggestions.</p>
              </div>
              <div className="admin-welcome-icon">
                <LayoutDashboard size={65} />
              </div>
            </section>

            <section className="admin-stats">
              {statCards.map((item) => {
                const Icon = item.icon;
                return (
                  <div className="admin-stat-card" key={item.label}>
                    <div className={`admin-stat-icon ${item.color}`}>
                      <Icon size={23} />
                    </div>
                    <div>
                      <p>{item.label}</p>
                      <h2>{item.value}</h2>
                    </div>
                  </div>
                );
              })}
            </section>

            <section className="admin-suggestions-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Student Suggestions</h2>
                  <p>Review, approve or reject submitted suggestions.</p>
                </div>
                <span>{suggestions.length} submissions</span>
              </div>

              {suggestions.length === 0 ? (
                <div className="admin-empty">
                  <Lightbulb size={40} />
                  <h3>No suggestions yet</h3>
                  <p>Student submissions will appear here.</p>
                </div>
              ) : (
                <div className="admin-suggestion-list">
                  {suggestions.map((suggestion) => (
                    <article className="admin-suggestion-card" key={suggestion.id}>
                      <div className="admin-suggestion-top">
                        <div>
                          <span className="admin-category">
                            {suggestion.category_name}
                          </span>
                          <h3>{suggestion.title}</h3>
                        </div>
                        <span className={`admin-status ${suggestion.status}`}>
                          {suggestion.status}
                        </span>
                      </div>

                      <p className="admin-description">
                        {suggestion.description}
                      </p>

                      <div className="admin-suggestion-meta">
                        <span>
                          <ThumbsUp size={15} />
                          {suggestion.total_votes} votes
                        </span>
                        <span>
                          {suggestion.is_anonymous
                            ? "Anonymous submission"
                            : "Student submission"}
                        </span>
                      </div>

                      <div className="admin-actions">
                        <button
                          className="admin-approve"
                          disabled={updatingId === suggestion.id || suggestion.status === "approved"}
                          onClick={() => changeStatus(suggestion.id, "approved")}
                        >
                          <CheckCircle size={16} /> Approve
                        </button>

                        <button
                          className="admin-reject"
                          disabled={updatingId === suggestion.id || suggestion.status === "rejected"}
                          onClick={() => changeStatus(suggestion.id, "rejected")}
                        >
                          <XCircle size={16} /> Reject
                        </button>

                        <button
                          className="admin-pending"
                          disabled={updatingId === suggestion.id || suggestion.status === "pending"}
                          onClick={() => changeStatus(suggestion.id, "pending")}
                        >
                          <Clock size={16} /> Pending
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            <header className="admin-header">
              <div>
                <p className="admin-eyebrow">ADMINISTRATOR PORTAL</p>
                <h1>Submit a Suggestion</h1>
                <p>Share an idea to make your college better.</p>
              </div>
              <button
                className="admin-refresh"
                onClick={() => setPage("dashboard")}
              >
                <ArrowLeft size={17} /> Back
              </button>
            </header>

            {error && <div className="admin-error">{error}</div>}
            {success && <div className="admin-success">{success}</div>}

            <section className="admin-form-card">
              <div className="admin-form-heading">
                <div className="admin-brand-icon">
                  <Lightbulb size={25} />
                </div>
                <div>
                  <h2>Make Your Voice Heard</h2>
                  <p>Your suggestion can help improve campus life.</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="admin-suggestion-form">
                <label htmlFor="admin-title">Suggestion Title</label>
                <input
                  id="admin-title"
                  type="text"
                  placeholder="Enter a clear title"
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  required
                />

                <label htmlFor="admin-category">Category</label>
                <select
                  id="admin-category"
                  value={form.category_id}
                  onChange={(e) =>
                    setForm({ ...form, category_id: e.target.value })
                  }
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                <label htmlFor="admin-description">Description</label>
                <textarea
                  id="admin-description"
                  rows="6"
                  placeholder="Explain your suggestion in detail..."
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  required
                />

                <label className="admin-anonymous-option">
                  <input
                    type="checkbox"
                    checked={form.is_anonymous}
                    onChange={(e) =>
                      setForm({ ...form, is_anonymous: e.target.checked })
                    }
                  />
                  Submit anonymously
                </label>

                <button
                  type="submit"
                  className="admin-submit-button"
                  disabled={submitting}
                >
                  <Send size={18} />
                  {submitting ? "Submitting..." : "Submit Suggestion"}
                </button>
              </form>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
