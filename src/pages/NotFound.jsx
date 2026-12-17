import { navigate } from "../lib/router";

const NotFound = () => (
  <main className="catalog-page min-h-screen flex flex-col items-center justify-center gap-4 px-5 text-center">
    <p className="catalog-eyebrow">ERROR 404</p>
    <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight">Page not found</h1>
    <p className="text-gray-400 max-w-md">The page you are looking for does not exist or was moved.</p>
    <div className="flex gap-3 mt-2">
      <button className="btn catalog-cta px-6" onClick={() => navigate("/")}>Back to Home</button>
      <button className="btn nf-btn-ghost border border-white/20" onClick={() => navigate("/series")}>Browse series</button>
    </div>
  </main>
);

export default NotFound;
