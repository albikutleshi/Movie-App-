const SearchBar = ({ term, onTermChange, onSearch }) => {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch();
  };
  return (
    <form onSubmit={handleSubmit} className="flex gap-2 justify-center mb-4">
      <input
        type="text"
        value={term}
        onChange={(e) => onTermChange(e.target.value)}
        placeholder="Search movies..."
        className="input nf-input"
      />
      <button type="submit" className="btn nf-btn-red">
        Search
      </button>
    </form>
  );
};

export default SearchBar;
