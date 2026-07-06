import { useState, useEffect, useMemo } from 'react'

const API_BASE = 'http://127.0.0.1:5000/api';

function App() {
  const [activeTab, setActiveTab] = useState('directory');
  const [students, setStudents] = useState([]);
  const [challenges, setChallenges] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formCGPA, setFormCGPA] = useState('');
  const [formRole, setFormRole] = useState('Backend Intern');
  const [formID, setFormID] = useState('');
  const [formProjects, setFormProjects] = useState('');
  const [formSkills, setFormSkills] = useState('');

  // Toast Helper
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch all students
  const fetchStudents = async (searchVal = '') => {
    try {
      setLoading(true);
      const url = searchVal
        ? `${API_BASE}/students/search?name=${encodeURIComponent(searchVal)}`
        : `${API_BASE}/students`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch students');
      const data = await res.json();
      setStudents(data);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Fetch challenges details
  const fetchChallenges = async () => {
    try {
      const res = await fetch(`${API_BASE}/challenges`);
      if (!res.ok) throw new Error('Failed to fetch challenges data');
      const data = await res.json();
      setChallenges(data);
    } catch (err) {
      console.error(err);
    }
  };

  // Initial loads
  useEffect(() => {
    fetchStudents();
    fetchChallenges();
  }, []);

  // Handle Search Input Change
  const handleSearch = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    fetchStudents(val);
  };

  // Delete Student
  const handleDelete = async (studentId) => {
    if (!window.confirm(`Are you sure you want to remove student ID: ${studentId}?`)) return;
    try {
      const res = await fetch(`${API_BASE}/students/${studentId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete student');

      showToast(data.message || 'Student removed successfully');
      fetchStudents(searchQuery);
      fetchChallenges();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  // Dynamic Skill Deduplication Visual Check
  const skillDeduplicationReport = useMemo(() => {
    if (!formSkills.trim()) return null;
    const rawSkills = formSkills.split(',').map(s => s.trim()).filter(Boolean);
    const uniqueSkills = [...new Set(rawSkills)];

    // Find duplicates
    const seen = new Set();
    const duplicates = [];
    rawSkills.forEach(s => {
      if (seen.has(s.toLowerCase())) {
        if (!duplicates.includes(s)) {
          duplicates.push(s);
        }
      } else {
        seen.add(s.toLowerCase());
      }
    });

    return {
      originalCount: rawSkills.length,
      uniqueCount: uniqueSkills.length,
      duplicates,
      uniqueSkills
    };
  }, [formSkills]);

  // Handle Form Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formName || !formCGPA || !formRole || !formID) {
      showToast('Please fill out all required fields.', 'danger');
      return;
    }

    const cgpaNum = parseFloat(formCGPA);
    if (isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      showToast('CGPA must be a valid number between 0 and 10.', 'danger');
      return;
    }

    // Split projects and skills
    const projectsList = formProjects.split(',').map(p => p.trim()).filter(Boolean);
    const skillsList = formSkills.split(',').map(s => s.trim()).filter(Boolean);

    try {
      const res = await fetch(`${API_BASE}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName,
          cgpa: cgpaNum,
          role: formRole,
          student_id: formID,
          projects: projectsList,
          skills: skillsList
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add student');

      showToast(`Student ${data.name} added successfully!`);

      // Reset Form
      setFormName('');
      setFormCGPA('');
      setFormRole('Backend Intern');
      setFormID('');
      setFormProjects('');
      setFormSkills('');

      // Refresh Data & Switch to Directory
      fetchStudents();
      fetchChallenges();
      setActiveTab('directory');
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  // Convert raw json-like database object to highlight HTML syntax
  const highlightJSON = (obj) => {
    if (!obj) return '';
    const jsonStr = JSON.stringify(obj, null, 2);
    // Escape HTML tags
    const escaped = jsonStr
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    return escaped.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        let cls = 'json-number';
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = 'json-key';
            return `<span class="${cls}">${match.replace(':', '')}</span>:`;
          } else {
            cls = 'json-string';
          }
        } else if (/true|false/.test(match)) {
          cls = 'json-boolean';
        } else if (/null/.test(match)) {
          cls = 'json-null';
        }
        return `<span class="${cls}">${match}</span>`;
      }
    );
  };

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toast && (
        <div id="toast-notification" className={`toast ${toast.type}`}>
          <span>{toast.type === 'success' ? '✓' : '✗'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <header className="app-header">
        <div className="logo-section">
          <div className="logo-icon">A</div>
          <div>
            <h1 className="logo-text">WinVictor</h1>
            <p className="logo-subtitle">Intern Manager</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="tabs-nav" id="navigation-tabs">
          <button
            id="tab-btn-directory"
            className={`tab-btn ${activeTab === 'directory' ? 'active' : ''}`}
            onClick={() => setActiveTab('directory')}
          >
            📂 Directory
          </button>
          <button
            id="tab-btn-add"
            className={`tab-btn ${activeTab === 'add' ? 'active' : ''}`}
            onClick={() => setActiveTab('add')}
          >
            ➕ Add Intern
          </button>
          <button
            id="tab-btn-challenges"
            className={`tab-btn ${activeTab === 'challenges' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('challenges');
              fetchChallenges(); // Fetch latest analytics
            }}
          >
            🏆 Analytics & Challenges
          </button>
        </nav>

        <div className="status-badge" id="backend-status">
          <div className="status-dot"></div>
          <span>Active Session</span>
        </div>
      </header>

      {/* Stats Overview */}
      {challenges && (
        <section className="stats-grid" id="stats-overview">
          <div className="stat-card">
            <div className="stat-icon-wrapper primary">👥</div>
            <div className="stat-info">
              <h3>Total Interns</h3>
              <div className="stat-value">{challenges.challenge1_count}</div>
              <p className="stat-subtext">Registered profiles</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrapper gold">👑</div>
            <div className="stat-info">
              <h3>Active Topper</h3>
              <div className="stat-value" style={{ fontSize: '1.2rem', marginTop: '0.25rem' }}>
                {challenges.challenge2_topper ? challenges.challenge2_topper.name : 'N/A'}
              </div>
              <p className="stat-subtext">
                CGPA: {challenges.challenge2_topper ? challenges.challenge2_topper.cgpa : 'N/A'}
              </p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrapper success">💡</div>
            <div className="stat-info">
              <h3>Unique Skills</h3>
              <div className="stat-value">{challenges.challenge3_unique_skills.length}</div>
              <p className="stat-subtext">Across all profiles</p>
            </div>
          </div>
        </section>
      )}

      {/* Active Tab View */}
      <main className="workspace-layout">

        {/* DIRECTORY VIEW */}
        {activeTab === 'directory' && (
          <div className="workspace-full glass-panel">
            <div className="directory-actions">
              <h2 className="panel-title">📂 Student Placement Directory</h2>
              <div className="search-container">
                <span className="search-icon">🔍</span>
                <input
                  id="search-input-name"
                  type="text"
                  className="search-input"
                  placeholder="Search interns by name (e.g. Alice)..."
                  value={searchQuery}
                  onChange={handleSearch}
                />
              </div>
            </div>

            {loading ? (
              <div className="text-center py-8">
                <p className="text-secondary">Loading directory...</p>
              </div>
            ) : students.length > 0 ? (
              <div className="cards-grid" id="students-directory-grid">
                {students.map((student) => (
                  <article key={student.student_id} className="intern-card">
                    <div className="intern-card-header">
                      <div className="intern-meta">
                        <h3 className="intern-name">{student.name}</h3>
                        <span className="intern-role">{student.role}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="intern-id-badge" title="Immutable Tuple ID">
                          ({student.student_id})
                        </span>
                        <button
                          className="delete-btn"
                          onClick={() => handleDelete(student.student_id)}
                          title="Delete profile"
                          aria-label={`Remove ${student.name}`}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>

                    <div className="cgpa-gauge">
                      <div className={`cgpa-circle ${student.cgpa >= 8.5 ? 'high' : student.cgpa >= 7 ? 'medium' : 'low'}`}>
                        {student.cgpa}
                      </div>
                      <div className="cgpa-label">
                        Placement Score<br />
                        <span className="cgpa-value">CGPA Scale</span>
                      </div>
                    </div>

                    <div className="card-section">
                      <span className="section-label">Projects</span>
                      <div className="projects-list">
                        {student.projects.length > 0 ? (
                          student.projects.map((proj, idx) => (
                            <div key={idx} className="project-item">
                              <span className="project-bullet">▹</span>
                              <span>{proj}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-muted" style={{ fontSize: '0.85rem' }}>No projects listed</span>
                        )}
                      </div>
                    </div>

                    <div className="card-section">
                      <span className="section-label">Skills Set</span>
                      <div className="skills-tags">
                        {student.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className={`skill-tag ${skill.toLowerCase() === 'python' ? 'python-highlight' : ''}`}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="card-footer">
                      <span className="section-label">Eligibility Status</span>
                      <div className={`eligibility-indicator ${student.eligible ? 'eligible' : 'ineligible'}`}>
                        {student.eligible ? (
                          <><span>●</span> Ready for Placement</>
                        ) : (
                          <>
                            <span>●</span> Ineligible
                            <span className="reason-tooltip">
                              {student.cgpa < 7 && !student.skills.map(s => s.toLowerCase()).includes('python')
                                ? ' (CGPA < 7 & No Python)'
                                : student.cgpa < 7
                                  ? ' (CGPA < 7)'
                                  : ' (No Python skill)'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span className="empty-icon">📭</span>
                <h3>No interns found</h3>
                <p className="text-secondary">Try updating your search query or add a new intern profile.</p>
              </div>
            )}
          </div>
        )}

        {/* ADD INTERN VIEW */}
        {activeTab === 'add' && (
          <>
            <div className="glass-panel">
              <h2 className="panel-title">➕ Add Student Profile</h2>
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="form-group">
                  <label className="form-label">Student ID (Immutable Key) *</label>
                  <input
                    id="input-student-id"
                    type="text"
                    className="form-input"
                    placeholder="e.g. STU005"
                    required
                    value={formID}
                    onChange={(e) => setFormID(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    id="input-name"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Bruce Wayne"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">CGPA (out of 10.0) *</label>
                  <input
                    id="input-cgpa"
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    className="form-input"
                    placeholder="e.g. 8.2"
                    required
                    value={formCGPA}
                    onChange={(e) => setFormCGPA(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Job Role *</label>
                  <select
                    id="select-role"
                    className="form-input"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                  >
                    <option value="Backend Intern">Backend Intern</option>
                    <option value="Frontend Intern">Frontend Intern</option>
                    <option value="Fullstack Intern">Fullstack Intern</option>
                    <option value="Data Analyst Intern">Data Analyst Intern</option>
                    <option value="ML/AI Intern">ML/AI Intern</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Projects (Comma-separated)</label>
                  <input
                    id="input-projects"
                    type="text"
                    className="form-input"
                    placeholder="e.g. E-commerce App, API Server"
                    value={formProjects}
                    onChange={(e) => setFormProjects(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Skills (Comma-separated)</label>
                  <input
                    id="input-skills"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Python, SQL, Python, Git"
                    value={formSkills}
                    onChange={(e) => setFormSkills(e.target.value)}
                  />

                  {/* Real-time skill duplication check */}
                  {skillDeduplicationReport && (
                    <div className="skills-feedback">
                      <strong>💡 Set Deduplication (Real-Time):</strong>
                      <div>
                        Total Entered: {skillDeduplicationReport.originalCount} | Unique Saved: {skillDeduplicationReport.uniqueCount}
                      </div>
                      {skillDeduplicationReport.duplicates.length > 0 && (
                        <div className="skills-diff">
                          <span className="text-muted">Removed Duplicates:</span>
                          {skillDeduplicationReport.duplicates.map((d, i) => (
                            <span key={i} className="skill-removed-tag">{d}</span>
                          ))}
                        </div>
                      )}
                      <div className="skills-diff">
                        <span>Unique Skills Set:</span>
                        {skillDeduplicationReport.uniqueSkills.map((k, i) => (
                          <span key={i} className="skill-kept-tag">{k}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button id="btn-submit-student" type="submit" className="btn-primary">
                  Save Student Profile
                </button>
              </form>
            </div>

            <div className="glass-panel" style={{ justifyContent: 'center' }}>
              <h3 className="panel-title">Placement Rules</h3>
              <p className="text-secondary" style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
                At WinVictor, students are marked eligible for placement training if and only if:
              </p>
              <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.6' }}>
                <li style={{ color: 'var(--accent-success)', fontWeight: '600' }}>CGPA is 7.0 or higher.</li>
                <li style={{ color: 'var(--accent-primary)', fontWeight: '600' }}>Must possess the "Python" skill.</li>
              </ul>
              <p className="text-muted" style={{ fontSize: '0.8rem', marginTop: '1rem' }}>
                Note: In accordance with python system specifications, student IDs are cast as immutable Tuples inside the database records. Skills are stored using unique Sets to filter redundancies instantly.
              </p>
            </div>
          </>
        )}

        {/* CHALLENGES VIEW */}
        {activeTab === 'challenges' && (
          <div className="workspace-full glass-panel">
            <h2 className="panel-title">🏆 WinVictor Challenges Sandbox</h2>

            {challenges ? (
              <div className="challenges-panel">

                {/* Left Side: Topper & Unique Skills */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                  {/* Challenge 2: Find Topper */}
                  <div className="topper-hero" id="challenge-topper-card">
                    <div className="topper-badge">👑</div>
                    <div className="topper-title">Placement Topper</div>
                    {challenges.challenge2_topper ? (
                      <div className="topper-details">
                        <div className="topper-avatar">
                          {challenges.challenge2_topper.name.charAt(0)}
                        </div>
                        <div className="topper-stats">
                          <h4>{challenges.challenge2_topper.name}</h4>
                          <p>{challenges.challenge2_topper.role}</p>
                          <p style={{ color: '#fbbf24', fontWeight: 'bold' }}>
                            CGPA: {challenges.challenge2_topper.cgpa} / 10.0
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-secondary">No topper found.</p>
                    )}
                  </div>

                  {/* Challenge 3: Display Unique Skills */}
                  <div className="glass-panel" style={{ padding: '1.25rem' }}>
                    <h3 className="panel-title" style={{ fontSize: '1rem', borderBottom: 'none', paddingBottom: 0 }}>
                      💡 Challenge 3: Global Unique Skills Set
                    </h3>
                    <p className="text-muted" style={{ fontSize: '0.8rem' }}>
                      Aggregated list of all distinct skills across students (duplicates removed).
                    </p>
                    <div className="skills-cloud" id="unique-skills-cloud">
                      {challenges.challenge3_unique_skills.length > 0 ? (
                        challenges.challenge3_unique_skills.map((skill, idx) => (
                          <span key={idx} className="cloud-tag">
                            {skill}
                          </span>
                        ))
                      ) : (
                        <p className="text-muted" style={{ fontSize: '0.85rem' }}>No skills cataloged yet.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Side: Challenge 5: Convert into JSON-like nested dictionary */}
                <div className="glass-panel" style={{ padding: '1.25rem' }}>
                  <h3 className="panel-title" style={{ fontSize: '1rem', borderBottom: 'none', paddingBottom: 0 }}>
                    ⚙️ Challenge 5: Nested Dictionary DB
                  </h3>
                  <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>
                    JSON-like nested dictionary representation of the student database, indexed by the student ID.
                  </p>
                  <div
                    id="nested-db-json"
                    className="json-viewer-container"
                    dangerouslySetInnerHTML={{ __html: highlightJSON(challenges.challenge5_nested_db) }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-center text-secondary">Loading sandbox...</p>
            )}
          </div>
        )}

      </main>
    </div>
  )
}

export default App
