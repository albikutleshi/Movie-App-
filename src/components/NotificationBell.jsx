import { useState } from "react";
import { navigate } from "../lib/router";
import { countdown, daysUntil } from "../lib/format";
import { useAppState } from "../state/useAppState";

// In-app reminders for upcoming titles the user asked to be notified about.
const NotificationBell = () => {
  const { reminders } = useAppState();
  const [open, setOpen] = useState(false);
  const due = reminders.filter((r) => (daysUntil(r.release_date) ?? 99) <= 7);

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-label="Notifications" className="relative text-xl px-1">
        🔔
        {due.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-[#e50914] text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
            {due.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-3 w-72 bg-[#181818] border border-white/15 rounded-md shadow-2xl p-3 text-left pw-rise">
          <p className="text-sm font-semibold mb-2">Reminders</p>
          {reminders.length === 0 ? (
            <p className="text-sm text-gray-400">
              No reminders yet. Tap “Remind me” on a title in Coming Soon.
            </p>
          ) : (
            <ul className="space-y-2 max-h-72 overflow-y-auto">
              {reminders.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => {
                      setOpen(false);
                      navigate(`/movie/${r.id}`);
                    }}
                    className="w-full text-left text-sm hover:bg-white/10 rounded p-2"
                  >
                    <span className="block font-medium">{r.title}</span>
                    <span className={(daysUntil(r.release_date) ?? 99) <= 7 ? "text-[#e50914]" : "text-gray-400"}>
                      {countdown(r.release_date)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            onClick={() => {
              setOpen(false);
              navigate("/coming-soon");
            }}
            className="mt-3 text-xs text-gray-300 hover:text-white underline"
          >
            Go to Coming Soon
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
