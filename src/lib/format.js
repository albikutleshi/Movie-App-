export const year = (date) => (date ? date.slice(0, 4) : "N/A");

export const formatDate = (date) =>
  date ? new Date(date + "T00:00:00").toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "TBA";

export const daysUntil = (date) => {
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(date + "T00:00:00") - today) / 86400000);
};

export const runtime = (min) => (min ? `${Math.floor(min / 60)}h ${min % 60}m` : "N/A");

export const countdown = (date) => {
  const d = daysUntil(date);
  if (d === null) return "Date TBA";
  if (d <= 0) return "Out now";
  if (d === 1) return "Tomorrow";
  return `In ${d} days`;
};
