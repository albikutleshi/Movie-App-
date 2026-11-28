import Logo from "./Logo";

const LandingNav = ({ onHome, onSignIn, onRegister, showSignIn = true }) => (
  <header className="flex items-center justify-between px-4 sm:px-12 py-4">
    <Logo onClick={onHome} />
    <div className="flex items-center gap-2 sm:gap-3">
      {showSignIn && (
        <>
          <button onClick={onRegister} className="hidden sm:inline-flex btn btn-sm nf-btn-ghost">
            Join free
          </button>
          <button onClick={onSignIn} className="btn btn-sm sm:btn-md nf-btn-red">
            Sign In
          </button>
        </>
      )}
    </div>
  </header>
);

export default LandingNav;
