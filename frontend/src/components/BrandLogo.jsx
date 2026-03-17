import logoAsset from '../assets/smart-work-manager-logo.svg';

function BrandLogo({ subtitle = '', className = '', compact = false }) {
  const classes = `brand-lockup${compact ? ' compact' : ''}${className ? ` ${className}` : ''}`;

  return (
    <div className={classes}>
      <img src={logoAsset} alt="Smart Work Manager logo" className="brand-lockup-mark" />
      <div className="brand-lockup-copy">
        <span className="brand-lockup-title">Smart Work Manager</span>
        {subtitle ? <span className="brand-lockup-subtitle">{subtitle}</span> : null}
      </div>
    </div>
  );
}

export default BrandLogo;