// Event time formatting, shared by the event pages, the feed and admin.

export function formatTime12Hour(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return '';
  const trimmed = timeStr.trim();
  if (/AM|PM/i.test(trimmed)) return trimmed;
  const match = trimmed.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return trimmed;
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  if (isNaN(hours)) return trimmed;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${ampm}`;
}

export function formatEventTimeRange(startTime, endTime, timeDisplay) {
  if (timeDisplay && typeof timeDisplay === 'string' && timeDisplay.trim()) {
    if (/AM|PM/i.test(timeDisplay)) {
      return timeDisplay.trim();
    }
    return timeDisplay.replace(/\b(\d{1,2}):(\d{2})\b/g, (match, h, m) => {
      let hours = parseInt(h, 10);
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      if (hours === 0) hours = 12;
      return `${hours}:${m} ${ampm}`;
    });
  }
  const start = formatTime12Hour(startTime);
  // An end time without a start time is not a schedule (EVT-2026-0005 has no
  // start time and a default end of 00:00, which showed as "12:00 AM").
  if (!start) return '';
  const end = formatTime12Hour(endTime);
  return end ? `${start} – ${end}` : start;
}
