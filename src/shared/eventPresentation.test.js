// Run: node src/shared/eventPresentation.test.js
// EVT-01/02: event pages and structured data show only times/durations the
// event actually has. Field values below are the public EVT-2026-0005 and
// EVT-2026-0006 records (29 Dec 2026).
import assert from 'node:assert/strict';
import { formatEventTimeRange } from './eventTime.js';
import { generateEventSchema } from '../seo/schemas/schemaGenerators.js';

const mentoring2027 = { id: 'EVT-2026-0005', title: 'Positive and Spiritual Mentoring 2027', date: '2027-01-01', endDate: '2027-12-31',
  startTime: '', endTime: '00:00', timeDisplay: null, duration: null, mode: 'Online', status: 'published', description: '<p>Mentoring</p>' };
const series8 = { id: 'EVT-2026-0006', title: 'Series 8', date: '2027-01-01', endDate: '2027-01-21',
  startTime: '20:00', endTime: '21:00', timeDisplay: null, mode: 'Online', status: 'published', description: '<p>Series</p>',
  googleMeetLink: 'Whatsapp Group link shared after registration' };

// No start time: no time at all (was "12:00 AM" from the default end time).
assert.equal(formatEventTimeRange(mentoring2027.startTime, mentoring2027.endTime, mentoring2027.timeDisplay), '');
assert.equal(formatEventTimeRange('', '', null), '');
// Real times are unchanged.
assert.equal(formatEventTimeRange('20:00', '21:00', null), '8:00 PM – 9:00 PM');
assert.equal(formatEventTimeRange('18:30', '', null), '6:30 PM');
assert.equal(formatEventTimeRange('', '', 'ರಾತ್ರಿ 8:00 PM ರಿಂದ 9:00 PM ರವರೆಗೆ'), 'ರಾತ್ರಿ 8:00 PM ರಿಂದ 9:00 PM ರವರೆಗೆ');

// Schema: date-only when no time is confirmed (was 10:00 / 13:00).
const s5 = generateEventSchema(mentoring2027);
assert.equal(s5.startDate, '2027-01-01');
assert.equal(s5.endDate, '2027-12-31');
// Schema: real times kept, in IST.
const s6 = generateEventSchema(series8);
assert.equal(s6.startDate, '2027-01-01T20:00:00+05:30');
assert.equal(s6.endDate, '2027-01-21T21:00:00+05:30');
// Online location is the public event page, never the registrants' meeting link.
assert.equal(s6.location.url, 'https://ellangala.com/events/EVT-2026-0006');
assert.ok(!JSON.stringify(s6).includes('Whatsapp'));
// Single-day event with times.
const oneDay = generateEventSchema({ ...series8, endDate: null });
assert.equal(oneDay.endDate, '2027-01-01T21:00:00+05:30');

// Promotional posts appear as plain subjectOf links (no invented VideoObject data).
const withPosts = generateEventSchema({ ...series8, socialMedia: [
  { platform: 'instagram', kind: 'reel', id: 'Dhm-MPhhp67', url: 'https://www.instagram.com/reel/Dhm-MPhhp67/', caption: 'Series 8 introduction' },
  { platform: 'youtube', kind: 'video', id: 'dQw4w9WgXcQ', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', caption: '' }
] });
assert.deepEqual(withPosts.subjectOf, [
  { '@type': 'SocialMediaPosting', url: 'https://www.instagram.com/reel/Dhm-MPhhp67/', name: 'Series 8 introduction' },
  { '@type': 'CreativeWork', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }
]);
assert.equal(generateEventSchema(series8).subjectOf, undefined);

console.log('eventPresentation tests passed');
