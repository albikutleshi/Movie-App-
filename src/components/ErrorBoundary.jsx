import { Component } from "react";

// Catches unexpected render errors so the whole screen never goes blank.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("Unexpected error:", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-5 text-center bg-[#0b0d0f] text-white">
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p className="text-gray-400 max-w-md">An unexpected error happened. Reloading the page usually fixes it.</p>
        <button className="btn catalog-cta px-6" onClick={() => { window.location.hash = "#/"; window.location.reload(); }}>
          Reload
        </button>
      </div>
    );
  }
}
