const Toast = ({ toast }) =>
  toast ? (
    <div key={toast.id} role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] pw-rise">
      <div className="bg-[#232323] border border-[#e50914]/60 text-white px-6 py-3 rounded-md shadow-2xl">
        {toast.message}
      </div>
    </div>
  ) : null;

export default Toast;
