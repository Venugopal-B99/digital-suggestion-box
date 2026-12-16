
import { useEffect, useState } from "react";
import {
  Lightbulb, LayoutDashboard, PlusCircle, LogOut,
  ThumbsUp, User, Lock, Mail, GraduationCap,
  Menu, X, RefreshCw
} from "lucide-react";

import {
  loginUser,
  registerUser,
  logoutUser,
  getCategories,
  getSuggestions,
  createSuggestion,
  voteSuggestion
} from "./api";

import AdminDashboard from "./AdminDashboard";
import "./App.css";

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("current_user"));
    } catch {
      return null;
    }
  });

  const [page, setPage] = useState("dashboard");
  const [authMode, setAuthMode] = useState("login");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [categories, setCategories] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  const [authData, setAuthData] = useState({
    full_name: "",
    email: "",
    password: ""
  });

  const [suggestionData, setSuggestionData] = useState({
    title: "",
    description: "",
    category_id: "",
    is_anonymous: false
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const showMessage = (text, isError = false) => {
    setMessage(isError ? "" : text);
    setError(isError ? text : "");
  };

  const loadDashboard = async () => {
    try {
      const [categoryData, suggestionData] = await Promise.all([
        getCategories(),
        getSuggestions()
      ]);

      setCategories(categoryData);
      setSuggestions(suggestionData);
    } catch (err) {
      showMessage(
        err.response?.data?.detail || "Could not load dashboard data.",
        true
      );
    }
  };

  // Load student data only for student accounts.
  useEffect(() => {
    if (user && user.role !== "admin") {
      loadDashboard();
    }
  }, [user]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    showMessage("");

    try {
      if (authMode === "register") {
        await registerUser(authData);

        showMessage("Registration successful! Please log in.");

        setAuthMode("login");
        setAuthData({
          full_name: "",
          email: authData.email,
          password: ""
        });
      } else {
        const result = await loginUser({
          email: authData.email,
          password: authData.password
        });

        setUser(result.user);
        setPage("dashboard");
      }
    } catch (err) {
      showMessage(
        err.response?.data?.detail || "Something went wrong.",
        true
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setPage("dashboard");
    setSuggestions([]);
    setCategories([]);
    setMessage("");
    setError("");
  };

  const handleSuggestion = async (e) => {
    e.preventDefault();
    setLoading(true);
    showMessage("");

    try {
      await createSuggestion({
        ...suggestionData,
        category_id: Number(suggestionData.category_id)
      });

      showMessage("Your suggestion was submitted successfully!");

      setSuggestionData({
        title: "",
        description: "",
        category_id: "",
        is_anonymous: false
      });

      setPage("dashboard");
      await loadDashboard();
    } catch (err) {
      showMessage(
        err.response?.data?.detail || "Could not submit suggestion.",
        true
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (id) => {
    try {
      await voteSuggestion(id);
      showMessage("Your vote was submitted!");
      await loadDashboard();
    } catch (err) {
      showMessage(
        err.response?.data?.detail || "Could not submit vote.",
        true
      );
    }
  };

  // Show login and registration page when logged out.
  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-decoration decoration-one"></div>
        <div className="auth-decoration decoration-two"></div>

        <div className="auth-card">
          <div className="brand-icon">
            <Lightbulb size={32} />
          </div>

          <h1>Suggestion Box</h1>
          <p className="auth-subtitle">
            Your voice matters. Help make your college better.
          </p>

          <div className="auth-tabs">
            <button
              className={authMode === "login" ? "active" : ""}
              onClick={() => {
                setAuthMode("login");
                showMessage("");
              }}
            >
              Login
            </button>

            <button
              className={authMode === "register" ? "active" : ""}
              onClick={() => {
                setAuthMode("register");
                showMessage("");
              }}
            >
              Register
            </button>
          </div>

          {message && <div className="alert success">{message}</div>}
          {error && <div className="alert error">{error}</div>}

          <form onSubmit={handleAuth}>
            {authMode === "register" && (
              <div className="input-group">
                <label>Full Name</label>
                <div className="input-wrapper">
                  <User size={18} />
                  <input
                    required
                    minLength={2}
                    placeholder="Enter your full name"
                    value={authData.full_name}
                    onChange={(e) =>
                      setAuthData({
                        ...authData,
                        full_name: e.target.value
                      })
                    }
                  />
                </div>
              </div>
            )}

            <div className="input-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <Mail size={18} />
                <input
                  type="email"
                  required
                  placeholder="Enter your email"
                  value={authData.email}
                  onChange={(e) =>
                    setAuthData({
                      ...authData,
                      email: e.target.value
                    })
                  }
                />
              </div>
            </div>

            <div className="input-group">
              <label>Password</label>
              <div className="input-wrapper">
                <Lock size={18} />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Enter your password"
                  value={authData.password}
                  onChange={(e) =>
                    setAuthData({
                      ...authData,
                      password: e.target.value
                    })
                  }
                />
              </div>
            </div>

            <button className="primary-button full-button" disabled={loading}>
              {loading
                ? "Please wait..."
                : authMode === "login"
                  ? "Login to Dashboard"
                  : "Create Account"}
            </button>
          </form>

          <p className="auth-footer">
            <GraduationCap size={18} />
            Digital Suggestion Box for Students
          </p>
        </div>
      </div>
    );
  }

  // Admin accounts see the Admin Dashboard.
  if (user.role === "admin") {
    return (
      <AdminDashboard
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  // Student accounts see the Student Portal.
  return (
    <div className="app-layout">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="small-brand-icon">
            <Lightbulb size={24} />
          </div>

          <div>
            <h2>Suggestion Box</h2>
            <span>Student Portal</span>
          </div>

          <button
            className="close-menu"
            onClick={() => setMobileMenu(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">MENU</div>

        <button
          className={`nav-item ${page === "dashboard" ? "selected" : ""}`}
          onClick={() => {
            setPage("dashboard");
            setMobileMenu(false);
          }}
        >
          <LayoutDashboard size={19} /> Dashboard
        </button>

        <button
          className={`nav-item ${page === "submit" ? "selected" : ""}`}
          onClick={() => {
            setPage("submit");
            setMobileMenu(false);
          }}
        >
          <PlusCircle size={19} /> Submit Suggestion
        </button>

        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="avatar">
              {user.full_name?.charAt(0).toUpperCase()}
            </div>

            <div className="user-info">
              <strong>{user.full_name}</strong>
              <span>Student</span>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Menu size={23} />
          </button>

          <div>
            <h2>
              {page === "dashboard" ? "Dashboard" : "Submit Suggestion"}
            </h2>
            <p>Welcome back, {user.full_name}!</p>
          </div>

          <div className="topbar-user">
            <div className="avatar">{user.full_name?.charAt(0)}</div>
          </div>
        </header>

        <div className="content-area">
          {message && <div className="alert success">{message}</div>}
          {error && <div className="alert error">{error}</div>}

          {page === "dashboard" ? (
            <>
              <section className="welcome-banner">
                <div>
                  <span className="banner-tag">STUDENT COMMUNITY</span>
                  <h1>Make Your Voice Heard.</h1>

                  <p>
                    Share your ideas and help us create a better campus
                    experience for everyone.
                  </p>

                  <button
                    className="banner-button"
                    onClick={() => {
                      setPage("submit");
                      showMessage("");
                    }}
                  >
                    <PlusCircle size={18} /> Share a Suggestion
                  </button>
                </div>

                <div className="banner-art">
                  <Lightbulb size={110} strokeWidth={1.2} />
                </div>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Lightbulb />
                  </div>
                  <span>Total Suggestions</span>
                  <h2>{suggestions.length}</h2>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blue">
                    <PlusCircle />
                  </div>
                  <span>Pending Suggestions</span>
                  <h2>
                    {suggestions.filter(s => s.status === "pending").length}
                  </h2>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <GraduationCap />
                  </div>
                  <span>Categories</span>
                  <h2>{categories.length}</h2>
                </div>
              </section>

              <section className="section-heading">
                <div>
                  <h2>Recent Suggestions</h2>
                  <p>Ideas shared by the student community</p>
                </div>

                <button
                  className="refresh-button"
                  onClick={loadDashboard}
                >
                  <RefreshCw size={17} /> Refresh
                </button>
              </section>

              <section className="suggestion-list">
                {suggestions.length === 0 ? (
                  <div className="empty-state">
                    <Lightbulb size={45} />
                    <h3>No suggestions yet</h3>
                    <p>Be the first student to share an idea!</p>
                  </div>
                ) : (
                  suggestions.map((item) => {
                    const category = categories.find(
                      c => c.id === item.category_id
                    );

                    return (
                      <article className="suggestion-card" key={item.id}>
                        <div className="suggestion-top">
                          <span className="category-tag">
                            {category?.name || "General"}
                          </span>

                          <span className={`status-tag ${item.status}`}>
                            {item.status}
                          </span>
                        </div>

                        <h3>{item.title}</h3>
                        <p>{item.description}</p>

                        <div className="suggestion-footer">
                          <span>
                            {item.is_anonymous
                              ? "Anonymous Student"
                              : "Student"}
                          </span>

                          <button
                            className="vote-button"
                            onClick={() => handleVote(item.id)}
                          >
                            <ThumbsUp size={17} /> Vote
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </section>
            </>
          ) : (
            <section className="form-card">
              <div className="form-heading">
                <div className="form-icon">
                  <Lightbulb size={27} />
                </div>

                <div>
                  <h2>Share Your Suggestion</h2>
                  <p>Your ideas can make a real difference.</p>
                </div>
              </div>

              <form onSubmit={handleSuggestion}>
                <div className="input-group">
                  <label>Suggestion Title</label>
                  <input
                    className="form-input"
                    required
                    minLength={5}
                    maxLength={200}
                    placeholder="Enter a short title"
                    value={suggestionData.title}
                    onChange={(e) =>
                      setSuggestionData({
                        ...suggestionData,
                        title: e.target.value
                      })
                    }
                  />
                </div>

                <div className="input-group">
                  <label>Description</label>
                  <textarea
                    className="form-input"
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={6}
                    placeholder="Explain your suggestion in detail..."
                    value={suggestionData.description}
                    onChange={(e) =>
                      setSuggestionData({
                        ...suggestionData,
                        description: e.target.value
                      })
                    }
                  />
                </div>

                <div className="input-group">
                  <label>Choose Category</label>
                  <select
                    className="form-input"
                    required
                    value={suggestionData.category_id}
                    onChange={(e) =>
                      setSuggestionData({
                        ...suggestionData,
                        category_id: e.target.value
                      })
                    }
                  >
                    <option value="">Select a category</option>

                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="anonymous-option">
                  <input
                    type="checkbox"
                    checked={suggestionData.is_anonymous}
                    onChange={(e) =>
                      setSuggestionData({
                        ...suggestionData,
                        is_anonymous: e.target.checked
                      })
                    }
                  />
                  Submit this suggestion anonymously
                </label>

                <div className="form-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={() => setPage("dashboard")}
                  >
                    Cancel
                  </button>

                  <button
                    className="primary-button"
                    disabled={loading}
                  >
                    {loading ? "Submitting..." : "Submit Suggestion"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
