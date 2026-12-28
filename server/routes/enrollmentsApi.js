import { createCheckoutProof } from '../lib/checkoutProof.js';
import { getCommunityUserByToken } from '../db/communityStore.js';
import { emailError, normalizeEmail } from '../../src/shared/email.js';
import {
  getDbEnrollments,
  getDbEnrollmentById,
  createDbEnrollment,
  updateDbEnrollmentStatus,
  deleteDbEnrollment,
  getDbEventById
} from '../db/store.js';
import { asyncRouter } from '../lib/asyncRouter.js';
import { sendMail } from '../lib/mailer.js';
import { buildRegistrationEmail } from '../lib/eventRegistrationEmail.js';
import { createNotification } from '../db/notificationStore.js';

async function sendEventRegistrationEmail(enrollment) {
  if (!enrollment.email) return;
  if (enrollment.sourceType !== 'Event') {
    // Program enrollment receipt (sent once payment is verified).
    const text = `Hi ${enrollment.fullName},\n\nThank you! We received your payment of ₹${enrollment.amount} and your enrollment for "${enrollment.interest}" is confirmed. Our team will contact you shortly with the details.\n\nPayment reference: ${enrollment.paymentRef || '-'}\n\n— Ellangala’s Academy`;
    return sendMail({ to: enrollment.email, subject: `Enrollment confirmed: ${enrollment.interest}`, text, html: text.split('\n').map(l => l ? `<p>${l}</p>` : '<br/>').join('') });
  }
  if (!enrollment.eventId) return;
  const event = await getDbEventById(enrollment.eventId);
  if (!event) return;
  await sendMail(buildRegistrationEmail(enrollment, event));
}

export { sendEventRegistrationEmail };

const router = asyncRouter();

// Public: POST /api/enrollments (program/event enquiry & registration forms)
router.post('/enrollments', async (req, res) => {
  const { fullName, name, phone } = req.body || {};
  if (!(fullName || name) || !phone) {
    return res.status(400).json({ error: 'Name and phone are required.' });
  }
  // Every registration form (event, program, enquiry) requires an email.
  const emailProblem = emailError(req.body.email);
  if (emailProblem) return res.status(400).json({ error: emailProblem });
  const token = req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!await getCommunityUserByToken(token)) {
    return res.status(401).json({ error: 'Please sign in to register.' });
  }
  const body = { ...req.body, email: normalizeEmail(req.body.email) };
  // Never trust client-sent payment fields; derive them from the event.
  delete body.amount;
  delete body.paymentStatus;
  delete body.paymentRef;
  delete body.status;
  let needsPayment = false;
  const COURSE_FEE = 999; // ₹ flat fee for every course/program enrollment
  if (body.sourceType === 'Event') {
    if (typeof body.eventId !== 'string' || !body.eventId) return res.status(400).json({ error: 'Select an event.' });
    const event = await getDbEventById(body.eventId);
    if (!event || event.status === 'draft') return res.status(404).json({ error: 'Event not found.' });
    // Mirrors isEventClosed() in the frontend; "today" in IST.
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    if (event.status !== 'published' || event.registrationOpen === false || (event.date && event.date < today)) {
      return res.status(400).json({ error: 'Registration for this event is closed.' });
    }
    const seats = Math.min(Math.max(parseInt(body.attendeesCount, 10) || 1, 1), 5);
    Object.assign(body, { status: 'Confirmed', attendeesCount: seats, eventTitle: event.title, program: event.title });
    const amount = event.priceType === 'Paid' ? Math.round(Number(event.price) || 0) * seats : 0;
    if (amount > 0) {
      needsPayment = true;
      Object.assign(body, { amount, paymentStatus: 'Pending', status: 'Pending Payment' });
    }
  }
  if (body.sourceType !== 'Event') {
    body.sourceType = 'Program';
    needsPayment = true;
    Object.assign(body, { amount: COURSE_FEE, paymentStatus: 'Pending', status: 'Pending Payment' });
  }
  const enrollment = await createDbEnrollment(body);

  createNotification({
    type: 'enrollment',
    title: `New ${body.sourceType || 'Workshop'} Enrollment`,
    message: `${body.fullName || body.name} enrolled for ${body.interest || 'Workshop'} (Seats: ${body.attendeesCount || 1})`,
    authorName: body.fullName || body.name,
    authorEmail: body.email,
    targetUrl: '/admin/enrollments',
    metadata: { enrollmentId: enrollment.id }
  }).catch?.(() => {});

  res.status(201).json({ ...enrollment, checkoutProof: createCheckoutProof('enrollment', enrollment.id) });
  // Paid events get their confirmation email once payment is verified.
  if (!needsPayment) {
    sendEventRegistrationEmail(enrollment).catch(err =>
      console.error('Failed to send event registration email:', err.message)
    );
  }
});

// Admin: GET /api/admin/enrollments
router.get('/admin/enrollments', async (req, res) => {
  res.json(await getDbEnrollments());
});

// Admin: GET /api/admin/enrollments/:id
router.get('/admin/enrollments/:id', async (req, res) => {
  const enrollment = await getDbEnrollmentById(req.params.id);
  if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });
  res.json(enrollment);
});

// Admin: PATCH /api/admin/enrollments/:id
router.patch('/admin/enrollments/:id', async (req, res) => {
  const updated = await updateDbEnrollmentStatus(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Enrollment not found' });
  res.json(updated);
});

// Admin: DELETE /api/admin/enrollments/:id
router.delete('/admin/enrollments/:id', async (req, res) => {
  if (!(await deleteDbEnrollment(req.params.id))) return res.status(404).json({ error: 'Enrollment not found' });
  res.json({ deleted: true });
});

export default router;
