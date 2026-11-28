const Logo = ({ onClick, className = "text-4xl sm:text-5xl" }) => (
  <button type="button" onClick={onClick} aria-label="Movieflix home" className={`nf-logo ${className} select-none leading-none`}>
    MOVIEFLIX
  </button>
);
export default Logo;
