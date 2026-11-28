import { useEffect, useState } from "react";
import LandingNav from "../components/LandingNav";
import PosterWall from "../components/PosterWall";
import Footer from "../components/Footer";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const IMG = "https://image.tmdb.org/t/p";

const categories = [
  ["Action", "from-red-700 to-orange-500"],
  ["Comedy", "from-yellow-500 to-pink-500"],
  ["Drama", "from-purple-700 to-indigo-500"],
  ["Sci-Fi", "from-cyan-600 to-blue-800"],
  ["Horror", "from-zinc-800 to-red-900"],
  ["Romance", "from-pink-600 to-rose-400"],
  ["Animation", "from-emerald-500 to-teal-700"],
  ["Thriller", "from-slate-700 to-slate-950"],
];

const reasons = [
  ["Enjoy on your TV", "Discover popular titles and plan your next watch on any screen."],
  ["Save your favorites", "Build My List and come back to it any time."],
  ["Free, always", "No credit card, no plans, no paywalls. Just sign up and explore."],
  ["Made for everyone", "Fast, responsive and easy to use on phone, tablet or desktop."],
];

const Poster = ({ movie, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className="nf-card group relative shrink-0 w-36 sm:w-48 rounded-md overflow-hidden text-left"
    aria-label={movie.title}
  >
    <img
      src={`${IMG}/w342${movie.poster_path}`}
      alt={movie.title}
      loading="lazy"
      decoding="async"
      className="w-full aspect-[2/3] object-cover"
    />
    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
      <p className="text-sm font-semibold">{movie.title}</p>
      <p className="text-xs text-gray-300">★ {movie.vote_average?.toFixed(1)}</p>
    </div>
  </button>
);

const Landing = ({ onSignIn, onRegister, onHome }) => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [trending, setTrending] = useState([]);

  useEffect(() => {
    fetch(`https://api.themoviedb.org/3/trending/movie/week?api_key=${API_KEY}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setTrending(d.results.filter((m) => m.poster_path)))
      .catch(() => {});
  }, []);

  const start = (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    onRegister(email);
  };

  const featured = trending.find((m) => m.backdrop_path);

  return (
    <div className="bg-black text-white">
      <PosterWall>
        <LandingNav onHome={onHome} onSignIn={() => onSignIn()} onRegister={() => onRegister()} />
        <section className="flex-1 flex flex-col items-center justify-center text-center px-4 pb-24 pt-8 max-w-4xl mx-auto pw-rise">
          <h1 className="text-4xl sm:text-6xl font-extrabold leading-tight">
            Unlimited Entertainment, Anytime.
          </h1>
          <p className="mt-4 text-lg sm:text-2xl">
            Discover movies, shows, and endless entertainment. Start watching today.
          </p>
          <p className="mt-6 text-base sm:text-lg">
            Ready to get started? Enter your email to create your free account.
          </p>
          <form onSubmit={start} noValidate className="mt-4 w-full flex flex-col sm:flex-row gap-3 sm:gap-2 justify-center items-stretch">
            <div className="flex-1 max-w-xl text-left">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="Email address"
                aria-label="Email address"
                aria-invalid={!!error}
                className={`input nf-input w-full h-14 text-base ${error ? "!border-[#ff6b6b]" : ""}`}
              />
              {error && <p role="alert" className="text-sm text-[#ff6b6b] mt-1">{error}</p>}
            </div>
            <button type="submit" className="btn nf-btn-red h-14 px-8 text-xl sm:self-start">
              Get Started →
            </button>
          </form>
        </section>
        <div className="h-24 bg-gradient-to-b from-transparent to-black" />
      </PosterWall>

      {/* Trending */}
      <section className="py-12 border-t-8 border-[#232323]">
        <h2 className="text-2xl sm:text-3xl font-bold mb-4 px-4 sm:px-12">Trending Entertainment</h2>
        <div className="flex gap-3 overflow-x-auto px-4 sm:px-12 py-4 nf-row">
          {trending.map((m) => (
            <Poster key={m.id} movie={m} onOpen={() => onRegister()} />
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 px-4 sm:px-12 border-t-8 border-[#232323]">
        <h2 className="text-2xl sm:text-3xl font-bold mb-6">Popular Categories</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {categories.map(([name, grad]) => (
            <button
              key={name}
              onClick={() => onRegister()}
              className={`bg-gradient-to-br ${grad} rounded-md h-24 sm:h-32 text-xl font-bold transition-transform hover:scale-105 hover:shadow-2xl`}
            >
              {name}
            </button>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured && (
        <section className="relative border-t-8 border-[#232323] overflow-hidden">
          <img
            src={`${IMG}/w1280${featured.backdrop_path}`}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/20" />
          <div className="relative px-4 sm:px-12 py-20 max-w-2xl text-left">
            <p className="text-[#e50914] font-bold tracking-widest text-sm mb-2">FEATURED</p>
            <h2 className="text-3xl sm:text-5xl font-extrabold mb-4">{featured.title}</h2>
            <p className="text-gray-200 mb-6 line-clamp-4">{featured.overview}</p>
            <button onClick={() => onRegister()} className="btn nf-btn-red btn-lg">Watch for free</button>
          </div>
        </section>
      )}

      {/* Why */}
      <section className="py-12 px-4 sm:px-12 border-t-8 border-[#232323]">
        <h2 className="text-2xl sm:text-3xl font-bold mb-6">Why Choose Us</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {reasons.map(([t, d]) => (
            <div key={t} className="rounded-xl p-6 bg-gradient-to-br from-[#1f1f2e] to-[#1a1a1a] text-left transition-transform hover:-translate-y-1">
              <h3 className="text-xl font-bold mb-2">{t}</h3>
              <p className="text-gray-400">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Landing;
