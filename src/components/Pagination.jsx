const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  const range = 3;
  const start = Math.max(1, currentPage - range);
  const end = Math.min(totalPages, currentPage + range);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <div className="flex justify-center mt-4 flex-wrap gap-1">
      <button
        className="btn nf-btn-ghost"
        disabled={currentPage === 1}
        onClick={() => onPageChange(1)}
      >
        «
      </button>
      {start > 1 && <button className="btn btn-disabled">...</button>}
      {pages.map((page) => (
        <button
          onClick={() => onPageChange(page)}
          className={`btn ${page === currentPage ? "nf-btn-red" : "nf-btn-ghost"} `}
          key={page}
        >
          {page}
        </button>
      ))}
      {end < totalPages && <button className="btn btn-disabled">...</button>}
      <button
        className="btn nf-btn-ghost"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(totalPages)}
      >
        »
      </button>
    </div>
  );
};

export default Pagination;
