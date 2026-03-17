import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Typed from 'typed.js';
import aboutTeamImage from '../assets/about-team.svg';
import coverHeroImage from '../assets/cover-hero.svg';
import ethicalStandardsImage from '../assets/ethical-standards.svg';
import missionBoardImage from '../assets/mission-board.svg';
import BrandLogo from '../components/BrandLogo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

function HomePage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const typedTargetRef = useRef(null);

  useEffect(() => {
    const typed = new Typed(typedTargetRef.current, {
      strings: ['Smart Work Manager.', 'Lead teams clearly.', 'Deliver work with confidence.'],
      typeSpeed: 55,
      backSpeed: 35,
      backDelay: 1800,
      loop: true,
      showCursor: true,
      cursorChar: '|'
    });

    return () => typed.destroy();
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : 'auto';
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isMenuOpen]);

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    closeMenu();
  };

  return (
    <main className="home-page">
      <header className="home-header">
        <div className="home-nav-shell">
          <div className="home-logo-container">
            <BrandLogo className="home-brand-block" compact />
            <div className="home-typed-copy">
              <span ref={typedTargetRef} className="home-typed-text" />
            </div>
          </div>

          {/* Section nav — collapses to hamburger on mobile */}
          <nav className={`home-menu${isMenuOpen ? ' active' : ''}`}>
            <button type="button" className="nav-link home-nav-button" onClick={() => scrollToSection('home')}>Home</button>
            <button type="button" className="nav-link home-nav-button" onClick={() => scrollToSection('about')}>About</button>
            <button type="button" className="nav-link home-nav-button" onClick={() => scrollToSection('tips')}>Tips</button>
            <button type="button" className="nav-link home-nav-button" onClick={() => scrollToSection('services')}>Services</button>
            <button type="button" className="nav-link home-nav-button" onClick={() => scrollToSection('contact')}>Contact</button>
            {/* Mobile-only auth — shown inside the slide-out menu */}
            <div className="home-menu-auth">
              <ThemeToggle />
              <Link to="/login" className="home-login-link" onClick={closeMenu}>Sign In</Link>
              <Link to="/register" className="primary-link" onClick={closeMenu}>Create Account</Link>
            </div>
            <button type="button" className="home-menu-close" onClick={closeMenu} aria-label="Close menu">×</button>
          </nav>

          {/* Desktop auth corner — always pinned to the right */}
          <div className="home-auth-corner">
            <ThemeToggle />
            <Link to="/login" className="home-login-link">Sign In</Link>
            <Link to="/register" className="primary-link">Create Account</Link>
          </div>

          <button
            type="button"
            className="home-menu-toggle"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={isMenuOpen}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <section id="home" className="hero-section home-hero-section">
        <div className="hero-layout">
          <div>
            <p className="hero-kicker">Team Productivity Platform</p>
            <h2>Organize Your Work With Confidence</h2>
            <p>
              Smart Work Manager helps individuals and teams stay focused, track priorities, and complete
              meaningful work through a secure and easy-to-use platform.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="cta-btn">Get Started</Link>
              <Link to="/login" className="secondary-btn">Sign In</Link>
            </div>
            <div className="hero-trust-row">
              <span>Deadline Control</span>
              <span>Role-Based Access</span>
              <span>Live Dashboards</span>
            </div>
          </div>
          <img src={coverHeroImage} alt="Professional productivity dashboard preview" className="hero-image" />
        </div>
      </section>

      <section className="home-kpi-grid">
        <article className="card metric-card">
          <span className="metric-label">Workflow</span>
          <strong>Unified</strong>
          <p>Tasks, assignments, and reminders in one workspace.</p>
        </article>
        <article className="card metric-card">
          <span className="metric-label">Visibility</span>
          <strong>Real-Time</strong>
          <p>Instant status updates across members and teams.</p>
        </article>
        <article className="card metric-card accent-card">
          <span className="metric-label">Execution</span>
          <strong>Focused</strong>
          <p>Clear priorities that reduce noise and missed deadlines.</p>
        </article>
      </section>

      <section id="about" className="home-section-block">
        <div className="home-section-heading">
          <p className="eyebrow">About</p>
          <h3>Built for serious work environments</h3>
          <p>Smart Work Manager is designed for adults, teams, managers, and operations-focused organizations that need clarity, accountability, and steady execution.</p>
        </div>

        <div className="info-grid">
        <article className="card home-content-card">
          <p className="eyebrow">Company</p>
          <h3>About Us</h3>
          <p>
            We build practical productivity tools that are simple, inclusive, and reliable.
            Our goal is to make task management clear for everyone—from students to professionals.
          </p>
          <img src={aboutTeamImage} alt="Operations team in a modern meeting room" className="section-image" />
        </article>

        <article className="card home-content-card">
          <p className="eyebrow">Purpose</p>
          <h3>Our Mission</h3>
          <p>
            To help people plan better, reduce stress, and make consistent progress by turning
            goals into manageable daily actions.
          </p>
          <img src={missionBoardImage} alt="Goal planning board with priorities and progress markers" className="section-image" />
        </article>

        <article className="card home-content-card">
          <p className="eyebrow">Trust</p>
          <h3>Ethical Standards</h3>
          <p>
            We prioritize user privacy, responsible data handling, and transparent design.
            Every feature is built to support trust, fairness, and security.
          </p>
          <img src={ethicalStandardsImage} alt="Shield and check illustration representing privacy, trust, and security" className="section-image" />
        </article>
        </div>
      </section>

      <section id="tips" className="home-section-block">
        <div className="home-section-heading">
          <p className="eyebrow">Tips</p>
          <h3>Practical habits that improve delivery</h3>
          <p>Small operational disciplines create a more predictable team and fewer deadline surprises.</p>
        </div>

        <div className="info-grid home-tips-grid">
          <article className="card home-content-card">
            <h3>Plan by deadline</h3>
            <p>Give every task a due date so the calendar becomes a working tool instead of a backlog list.</p>
          </article>
          <article className="card home-content-card">
            <h3>Assign ownership early</h3>
            <p>Managers should assign clear ownership at the start to reduce confusion and repeated follow-ups.</p>
          </article>
          <article className="card home-content-card">
            <h3>Review progress weekly</h3>
            <p>Use dashboard patterns and reminders to catch slow-moving work before it becomes overdue.</p>
          </article>
        </div>
      </section>

      <section id="services" className="home-section-block">
        <div className="home-section-heading">
          <p className="eyebrow">Services</p>
          <h3>Different views for different responsibilities</h3>
          <p>The platform is structured so each role sees the tools needed for their level of responsibility.</p>
        </div>

        <div className="info-grid home-services-grid">
          <article className="card home-content-card">
            <p className="eyebrow">Member</p>
            <h3>Personal execution workspace</h3>
            <p>Create tasks, manage due dates, review weekly activity, and stay on top of reminders.</p>
          </article>
          <article className="card home-content-card">
            <p className="eyebrow">Manager</p>
            <h3>Team coordination tools</h3>
            <p>Assign work to members, set submission dates, and keep delivery organized across the team.</p>
          </article>
          <article className="card home-content-card">
            <p className="eyebrow">Administrator</p>
            <h3>Governance and oversight</h3>
            <p>Control access, manage users, monitor tasks, and keep the platform healthy at organization level.</p>
          </article>
        </div>
      </section>

      <section id="contact" className="home-section-block">
        <div className="info-grid">
          <article className="card home-content-card">
            <p className="eyebrow">Contact</p>
            <h3>Why teams choose Smart Work Manager</h3>
            <ul>
              <li>Simple task tracking with clear status updates</li>
              <li>Secure authentication and protected access</li>
              <li>Personal dashboard insights for better planning</li>
              <li>Scalable structure for future team features</li>
            </ul>
            <div className="hero-actions">
              <Link to="/register" className="cta-btn">Start Your Workspace</Link>
              <Link to="/login" className="secondary-btn">Access Existing Account</Link>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}

export default HomePage;
