const cols = [
  ["Company", ["About", "Careers", "Press", "Contact"]],
  ["Help", ["Help Center", "Terms of Use", "Privacy", "Cookie Preferences"]],
  ["Explore", ["Trending", "Categories", "Featured", "My List"]],
];

const Footer = () => (
  <footer className="w-full bg-black/80 border-t border-white/10 px-4 sm:px-12 py-12 text-left text-gray-400">
    <p className="mb-6">Questions? Reach us at support@movieflix.example</p>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 max-w-4xl text-sm">
      {cols.map(([title, links]) => (
        <ul key={title} className="space-y-3">
          <li className="text-white font-semibold">{title}</li>
          {links.map((l) => (
            <li key={l} className="hover:underline cursor-pointer">{l}</li>
          ))}
        </ul>
      ))}
    </div>
    <p className="mt-10 text-xs">
      © {new Date().getFullYear()} Movieflix. A portfolio project. Movie data and images from TMDB.
    </p>
  </footer>
);

export default Footer;
