import { asyncRouter } from '../lib/asyncRouter.js';
import {
  getCommunityUsers,
  updateCommunityUserStatus,
  deleteCommunityUser,
  adminSetCommunityUserPassword
} from '../db/communityStore.js';

const router = asyncRouter();

const profileWithoutSession = ({ token, tokenExpiresAt, ...profile }) => profile;

// GET /api/admin/users
// Supports query params: status (all|active|inactive|new), search, sort (newest|oldest|name-asc|name-desc), fromDate, toDate
router.get('/admin/users', async (req, res) => {
  const { status, search, sort, fromDate, toDate } = req.query;
  const result = await getCommunityUsers({ status, search, sort, fromDate, toDate });
  res.json({
    success: true,
    users: result.users.map(profileWithoutSession),
    stats: result.stats
  });
});

// PATCH /api/admin/users/:id/status
router.patch('/admin/users/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!['active', 'inactive'].includes(status)) {
    return res.status(400).json({ error: 'Status is required (active or inactive).' });
  }

  const updated = await updateCommunityUserStatus(id, status);
  res.json({
    success: true,
    user: profileWithoutSession(updated),
    message: `User status changed to ${updated.status}.`
  });
});

// POST /api/admin/users/:id/password  { password }
// For members with no email on file: the admin sets a new password and shares
// it with them (e.g. on WhatsApp). Signs the member out of other devices.
router.post('/admin/users/:id/password', async (req, res) => {
  const { password } = req.body || {};
  try {
    const user = await adminSetCommunityUserPassword(req.params.id, password);
    res.json({ success: true, user: { id: user.id, name: user.name }, message: `Password updated for ${user.name}.` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/users/:id
router.delete('/admin/users/:id', async (req, res) => {
  const { id } = req.params;
  await deleteCommunityUser(id);
  res.json({
    success: true,
    id,
    message: 'User removed successfully.'
  });
});

export default router;
