// Run: node src/admin/lib/dashboardMetrics.test.js
import assert from 'node:assert/strict';
import {
  dailySeries, weeklyActivity, periodCompare, pipeline, topInterests, upcomingEvents,
  recentActivity, orderAmount, relativeTime, isEventRegistration, registrationsFor, rolling, cumulative
} from './dashboardMetrics.js';

const now = new Date('2027-01-01T10:00:00');
const daysAgo = (n, h = 9) => { const d = new Date(now); d.setDate(d.getDate() - n); d.setHours(h, 0, 0, 0); return d.toISOString(); };

const enrollments = [
  { id: 'E1', fullName: 'A', submittedAt: daysAgo(0), status: 'New', interest: 'MindGym' },
  { id: 'E2', fullName: 'B', submittedAt: daysAgo(1), status: 'Contacted', interest: 'MindGym' },
  { id: 'E3', fullName: 'C', submittedAt: daysAgo(3), status: 'Follow-Up', eventId: 'EV1', eventTitle: 'Gita Series 8', attendeesCount: 2 },
  { id: 'E4', fullName: 'D', submittedAt: daysAgo(40), status: 'Enrolled', sourceType: 'Event', eventTitle: 'gita series 8' },
  { id: 'E5', fullName: 'E', submittedAt: daysAgo(45), status: 'closed', interest: 'Mentoring' },
  { id: 'E6', fullName: 'F', submittedAt: 'not a date', status: '' }
];

// Daily series: index 29 is today.
const daily = dailySeries(enrollments, 'submittedAt', 30, now);
assert.equal(daily.length, 30);
assert.equal(daily[29], 1);
assert.equal(daily[28], 1);
assert.equal(daily[26], 1);
assert.equal(daily.reduce((a, b) => a + b, 0), 3);

// Weekly activity splits enquiries from event registrations (attendees counted).
const weeks = weeklyActivity(enrollments, 12, now);
assert.equal(weeks.length, 12);
assert.deepEqual({ e: weeks[11].enquiries, r: weeks[11].registrations }, { e: 2, r: 2 });
assert.equal(weeks.reduce((s, w) => s + w.enquiries + w.registrations, 0), 6);

// Period comparison: 3 in the last 30 days, 2 in the 30 before → +50%.
assert.deepEqual(periodCompare(enrollments, 'submittedAt', 30, now), { current: 3, previous: 2, change: 50 });
assert.equal(periodCompare([], 'submittedAt', 30, now).change, null);

// Pipeline keeps the status order and normalises case.
assert.deepEqual(pipeline(enrollments).map((p) => [p.status, p.count]), [['New', 2], ['Contacted', 1], ['Follow-Up', 1], ['Enrolled', 1], ['Closed', 1]]);

// Top interests use the event title for registrations.
assert.deepEqual(topInterests(enrollments, 2), [{ label: 'MindGym', count: 2 }, { label: 'Gita Series 8', count: 1 }]);

// Registrations match by id or by event title (case-insensitive).
assert.equal(isEventRegistration(enrollments[3]), true);
assert.equal(registrationsFor({ id: 'EV1', title: 'Gita Series 8' }, enrollments), 3);

// Upcoming events: future, not draft/completed, soonest first.
const events = [
  { id: 'EV1', title: 'Gita Series 8', date: '2027-01-05', status: 'published', capacity: 50 },
  { id: 'EV2', title: 'Past', date: '2026-12-01', status: 'published' },
  { id: 'EV3', title: 'Draft', date: '2027-01-03', status: 'draft' },
  { id: 'EV4', title: 'Today', date: '2027-01-01', status: 'published' }
];
const up = upcomingEvents(events, enrollments, now);
assert.deepEqual(up.map((e) => [e.id, e.daysAway]), [['EV4', 0], ['EV1', 4]]);
assert.equal(up[1].registrations, 3);

// Orders: cancelled / failed payments don't count towards revenue.
assert.equal(orderAmount({ totalAmount: 499, status: 'Delivered' }), 499);
assert.equal(orderAmount({ totalAmount: 499, status: 'Cancelled' }), 0);
assert.equal(orderAmount({ totalAmount: 499, status: 'New', paymentStatus: 'failed' }), 0);

// Recent activity: merged, newest first, invalid dates dropped.
const act = recentActivity({ enrollments, orders: [{ id: 'O1', customerName: 'G', createdAt: daysAgo(0, 10), totalAmount: 299 }], users: [{ name: 'H', createdAt: daysAgo(2) }] }, 4);
assert.deepEqual(act.map((a) => a.kind), ['order', 'enquiry', 'enquiry', 'signup']);

assert.equal(relativeTime(new Date(now.getTime() - 5 * 60000).toISOString(), now), '5 min ago');
assert.equal(relativeTime(daysAgo(2, 10), now), '2 d ago');

assert.deepEqual(rolling([1, 0, 2, 3], 2), [1, 1, 2, 5]);
assert.deepEqual(cumulative([1, 0, 2], 10), [11, 11, 13]);

console.log('dashboardMetrics tests passed');
