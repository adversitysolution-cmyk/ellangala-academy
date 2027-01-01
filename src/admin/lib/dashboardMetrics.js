// Numbers for the admin dashboard, computed from the records the admin API
// already returns (enrollments, orders, events, users, blogs, feed). Pure
// functions, so they are unit-tested (dashboardMetrics.test.js).

const DAY = 24 * 60 * 60 * 1000;

export function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

const toTime = (v) => {
  if (!v) return NaN;
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? NaN : t;
};

// A registration for an event (vs a general enquiry).
export const isEventRegistration = (e) => Boolean(e?.eventId) || e?.sourceType === 'Event';

// Counts per day for the last `days` days (oldest first), ending today.
export function dailySeries(items, field, days, now = new Date()) {
  const end = startOfDay(now).getTime() + DAY;
  const start = end - days * DAY;
  const out = new Array(days).fill(0);
  for (const it of items || []) {
    const t = toTime(it?.[field]);
    if (t >= start && t < end) out[Math.floor((t - start) / DAY)] += 1;
  }
  return out;
}

// Smooths a daily series: each point is the sum of the last `window` days.
export function rolling(series, window = 7) {
  return series.map((_, i) => series.slice(Math.max(0, i - window + 1), i + 1).reduce((a, b) => a + b, 0));
}

// Running total (e.g. members over time), starting from `base`.
export function cumulative(series, base = 0) {
  let total = base;
  return series.map((v) => (total += v));
}

// Stacked weekly counts for the last `weeks` weeks (weeks end today).
export function weeklyActivity(enrollments, weeks = 12, now = new Date()) {
  const end = startOfDay(now).getTime() + DAY;
  const start = end - weeks * 7 * DAY;
  const rows = Array.from({ length: weeks }, (_, i) => ({
    start: new Date(start + i * 7 * DAY),
    enquiries: 0,
    registrations: 0
  }));
  for (const e of enrollments || []) {
    const t = toTime(e?.submittedAt);
    if (!(t >= start && t < end)) continue;
    const row = rows[Math.floor((t - start) / (7 * DAY))];
    if (isEventRegistration(e)) row.registrations += Number(e.attendeesCount) || 1;
    else row.enquiries += 1;
  }
  return rows;
}

// Count in the last `days` days, the `days` before that, and the change in %.
export function periodCompare(items, field, days = 30, now = new Date(), weight = () => 1) {
  const end = startOfDay(now).getTime() + DAY;
  let current = 0;
  let previous = 0;
  for (const it of items || []) {
    const t = toTime(it?.[field]);
    if (Number.isNaN(t)) continue;
    if (t >= end - days * DAY && t < end) current += weight(it);
    else if (t >= end - 2 * days * DAY && t < end - days * DAY) previous += weight(it);
  }
  const change = previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
  return { current, previous, change };
}

const ORDER_EXCLUDED = new Set(['cancelled', 'refunded', 'failed']);
export const orderCounts = (o) => !ORDER_EXCLUDED.has(String(o?.status || '').toLowerCase())
  && String(o?.paymentStatus || '').toLowerCase() !== 'failed';
export const orderAmount = (o) => (orderCounts(o) ? Number(o?.totalAmount) || 0 : 0);

// Enquiry pipeline, in the order an enquiry moves through it.
export const PIPELINE = ['New', 'Contacted', 'Follow-Up', 'Enrolled', 'Closed'];
export function pipeline(enrollments) {
  const counts = Object.fromEntries(PIPELINE.map((s) => [s, 0]));
  for (const e of enrollments || []) {
    const raw = String(e?.status || 'New').trim().toLowerCase();
    const key = PIPELINE.find((s) => s.toLowerCase() === raw || (s === 'Follow-Up' && raw === 'follow-up'));
    counts[key || 'New'] += 1;
  }
  const total = (enrollments || []).length;
  return PIPELINE.map((status) => ({ status, count: counts[status], share: total ? counts[status] / total : 0 }));
}

// Most common interests / programmes asked about.
export function topInterests(enrollments, limit = 5) {
  const map = new Map();
  for (const e of enrollments || []) {
    const label = String((isEventRegistration(e) ? e.eventTitle : e.interest) || e?.interest || '').trim();
    if (!label) continue;
    map.set(label, (map.get(label) || 0) + 1);
  }
  return [...map.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, limit);
}

export function registrationsFor(event, enrollments) {
  const title = String(event?.title || '').toLowerCase();
  return (enrollments || [])
    .filter((e) => String(e.eventId) === String(event?.id)
      || (e.sourceType === 'Event' && e.eventTitle && e.eventTitle.toLowerCase() === title))
    .reduce((sum, e) => sum + (Number(e.attendeesCount) || 1), 0);
}

// Upcoming events (today or later), soonest first, with registration counts.
export function upcomingEvents(events, enrollments, now = new Date(), limit = 4) {
  const today = startOfDay(now).getTime();
  return (events || [])
    .filter((ev) => ev?.date && startOfDay(ev.date).getTime() >= today && !['completed', 'cancelled', 'draft'].includes(String(ev.status).toLowerCase()))
    .sort((a, b) => toTime(a.date) - toTime(b.date))
    .slice(0, limit)
    .map((ev) => ({
      ...ev,
      registrations: registrationsFor(ev, enrollments),
      daysAway: Math.round((startOfDay(ev.date).getTime() - today) / DAY)
    }));
}

// Latest happenings across the academy, newest first.
export function recentActivity({ enrollments = [], orders = [], users = [] }, limit = 8) {
  const items = [
    ...enrollments.map((e) => ({
      kind: isEventRegistration(e) ? 'registration' : 'enquiry',
      at: e.submittedAt,
      title: e.fullName || 'Someone',
      detail: isEventRegistration(e) ? (e.eventTitle || 'an event') : (e.interest || 'a general enquiry'),
      to: `/admin/enrollments/${encodeURIComponent(e.id)}`
    })),
    ...orders.map((o) => ({
      kind: 'order',
      at: o.createdAt,
      title: o.customerName || 'A customer',
      detail: `Order ${o.id}`,
      amount: Number(o.totalAmount) || 0,
      to: `/admin/orders/${encodeURIComponent(o.id)}`
    })),
    ...users.map((u) => ({
      kind: 'signup',
      at: u.createdAt,
      title: u.name || 'New member',
      detail: 'joined the community',
      to: '/admin/users'
    }))
  ];
  return items.filter((i) => !Number.isNaN(toTime(i.at))).sort((a, b) => toTime(b.at) - toTime(a.at)).slice(0, limit);
}

export function relativeTime(value, now = new Date()) {
  const t = toTime(value);
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, now.getTime() - t);
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days} d ago`;
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const formatINR = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
