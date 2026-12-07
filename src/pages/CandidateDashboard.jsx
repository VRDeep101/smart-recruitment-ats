
import { useState } from "react";
import { Link } from "react-router-dom";
import "./CandidateDashboard.css";

const applicationStages = [
  "Applied",
  "Screening",
  "Interview",
  "Selected",
  "Offered",
];

const getStatusIndex = (status) =>
  applicationStages.indexOf(status);

const initialApplications = [
  {
    company: "ABC Technologies",
    role: "Frontend Developer",
    date: "02 Dec 2026",
    status: "Screening",
    initial: "A",
  },
  {
    company: "XYZ Solutions",
    role: "Java Developer",
    date: "01 Dec 2026",
    status: "Interview",
    initial: "X",
  },
  {
    company: "Tech Solutions",
    role: "Web Developer",
    date: "29 Nov 2026",
    status: "Applied",
    initial: "T",
  },
];

const jobs = [
  {
    company: "Nova Technologies",
    role: "Frontend Developer",
    type: "Full Time",
    location: "Chennai",
    skills: "React · JavaScript",
    initial: "N",
    description:
      "Build responsive and user-friendly web applications using modern frontend technologies.",
  },
  {
    company: "CodeSphere",
    role: "Java Developer",
    type: "Full Time",
    location: "Hybrid",
    skills: "Java · SQL",
    initial: "C",
    description:
      "Develop and maintain Java applications and work with database technologies.",
  },
  {
    company: "Pixel Studio",
    role: "UI/UX Designer",
    type: "Internship",
    location: "Remote",
    skills: "Figma · UI Design",
    initial: "P",
    description:
      "Create engaging user interfaces and design user-friendly digital experiences.",
  },
];

const interviews = [
  {
    company: "XYZ Solutions",
    role: "Java Developer",
    date: "10 Dec 2026",
    time: "10:00 AM",
    type: "Technical Interview",
  },
  {
    company: "ABC Technologies",
    role: "Frontend Developer",
    date: "12 Dec 2026",
    time: "02:00 PM",
    type: "HR Interview",
  },
];

