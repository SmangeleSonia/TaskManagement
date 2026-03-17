import BrandLogo from './BrandLogo.jsx';

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">

        {/* Brand Section */}
        <div className="site-footer-logo">
          <BrandLogo compact />
          <p className="site-footer-copy">
            Professional workflow management for modern teams, departments, and operational leads.
          </p>
        </div>

        {/* Navigation / Links Section */}
        <div className="site-footer-columns">
          <div className="site-footer-column">
            <p className="site-footer-heading">Platform</p>
            <p>Planning</p>
            <p>Accountability</p>
            <p>Delivery</p>
          </div>
          <div className="site-footer-column">
            <p className="site-footer-heading">Standards</p>
            <p>Secure</p>
            <p>Reliable</p>
            <p>Professional</p>
          </div>
        </div>

        {/* Meta badges */}
        <div className="site-footer-meta">
          <span>Operational Clarity</span>
          <span>© {year} Smart Work Manager</span>
          <span>All rights reserved</span>
        </div>

      </div>
    </footer>
  );
}

export default Footer;