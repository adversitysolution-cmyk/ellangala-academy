import crypto from 'crypto';
import multer from 'multer';
import { asyncRouter } from '../lib/asyncRouter.js';
import { uploadsDir } from './uploadApi.js';
import {
  getCommunityCategories,
  getCommunityPosts,
  getCommunityPostById,
  saveCommunityPost,
  deleteCommunityPost,
  togglePinCommunityPost,
  toggleCommunityLike,
  toggleCommunitySave,
  getCommunityComments,
  createCommunityComment,
  getAdminCommunityComments,
  updateCommunityCommentStatus,
  deleteCommunityComment,
  recalculateCommunityPostCounts,
  getCommunitySidebarData,
  getCommunityQuoteCard,
  updateCommunityQuoteCard,
  getCommunityHeroBanner,
  updateCommunityHeroBanner,
  createCommunityUser,
  authenticateCommunityUser,
  getCommunityUserByToken,
  updateCommunityUserProfile,
  logoutCommunityUser,
  getCommunityUserLearning,
  getCommunityUserWorkshops,
  requestCommunityPasswordReset,
  resetCommunityPasswordWithCode
} from '../db/communityStore.js';
import { sendMail } from '../lib/mailer.js';
import { validateUpload, removeInvalidUploads } from '../lib/uploadValidation.js';
import { rateLimit } from '../lib/rateLimit.js';
import { createNotification } from '../db/notificationStore.js';

const router = asyncRouter();

// Multer storage for community media (images, posters, audio, video snippets)
const ALLOWED_COMMUNITY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'video/mp4': '.mp4',
  'video/webm': '.webm'
};

const communityUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const ext = ALLOWED_COMMUNITY_MIME[file.mimetype] || '.jpg';
      cb(null, `community-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_COMMUNITY_MIME[file.mimetype]) {
      return cb(new Error('Allowed formats: JPEG, PNG, WEBP, GIF, MP3, WAV, MP4, WEBM'));
    }
    cb(null, true);
  }
});

function extractBearerToken(req) {
  return req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] || null;
}

async function requireMember(req, res, next) {
  const user = await getCommunityUserByToken(extractBearerToken(req));
  if (!user) return res.status(401).json({ error: 'Please sign in to continue.' });
  req.member = user;
  next();
}

const signInLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const signUpLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

// POST /api/community/auth/signup
router.post('/community/auth/signup', signUpLimiter, async (req, res) => {
  const { name, phone, email, password, avatarUrl, topics } = req.body;
  try {
    const user = await createCommunityUser({ name, phone, email, password, avatarUrl, topics });
    createNotification({
      type: 'user_register',
      title: 'New Member Registered',
      message: `${user.name} registered a new account on Ellangala Academy`,
      authorName: user.name,
      authorEmail: user.email,
      authorAvatar: user.avatarUrl,
      targetUrl: '/admin/feed',
      metadata: { userId: user.id }
    }).catch?.(() => {});

    res.status(201).json({
      success: true,
      user,
      token: user.token,
      tokenExpiresAt: user.tokenExpiresAt,
      message: 'Welcome to Ellangala Community!'
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/community/auth/login
router.post('/community/auth/login', signInLimiter, async (req, res) => {
  const { identifier, password } = req.body;
  try {
    const user = await authenticateCommunityUser({ identifier, password });
    res.json({
      success: true,
      user,
      token: user.token,
      tokenExpiresAt: user.tokenExpiresAt,
      message: 'Signed in successfully.'
    });
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
});

// POST /api/community/auth/forgot-password  { email }
// Emails a 6-digit code to the account with that email; if none matches,
// tells the client to fall back to contacting the academy.
const resetRequestLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5 });
const resetVerifyLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

function sendResetCodeEmail({ to, name, code }) {
  const firstName = String(name || '').trim().split(/\s+/)[0] || 'there';
  return sendMail({
    to,
    subject: `${code} is your Ellangala Community password reset code`,
    text: `Hi ${firstName},\n\nYour password reset code is ${code}. It expires in 15 minutes.\n\nIf you didn't ask to reset your password, you can ignore this email.\n\nEllangala's Academy`,
    html: `<p>Hi ${firstName.replace(/[<>&"]/g, '')},</p><p>Your password reset code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>It expires in 15 minutes.</p><p>If you didn't ask to reset your password, you can ignore this email.</p><p>Ellangala's Academy</p>`
  });
}

router.post('/community/auth/forgot-password', resetRequestLimiter, async (req, res) => {
  try {
    const result = await requestCommunityPasswordReset(req.body?.email ?? req.body?.phone, sendResetCodeEmail);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/community/auth/reset-password  { email, code, newPassword }
router.post('/community/auth/reset-password', resetVerifyLimiter, async (req, res) => {
  const { email, phone, code, newPassword } = req.body || {};
  try {
    const user = await resetCommunityPasswordWithCode({ identifier: email ?? phone, code, newPassword });
    res.json({
      success: true,
      user,
      token: user.token,
      tokenExpiresAt: user.tokenExpiresAt,
      message: 'Password updated. You are now signed in.'
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/community/auth/me
router.get('/community/auth/me', async (req, res) => {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'No authentication token provided.' });
  }
  const user = await getCommunityUserByToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
  res.json({ success: true, user });
});

// POST /api/community/auth/logout
router.post('/community/auth/logout', async (req, res) => {
  const token = extractBearerToken(req);
  if (token) {
    await logoutCommunityUser(token);
  }
  res.json({ success: true, message: 'Logged out successfully.' });
});

// PATCH /api/community/auth/profile
router.patch('/community/auth/profile', async (req, res) => {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    const user = await updateCommunityUserProfile(token, req.body);
    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/community/auth/upload-avatar
router.post('/community/auth/upload-avatar', signUpLimiter, (req, res) => {
  communityUpload.single('avatar')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No avatar image uploaded.' });
    if (!await validateUpload(req.file, { imageOnly: true }).catch(() => false)) {
      await removeInvalidUploads([req.file]);
      return res.status(400).json({ error: 'File contents do not match an accepted image format.' });
    }
    res.json({ avatarUrl: `/uploads/${req.file.filename}` });
  });
});

// GET /api/community/user/learning
router.get('/community/user/learning', requireMember, async (req, res) => {
  const data = await getCommunityUserLearning(req.member);
  res.json(data);
});

// GET /api/community/user/workshops
router.get('/community/user/workshops', requireMember, async (req, res) => {
  const data = await getCommunityUserWorkshops(req.member);
  res.json(data);
});

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================

// GET /api/community/categories
router.get('/community/categories', async (req, res) => {
  const categories = await getCommunityCategories();
  res.json(categories);
});

// GET /api/community/posts
router.get('/community/posts', async (req, res) => {
  const { category, filter, page, limit, search } = req.query;
  const visitorId = (await getCommunityUserByToken(extractBearerToken(req)))?.id;
  if (filter === 'saved' && !visitorId) return res.status(401).json({ error: 'Please sign in to see saved posts.' });
  const result = await getCommunityPosts({
    category,
    filter,
    page,
    limit,
    search,
    includeDrafts: false,
    visitorId
  });
  res.json(result);
});

// GET /api/community/posts/:id
router.get('/community/posts/:id', async (req, res) => {
  const visitorId = (await getCommunityUserByToken(extractBearerToken(req)))?.id;
  const post = await getCommunityPostById(req.params.id, { includeDrafts: false, visitorId });
  if (!post) {
    return res.status(404).json({ error: 'Post not found or not published.' });
  }
  res.json(post);
});

// GET /api/community/posts/:id/comments
router.get('/community/posts/:id/comments', async (req, res) => {
  const { page, limit } = req.query;
  const post = await getCommunityPostById(req.params.id, { includeDrafts: false });
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  const result = await getCommunityComments(post.id, { page, limit, includeHidden: false });
  res.json({ ...result, comments: result.comments.map(publicComment) });
});

function publicComment({ authorEmail, visitorId, ...comment }) {
  return comment;
}

// POST /api/admin/community/posts/:id/comments
// Admin reply to a post's discussion. /api/admin/* requires an admin session
// (server/index.js), so no member login is needed; the reply is posted as the
// academy. The public route below only accepts signed-in members, which is
// why admin replies used to fail with "Please sign in to continue".
router.post('/admin/community/posts/:id/comments', async (req, res) => {
  const { content, authorName } = req.body || {};
  if (typeof content !== 'string' || !content.trim() || content.length > 2000) {
    return res.status(400).json({ error: 'Enter a reply of up to 2,000 characters.' });
  }
  const post = await getCommunityPostById(req.params.id, { includeDrafts: true });
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  const comment = await createCommunityComment({
    postId: post.id,
    authorName: typeof authorName === 'string' && authorName.trim() ? authorName.trim().slice(0, 80) : 'Dr. Naveen Ellangala',
    authorEmail: '',
    content: content.trim()
  });
  res.status(201).json(comment);
});

// POST /api/community/posts/:id/comments
router.post('/community/posts/:id/comments', requireMember, async (req, res) => {
  const { name: authorName, email: authorEmail, id: visitorId } = req.member;
  const { content } = req.body || {};
  if (typeof content !== 'string' || !content.trim() || content.length > 2000) {
    return res.status(400).json({ error: 'Enter a comment of up to 2,000 characters.' });
  }

  // Ensure target post exists and is published
  const post = await getCommunityPostById(req.params.id, { includeDrafts: false });
  if (!post) {
    return res.status(404).json({ error: 'Cannot comment on an unpublished post.' });
  }

  const comment = await createCommunityComment({
    postId: post.id,
    authorName,
    authorEmail,
    content,
    visitorId
  });

  createNotification({
    type: 'comment',
    title: `New Comment on '${post.title}'`,
    message: `${authorName}: "${content.length > 80 ? content.slice(0, 80) + '...' : content}"`,
    authorName,
    authorEmail,
    targetUrl: '/admin/feed',
    metadata: { postId: req.params.id, commentId: comment.id }
  }).catch?.(() => {});

  res.status(201).json(publicComment(comment));
});

// POST /api/community/posts/:id/like
router.post('/community/posts/:id/like', requireMember, async (req, res) => {
  const post = await getCommunityPostById(req.params.id, { includeDrafts: false });
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  const visitorId = req.member.id;

  try {
    const result = await toggleCommunityLike(post.id, visitorId);
    if (result.liked) {
      createNotification({
        type: 'like',
        title: 'New Post Like',
        message: `A member liked '${post.title || 'Feed Post'}' (Total: ${result.likesCount} likes)`,
        targetUrl: '/admin/feed',
        metadata: { postId: post.id }
      }).catch(() => {});
    }
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/community/posts/:id/save
router.post('/community/posts/:id/save', requireMember, async (req, res) => {
  const post = await getCommunityPostById(req.params.id, { includeDrafts: false });
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  const visitorId = req.member.id;

  try {
    const result = await toggleCommunitySave(post.id, visitorId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/community/sidebar-data & /api/community/sidebar
router.get(['/community/sidebar-data', '/community/sidebar'], async (req, res) => {
  const channel = req.query.channel || req.query.category || 'all';
  const data = await getCommunitySidebarData(channel);
  res.json(data);
});

// GET /api/community/quote-card (Public quote poster card configuration)
router.get('/community/quote-card', (req, res) => {
  const quoteCard = getCommunityQuoteCard();
  res.json({ success: true, quoteCard });
});

// GET /api/community/hero-banner (Public feed hero banner configuration)
router.get('/community/hero-banner', (req, res) => {
  const heroBanner = getCommunityHeroBanner();
  res.json({ success: true, heroBanner });
});

// ============================================================================
// ADMIN ENDPOINTS (Protected automatically by server/index.js /api/admin guard)
// ============================================================================

// GET /api/admin/community/quote-card
router.get('/admin/community/quote-card', (req, res) => {
  const quoteCard = getCommunityQuoteCard();
  res.json({ success: true, quoteCard });
});

// PATCH /api/admin/community/quote-card
router.patch('/admin/community/quote-card', (req, res) => {
  const { quote, author, imageUrl } = req.body || {};
  const updated = updateCommunityQuoteCard({ quote, author, imageUrl });
  res.json({
    success: true,
    quoteCard: updated,
    message: 'Poster card updated successfully.'
  });
});

// GET /api/admin/community/hero-banner
router.get('/admin/community/hero-banner', (req, res) => {
  const heroBanner = getCommunityHeroBanner();
  res.json({ success: true, heroBanner });
});

// PATCH /api/admin/community/hero-banner
router.patch('/admin/community/hero-banner', (req, res) => {
  const updated = updateCommunityHeroBanner(req.body || {});
  res.json({
    success: true,
    heroBanner: updated,
    message: 'Feed hero banner updated successfully.'
  });
});

// GET /api/admin/community/posts
router.get('/admin/community/posts', async (req, res) => {
  const { category, filter, page, limit, search, status } = req.query;
  const result = await getCommunityPosts({
    category,
    filter,
    page,
    limit,
    search,
    status: status || 'all',
    includeDrafts: true
  });
  res.json(result);
});

// GET /api/admin/community/posts/:id
router.get('/admin/community/posts/:id', async (req, res) => {
  const post = await getCommunityPostById(req.params.id, { includeDrafts: true });
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  res.json(post);
});

// POST /api/admin/community/posts
router.post('/admin/community/posts', async (req, res) => {
  try {
    const saved = await saveCommunityPost(req.body);
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/admin/community/posts/:id
router.put('/admin/community/posts/:id', async (req, res) => {
  try {
    const saved = await saveCommunityPost({ ...req.body, id: req.params.id });
    res.json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/community/posts/:id
router.delete('/admin/community/posts/:id', async (req, res) => {
  const success = await deleteCommunityPost(req.params.id);
  if (success) {
    res.json({ success: true, message: 'Community post deleted successfully.' });
  } else {
    res.status(404).json({ error: 'Post not found.' });
  }
});

// PATCH /api/admin/community/posts/:id/recalculate-counts (fixes stale/seed like & comment counters to match real data)
router.patch('/admin/community/posts/:id/recalculate-counts', async (req, res) => {
  try {
    const updated = await recalculateCommunityPostCounts(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/admin/community/posts/:id/pin
router.patch('/admin/community/posts/:id/pin', async (req, res) => {
  const { isPinned } = req.body;
  try {
    const updated = await togglePinCommunityPost(req.params.id, Boolean(isPinned));
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/admin/community/comments
router.get('/admin/community/comments', async (req, res) => {
  const { postId, status, page, limit } = req.query;
  const result = await getAdminCommunityComments({ postId: postId || null, status: status || 'all', page, limit });
  res.json(result);
});

// PATCH /api/admin/community/comments/:id/status
router.patch('/admin/community/comments/:id/status', async (req, res) => {
  const { status } = req.body;
  try {
    const updated = await updateCommunityCommentStatus(req.params.id, status);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/community/comments/:id
router.delete('/admin/community/comments/:id', async (req, res) => {
  const success = await deleteCommunityComment(req.params.id);
  if (success) {
    res.json({ success: true, message: 'Comment deleted successfully.' });
  } else {
    res.status(404).json({ error: 'Comment not found.' });
  }
});

// POST /api/admin/community/upload-media (supports single or multiple file uploads)
router.post('/admin/community/upload-media', (req, res) => {
  communityUpload.array('media', 10)(req, res, async (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File size exceeds 5MB maximum limit. Please upload files under 5MB.' });
      }
      return res.status(400).json({ error: err.message });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No media files uploaded.' });
    }

    const valid = await Promise.all(req.files.map((file) => validateUpload(file))).catch(() => []);
    if (valid.length !== req.files.length || valid.some((result) => !result)) {
      await removeInvalidUploads(req.files);
      return res.status(400).json({ error: 'File contents do not match the selected format.' });
    }

    const uploaded = req.files.map((file, idx) => {
      const isVideo = file.mimetype.startsWith('video/');
      const isAudio = file.mimetype.startsWith('audio/');
      return {
        id: `media-${Date.now()}-${idx}`,
        mediaType: isVideo ? 'video' : isAudio ? 'audio' : 'image',
        mediaUrl: `/uploads/${file.filename}`,
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        displayOrder: idx + 1
      };
    });

    res.status(201).json({ media: uploaded });
  });
});

export default router;