function CandidateDashboard() {
  const getSavedUser = () => {
    try {
      return JSON.parse(
        localStorage.getItem("talentflowUser") || "{}"
      );
    } catch {
      return {};
    }
  };

  const savedUser = getSavedUser();

  // PROFILE STATES
  const [name, setName] = useState(savedUser.name || "Candidate");
  const [email, setEmail] = useState(savedUser.email || "");
  const [skills, setSkills] = useState(
    savedUser.skills || "Java, React, HTML, CSS"
  );
  const [isEditing, setIsEditing] = useState(false);

  // APPLICATION STATES
  const [applicationList, setApplicationList] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("talentflowApplications") || "null"
      );

      return Array.isArray(saved)
        ? saved
        : initialApplications;
    } catch {
      return initialApplications;
    }
  });

  // POPUP STATES
  const [selectedJob, setSelectedJob] = useState(null);
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);

  // NOTIFICATION STATE
  const [showNotifications, setShowNotifications] = useState(false);

  // JOB SEARCH
  const [searchTerm, setSearchTerm] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("All");

  // APPLICATION HISTORY SEARCH
  const [applicationSearch, setApplicationSearch] = useState("");
  const [applicationStatusFilter, setApplicationStatusFilter] =
    useState("All");

  // FILTER JOBS
  const filteredJobs = jobs.filter((job) => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      job.role.toLowerCase().includes(search) ||
      job.company.toLowerCase().includes(search);

    const matchesType =
      jobTypeFilter === "All" || job.type === jobTypeFilter;

    return matchesSearch && matchesType;
  });

  // FILTER APPLICATION HISTORY
  const filteredApplications = applicationList.filter((item) => {
    const search = applicationSearch.trim().toLowerCase();

    const matchesSearch =
      item.company.toLowerCase().includes(search) ||
      item.role.toLowerCase().includes(search);

    const matchesStatus =
      applicationStatusFilter === "All" ||
      item.status === applicationStatusFilter;

    return matchesSearch && matchesStatus;
  });

  // STATISTICS
  const activeApplications = applicationList.filter((item) =>
    ["Applied", "Screening", "Interview"].includes(item.status)
  ).length;

  const offerCount = applicationList.filter(
    (item) => item.status === "Offered"
  ).length;

  const interviewCount = interviews.length;

  // SAVE PROFILE
  const handleSave = (e) => {
    e.preventDefault();

    if (!name.trim() || !email.trim()) {
      alert("Please enter your name and email.");
      return;
    }

    const updatedUser = {
      ...getSavedUser(),
      name: name.trim(),
      email: email.trim(),
      skills: skills.trim(),
      role: "Candidate",
    };

    localStorage.setItem(
      "talentflowUser",
      JSON.stringify(updatedUser)
    );

    setName(updatedUser.name);
    setEmail(updatedUser.email);
    setSkills(updatedUser.skills);
    setIsEditing(false);

    alert("Profile updated successfully!");
  };

  // CANCEL PROFILE EDITING
  const handleCancel = () => {
    const currentUser = getSavedUser();

    setName(currentUser.name || "Candidate");
    setEmail(currentUser.email || "");
    setSkills(currentUser.skills || "Java, React, HTML, CSS");
    setIsEditing(false);
  };

  // APPLY FOR JOB
  const handleApply = (job) => {
    const alreadyApplied = applicationList.some(
      (application) =>
        application.role === job.role &&
        application.company === job.company
    );

    if (alreadyApplied) {
      alert("You have already applied for this job.");
      return;
    }

    const newApplication = {
      company: job.company,
      role: job.role,
      date: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: "Applied",
      initial: job.initial,
    };

    const updatedApplications = [
      newApplication,
      ...applicationList,
    ];

    setApplicationList(updatedApplications);

    localStorage.setItem(
      "talentflowApplications",
      JSON.stringify(updatedApplications)
    );

    setSelectedJob(null);
    alert("Application submitted successfully!");
  };

  // NOTIFICATION CLICK
  const handleNotificationClick = (interview) => {
    setSelectedInterview(interview);
    setShowNotifications(false);
  };

  // APPLICATION PROGRESS
  const renderProgress = (status) => {
    const statusIndex = getStatusIndex(status);

    return (
      <div className="application-progress">
        {applicationStages.map((stage, index) => (
          <span
            key={stage}
            title={stage}
            className={`progress-step ${
              statusIndex >= 0 && index <= statusIndex
                ? "completed"
                : ""
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="candidate-layout">

      {/* SIDEBAR */}
      <aside className="candidate-sidebar">
        <div className="candidate-brand">
          <span className="brand-icon">T</span>
          <span>TalentFlow</span>
        </div>

        <p className="sidebar-heading">MAIN MENU</p>

        <nav className="candidate-nav">
          <a href="#dashboard" className="nav-item selected">
            <span>▦</span> Dashboard
          </a>

          <a href="#jobs" className="nav-item">
            <span>⌕</span> Browse Jobs
          </a>

          <a href="#application-history" className="nav-item">
            <span>▤</span> My Applications
          </a>

          <a href="#interviews" className="nav-item">
            <span>◷</span> Interviews
          </a>

          <a href="#profile" className="nav-item">
            <span>◎</span> My Profile
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-support">
            <div className="support-icon">✦</div>
            <h4>Career Support</h4>
            <p>Need help with your job search?</p>
            <a href="#profile">Get assistance →</a>
          </div>

          <Link to="/login" className="nav-item logout-link">
            <span>↪</span> Logout
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="candidate-main" id="dashboard">

        {/* HEADER */}
        <header className="candidate-header">
          <div>
            <p className="header-label">
              SMART RECRUITMENT PLATFORM
            </p>

            <h1>Candidate Dashboard</h1>

            <p className="header-subtitle">
              Welcome back! Let's move your career forward.
            </p>
          </div>

          <div className="header-profile">
            <button
              className="notification-button"
              aria-label="Notifications"
              type="button"
              aria-expanded={showNotifications}
              onClick={() =>
                setShowNotifications((previous) => !previous)
              }
            >
              ♧
              <span></span>
            </button>

            {showNotifications && (
              <div className="notification-panel">
                <div className="notification-panel-header">
                  <h3>Notifications</h3>

                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    aria-label="Close notifications"
                  >
                    ×
                  </button>
                </div>

                {interviews.length > 0 ? (
                  interviews.map((interview) => (
                    <button
                      type="button"
                      className="notification-item"
                      key={interview.company + interview.role}
                      onClick={() =>
                        handleNotificationClick(interview)
                      }
                    >
                      <span className="notification-icon">◷</span>

                      <span>
                        <strong>Upcoming Interview</strong>
                        <small>
                          {interview.company} · {interview.role}
                        </small>
                        <small>
                          {interview.date} at {interview.time}
                        </small>
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="notification-empty">
                    No upcoming interviews.
                  </p>
                )}
              </div>
            )}

            <div className="profile-avatar">
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="profile-name">
              <strong>{name}</strong>
              <small>Candidate</small>
            </div>
          </div>
        </header>

        {/* WELCOME BANNER */}
        <section className="candidate-welcome">
          <div className="welcome-content">
            <span className="welcome-label">
              YOUR NEXT CHAPTER
            </span>

            <h2>
              Discover opportunities.
              <br />
              Create your future.
            </h2>

            <p>
              Your skills deserve the right opportunity.
              Explore jobs and track your career progress.
            </p>

            <a href="#jobs" className="welcome-button">
              Explore Jobs <span>→</span>
            </a>
          </div>

          <div className="welcome-decoration">
            <div className="decoration-circle">
              <div className="decoration-inner">TF</div>
            </div>

            <span className="decoration-star star-one">✦</span>
            <span className="decoration-star star-two">✧</span>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="candidate-section">
          <div className="candidate-section-title">
            <div>
              <h2>Your Activity</h2>
              <p>Track your recruitment journey</p>
            </div>

            <span className="activity-tag">OVERVIEW</span>
          </div>

          <div className="candidate-stats">
            <div className="candidate-stat-card">
              <div className="stat-card-top">
                <span className="stat-symbol purple-symbol">▤</span>
                <span className="stat-caption">TOTAL</span>
              </div>
              <h3>{String(applicationList.length).padStart(2, "0")}</h3>
              <p>Applied Jobs</p>
            </div>

            <div className="candidate-stat-card">
              <div className="stat-card-top">
                <span className="stat-symbol blue-symbol">◷</span>
                <span className="stat-caption">ACTIVE</span>
              </div>
              <h3>{String(activeApplications).padStart(2, "0")}</h3>
              <p>In Progress</p>
            </div>

            <div className="candidate-stat-card">
              <div className="stat-card-top">
                <span className="stat-symbol orange-symbol">▣</span>
                <span className="stat-caption">UPCOMING</span>
              </div>
              <h3>{String(interviewCount).padStart(2, "0")}</h3>
              <p>Interviews</p>
            </div>

            <div className="candidate-stat-card">
              <div className="stat-card-top">
                <span className="stat-symbol green-symbol">✧</span>
                <span className="stat-caption">RECEIVED</span>
              </div>
              <h3>{String(offerCount).padStart(2, "0")}</h3>
              <p>Offers</p>
            </div>
          </div>
        </section>

        {/* RECENT APPLICATIONS AND PROFILE */}
        <section className="candidate-columns">

          {/* RECENT APPLICATIONS */}
          <div
            className="candidate-panel applications-panel"
            id="applications"
          >
            <div className="panel-title">
              <div>
                <h2>Recent Applications</h2>
                <p>Keep track of your latest applications</p>
              </div>

              <a href="#application-history">View all →</a>
            </div>

            <div className="application-table">
              <div className="application-table-header">
                <span>JOB DETAILS</span>
                <span>DATE</span>
                <span>STATUS</span>
              </div>

              {applicationList.length > 0 ? (
                applicationList.slice(0, 3).map((item, index) => {
                  const statusIndex = getStatusIndex(item.status);

                  return (
                    <div
                      className="application-table-row"
                      key={item.role + item.company + index}
                    >
                      <div className="application-company">
                        <div className="company-avatar">
                          {item.initial || item.company.charAt(0)}
                        </div>

                        <div>
                          <strong>{item.role}</strong>
                          <small>{item.company}</small>
                        </div>
                      </div>

                      <span className="application-date">
                        {item.date}
                      </span>

                      <div className="application-status">
                        <span
                          className={`status-badge ${
                            item.status.toLowerCase()
                          }`}
                        >
                          {item.status}
                        </span>

                        {renderProgress(item.status)}

                        <small className="progress-caption">
                          {statusIndex >= 0
                            ? `${statusIndex + 1} of 5 stages`
                            : "Status unavailable"}
                        </small>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="no-jobs-message">
                  <h3>No applications yet</h3>
                  <p>Apply for jobs to see your progress here.</p>
                </div>
              )}
            </div>
          </div>

          {/* PROFILE */}
          <div
            className="candidate-panel profile-progress"
            id="profile"
          >
            <div className="panel-title">
              <div>
                <h2>My Profile</h2>
                <p>Manage your professional details</p>
              </div>
            </div>

            {isEditing ? (
              <form
                onSubmit={handleSave}
                className="profile-edit-form"
              >
                <label htmlFor="candidate-name">Full Name</label>
                <input
                  id="candidate-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />

                <label htmlFor="candidate-email">Email Address</label>
                <input
                  id="candidate-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                />

                <label htmlFor="candidate-skills">Skills</label>
                <textarea
                  id="candidate-skills"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="Enter your skills"
                  rows="3"
                />

                <button
                  type="submit"
                  className="complete-profile-button"
                >
                  Save Profile
                </button>

                <button
                  type="button"
                  className="profile-cancel-button"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <>
                <div className="profile-progress-circle">
                  <div className="progress-center">
                    <strong>75%</strong>
                    <small>Completed</small>
                  </div>
                </div>

                <div className="profile-details">
                  <p><strong>Name:</strong> {name}</p>
                  <p><strong>Email:</strong> {email}</p>
                  <p><strong>Skills:</strong> {skills}</p>
                </div>

                <button
                  type="button"
                  className="complete-profile-button"
                  onClick={() => setIsEditing(true)}
                >
                  Edit Profile →
                </button>
              </>
            )}
          </div>
        </section>

        {/* APPLICATION JOURNEY - REDESIGNED */}
        <section
          className="candidate-panel application-history-panel"
          id="application-history"
        >
          <div className="application-history-heading">
            <div>
              <span className="history-eyebrow">
                YOUR CAREER JOURNEY
              </span>
              <h2>Application Journey</h2>
              <p>
                Every application, every opportunity, all in one place.
              </p>
            </div>

            <div className="history-total">
              <strong>{applicationList.length}</strong>
              <span>Total Applications</span>
            </div>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="history-toolbar">
            <div className="history-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search company or job role..."
                value={applicationSearch}
                onChange={(e) =>
                  setApplicationSearch(e.target.value)
                }
                aria-label="Search applications"
              />
            </div>

            <select
              className="history-filter"
              value={applicationStatusFilter}
              onChange={(e) =>
                setApplicationStatusFilter(e.target.value)
              }
              aria-label="Filter applications by status"
            >
              <option value="All">All Statuses</option>
              {applicationStages.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>

          {/* APPLICATION CARDS */}
          <div className="application-history-list">
            {filteredApplications.length > 0 ? (
              filteredApplications.map((item, index) => {
                const statusIndex = getStatusIndex(item.status);

                return (
                  <article
                    className="history-card"
                    key={item.company + item.role + index}
                  >
                    <div className="history-card-top">
                      <div className="history-company">
                        <div className="history-company-avatar">
                          {item.initial || item.company.charAt(0)}
                        </div>

                        <div>
                          <h3>{item.role}</h3>
                          <p>{item.company}</p>
                        </div>
                      </div>

                      <span
                        className={`status-badge ${
                          item.status.toLowerCase()
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="history-card-meta">
                      <span>
                        <strong>Applied on:</strong> {item.date}
                      </span>

                      <span>
                        <strong>Progress:</strong>{" "}
                        {statusIndex >= 0
                          ? `${statusIndex + 1} / 5 stages`
                          : "Unavailable"}
                      </span>
                    </div>

                    <div className="history-timeline">
                      {applicationStages.map((stage, stageIndex) => (
                        <div
                          className="history-stage"
                          key={stage}
                        >
                          <div
                            className={`history-stage-dot ${
                              statusIndex >= 0 &&
                              stageIndex <= statusIndex
                                ? "reached"
                                : ""
                            }`}
                          >
                            {statusIndex >= 0 &&
                            stageIndex <= statusIndex
                              ? "✓"
                              : stageIndex + 1}
                          </div>

                          <span
                            className={
                              statusIndex >= stageIndex
                                ? "stage-reached"
                                : ""
                            }
                          >
                            {stage}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="history-card-footer">
                      <span className="history-reference">
                        APPLICATION #{String(index + 1).padStart(3, "0")}
                      </span>

                      <button
                        type="button"
                        className="history-details-button"
                        onClick={() => setSelectedApplication(item)}
                      >
                        View Details <span>→</span>
                      </button>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="history-empty">
                <div className="history-empty-icon">▤</div>
                <h3>No applications found</h3>
                <p>
                  Try a different search term or select another status.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* INTERVIEWS */}
        <section
          className="candidate-panel recommended-jobs"
          id="interviews"
        >
          <div className="panel-title">
            <div>
              <h2>Upcoming Interviews</h2>
              <p>Stay updated with your interview schedule</p>
            </div>

            <span className="recommended-label">◷ SCHEDULE</span>
          </div>

          <div className="recommended-grid">
            {interviews.map((interview) => (
              <div
                className="recommended-card"
                key={interview.company + interview.role}
              >
                <div className="job-card-top">
                  <div className="job-company-avatar">
                    {interview.company.charAt(0)}
                  </div>

                  <span className="job-type">
                    {interview.type}
                  </span>
                </div>

                <h3>{interview.role}</h3>
                <p className="job-company-name">
                  {interview.company}
                </p>

                <div className="job-information">
                  <span>◷ {interview.date}</span>
                  <span>{interview.time}</span>
                </div>

                <button
                  type="button"
                  className="job-view-link"
                  onClick={() => setSelectedInterview(interview)}
                >
                  View Details →
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* RECOMMENDED JOBS */}
        <section
          className="candidate-panel recommended-jobs"
          id="jobs"
        >
          <div className="panel-title">
            <div>
              <h2>Recommended Opportunities</h2>
              <p>
                Explore opportunities that match your interests
              </p>
            </div>

            <span className="recommended-label">✦ FOR YOU</span>
          </div>

          {/* JOB SEARCH */}
          <div className="job-search-filter">
            <div className="job-search-box">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search by job title or company..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search jobs"
              />
            </div>

            <select
              value={jobTypeFilter}
              onChange={(e) => setJobTypeFilter(e.target.value)}
              aria-label="Filter jobs by type"
            >
              <option value="All">All Job Types</option>
              <option value="Full Time">Full Time</option>
              <option value="Internship">Internship</option>
            </select>
          </div>

          {/* JOB CARDS */}
          <div className="recommended-grid">
            {filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (
                <div
                  className="recommended-card"
                  key={job.company + job.role}
                >
                  <div className="job-card-top">
                    <div className="job-company-avatar">
                      {job.initial}
                    </div>

                    <span className="job-type">{job.type}</span>
                  </div>

                  <h3>{job.role}</h3>
                  <p className="job-company-name">{job.company}</p>

                  <div className="job-information">
                    <span>⌖ {job.location}</span>
                    <span>{job.skills}</span>
                  </div>

                  <button
                    type="button"
                    className="job-view-link"
                    onClick={() => setSelectedJob(job)}
                  >
                    View Opportunity →
                  </button>
                </div>
              ))
            ) : (
              <div className="no-jobs-message">
                <h3>No jobs found</h3>
                <p>
                  Try another job title, company, or job type.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* JOB DETAILS POPUP */}
        {selectedJob && (
          <div
            className="job-modal-overlay"
            onClick={() => setSelectedJob(null)}
          >
            <div
              className="job-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="job-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="job-modal-close"
                onClick={() => setSelectedJob(null)}
                aria-label="Close job details"
              >
                ×
              </button>

              <div className="job-company-avatar">
                {selectedJob.initial}
              </div>

              <p className="welcome-label">JOB OPPORTUNITY</p>
              <h2 id="job-modal-title">{selectedJob.role}</h2>
              <h3>{selectedJob.company}</h3>

              <div className="job-information">
                <span>{selectedJob.type}</span>
                <span>{selectedJob.location}</span>
              </div>

              <h4>Required Skills</h4>
              <p>{selectedJob.skills}</p>

              <h4>Job Description</h4>
              <p>{selectedJob.description}</p>

              <button
                type="button"
                className="complete-profile-button"
                onClick={() => handleApply(selectedJob)}
              >
                Apply for Job →
              </button>
            </div>
          </div>
        )}

        {/* APPLICATION DETAILS POPUP */}
        {selectedApplication && (
          <div
            className="job-modal-overlay"
            onClick={() => setSelectedApplication(null)}
          >
            <div
              className="job-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="application-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="job-modal-close"
                onClick={() => setSelectedApplication(null)}
                aria-label="Close application details"
              >
                ×
              </button>

              <div className="job-company-avatar">
                {selectedApplication.initial ||
                  selectedApplication.company.charAt(0)}
              </div>

              <p className="welcome-label">APPLICATION DETAILS</p>

              <h2 id="application-modal-title">
                {selectedApplication.role}
              </h2>

              <h3>{selectedApplication.company}</h3>

              <div className="interview-detail-list">
                <p>
                  <strong>Application Date</strong>
                  {selectedApplication.date}
                </p>

                <p>
                  <strong>Current Status</strong>
                  {selectedApplication.status}
                </p>

                <p>
                  <strong>Progress</strong>
                  {getStatusIndex(selectedApplication.status) >= 0
                    ? `${getStatusIndex(selectedApplication.status) + 1} of 5 stages`
                    : "Status unavailable"}
                </p>
              </div>

              <h4>Application Progress</h4>
              {renderProgress(selectedApplication.status)}

              <button
                type="button"
                className="complete-profile-button"
                onClick={() => setSelectedApplication(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        )}

        {/* INTERVIEW DETAILS POPUP */}
        {selectedInterview && (
          <div
            className="job-modal-overlay"
            onClick={() => setSelectedInterview(null)}
          >
            <div
              className="job-modal interview-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="interview-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="job-modal-close"
                onClick={() => setSelectedInterview(null)}
                aria-label="Close interview details"
              >
                ×
              </button>

              <div className="job-company-avatar">
                {selectedInterview.company.charAt(0)}
              </div>

              <p className="welcome-label">INTERVIEW SCHEDULE</p>

              <h2 id="interview-modal-title">
                {selectedInterview.role}
              </h2>

              <h3>{selectedInterview.company}</h3>

              <div className="interview-detail-list">
                <p>
                  <strong>Interview Type</strong>
                  {selectedInterview.type}
                </p>

                <p>
                  <strong>Date</strong>
                  {selectedInterview.date}
                </p>

                <p>
                  <strong>Time</strong>
                  {selectedInterview.time}
                </p>

                <p>
                  <strong>Meeting Link</strong>
                  Will be shared by the recruiter.
                </p>
              </div>

              <button
                type="button"
                className="complete-profile-button"
                onClick={() => setSelectedInterview(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        )}

        {/* FOOTER */}
        <footer className="candidate-footer">
          © 2026 TalentFlow · Smart Recruitment Platform
        </footer>
      </main>
    </div>
  );
}

export default CandidateDashboard;
