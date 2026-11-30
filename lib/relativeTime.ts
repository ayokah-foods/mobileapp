function calendarDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

export function formatRelativeTime(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  const daysAgo = calendarDay(now) - calendarDay(date);
  let day: string;
  if (daysAgo === 0) {
    day = "Today";
  } else if (daysAgo === 1) {
    day = "Yesterday";
  } else if (daysAgo >= 2 && daysAgo <= 13) {
    const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(date);
    day = daysAgo >= 7 ? `Last Week ${weekday}` : weekday;
  } else {
    day = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  }

  const hour = date.getHours();
  const minute = String(date.getMinutes()).padStart(2, "0");
  const time = hour === 12 && date.getMinutes() === 0
    ? "12:00 noon"
    : `${hour % 12 || 12}:${minute}${hour < 12 ? "am" : "pm"}`;
  return `${day}, ${time}`;
}
