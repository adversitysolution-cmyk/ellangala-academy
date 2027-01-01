import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Image as ImageIcon,
  Images,
  Video,
  Music,
  Pin,
  Upload,
  X,
  Plus,
  Eye,
  Check,
  AlertCircle,
  Clock
} from 'lucide-react';
import { communityAdminService } from '../services/communityAdminService';
import { useAdminAuth } from '../context/AdminAuthContext';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { FEED_QUILL_MODULES } from './quillConfig';
import { feedPostHtml, feedPostPlainText } from '../../shared/feedPostBody';
import { normalizeArticleHtml } from '../../shared/articleHtml';
import CommunityPostBody from '../../features/community/components/CommunityPostBody';
import '../styles/pages/feed.css';

const aspectRatioOptions = [
  { value: '16:9', label: 'Landscape', desc: '16:9' },
  { value: '1:1', label: 'Square', desc: '1:1' },
  { value: '4:5', label: 'Portrait', desc: '4:5' },
  { value: '9:16', label: 'Vertical', desc: '9:16 · reels' },
  { value: 'auto', label: 'Original', desc: 'as uploaded' }
];

// Convert UTC/ISO date to local Indian Standard Time (IST, UTC+5:30) YYYY-MM-DDTHH:mm string for datetime-local input
function toIstInputDateTime(isoOrDate) {
  if (!isoOrDate) return '';
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) return '';
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(d.getTime() + istOffsetMs);
  const year = istDate.getUTCFullYear();
  const month = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istDate.getUTCDate()).padStart(2, '0');
  const hours = String(istDate.getUTCHours()).padStart(2, '0');
  const minutes = String(istDate.getUTCMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Convert IST input string (YYYY-MM-DDTHH:mm) to UTC ISO 8601 string for server storage
function istInputToIso(val) {
  if (!val) return null;
  const s = String(val).trim();
  if (s.includes('Z') || s.includes('+')) {
    const d = new Date(s);
    return !isNaN(d.getTime()) ? d.toISOString() : null;
  }
  const withOffset = s.length === 16 ? `${s}:00+05:30` : `${s}+05:30`;
  const d = new Date(withOffset);
  if (!isNaN(d.getTime())) {
    return d.toISOString();
  }
  const fallback = new Date(s);
  return !isNaN(fallback.getTime()) ? fallback.toISOString() : null;
}

// Every feed post is published under the founder's name (the save sends this).
const POST_AUTHOR = 'Dr. Naveen Ellangala';

const DEFAULT_TAGS = [
  'Daily Positive Wisdom',
  'Life Reflections',
  'Positive MindGym',
  'Mind Training',
  'Spiritual Wisdom',
  'Emotional Wellness',
  'Doctoral Insights',
  'Workshops & Events',
  'Community Announcement'
];

export default function CommunityPostForm({ initialData = null, onSubmit, isSubmitting = false }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { currentUser } = useAdminAuth();

  const [availableTags, setAvailableTags] = useState(() => {
    let base = [...DEFAULT_TAGS];
    try {
      const saved = localStorage.getItem('ellangala_community_custom_tags');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          base = Array.from(new Set([...base, ...parsed]));
        }
      }
    } catch (_) {}
    if (initialData?.categoryName && !base.includes(initialData.categoryName)) {
      base.push(initialData.categoryName);
    }
    return base;
  });

  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    categoryId: initialData?.categoryId || 'cat-wisdom',
    categoryName: initialData?.categoryName || 'Daily Positive Wisdom',
    authorName: initialData?.authorName || currentUser?.name || 'Dr. Naveen Ellangala',
    authorRole: initialData?.authorRole || currentUser?.role || 'Founder & Positive Psychologist',
    authorAvatar: initialData?.authorAvatar !== undefined ? initialData.authorAvatar : (currentUser?.avatar || ''),
    postType: 'text',
    aspectRatio: '16:9',
    mediaUrls: [],
    externalMediaUrl: '',
    relatedCourseSlug: '',
    relatedCourseTitle: '',
    relatedEventId: '',
    relatedEventTitle: '',
    status: 'published',
    isPinned: false,
    scheduledFor: ''
  });

  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [events, setEvents] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  useEffect(() => {
    // Load categories and link options
    communityAdminService.getCategories().then(cats => {
      setCategories(cats || []);
      if (!initialData && cats && cats.length > 0) {
        setFormData(prev => ({
          ...prev,
          categoryId: cats[0].id,
          categoryName: cats[0].name
        }));
      }
    }).catch(() => {});

    communityAdminService.getAvailableLinkOptions().then(({ courses, events }) => {
      setCourses(courses || []);
      setEvents(events || []);
    }).catch(() => {});

    if (initialData) {
      let sched = '';
      if (initialData.scheduledFor) {
        try {
          sched = toIstInputDateTime(initialData.scheduledFor);
        } catch (_) {}
      }

      setFormData({
        title: initialData.title || '',
        // Older posts are plain text; open them formatted (paragraphs, lists).
        content: feedPostHtml(initialData.content || ''),
        categoryId: initialData.categoryId || '',
        categoryName: initialData.categoryName || '',
        authorName: initialData.authorName || currentUser?.name || 'Dr. Naveen Ellangala',
        authorRole: initialData.authorRole || currentUser?.role || 'Founder & Positive Psychologist',
        authorAvatar: initialData.authorAvatar !== undefined ? initialData.authorAvatar : (currentUser?.avatar || ''),
        postType: initialData.postType || 'text',
        aspectRatio: initialData.aspectRatio || '16:9',
        mediaUrls: Array.isArray(initialData.mediaUrls) ? initialData.mediaUrls : [],
        externalMediaUrl: initialData.externalMediaUrl || '',
        relatedCourseSlug: initialData.relatedCourseSlug || '',
        relatedCourseTitle: initialData.relatedCourseTitle || '',
        relatedEventId: initialData.relatedEventId || '',
        relatedEventTitle: initialData.relatedEventTitle || '',
        status: initialData.status || 'published',
        isPinned: Boolean(initialData.isPinned),
        scheduledFor: sched
      });
    }
  }, [initialData]);

  const contentText = feedPostPlainText(formData.content).trim();
  const contentWords = contentText ? contentText.split(/\s+/).length : 0;

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // 5MB maximum file limit check (5 * 1024 * 1024 bytes)
    const MAX_SIZE_BYTES = 5 * 1024 * 1024;
    const oversizedFiles = files.filter(f => f.size > MAX_SIZE_BYTES);
    if (oversizedFiles.length > 0) {
      const oversizedInfo = oversizedFiles.map(f => `"${f.name}" (${(f.size / (1024 * 1024)).toFixed(2)}MB)`).join(', ');
      setUploadError(`Maximum allowed file size is 5MB. The following file(s) exceed 5MB: ${oversizedInfo}. Please select files up to 5MB.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    setUploadError('');

    try {
      const uploadResults = await communityAdminService.uploadMediaFiles(files);

      setFormData(prev => {
        const nextMedia = [...prev.mediaUrls, ...uploadResults];
        let nextType = prev.postType;
        if (nextMedia.length > 1) nextType = 'gallery';
        else if (nextMedia.length === 1) nextType = nextMedia[0].mediaType === 'audio' ? 'audio' : (nextMedia[0].mediaType === 'video' ? 'video' : 'single_image');
        return {
          ...prev,
          mediaUrls: nextMedia,
          postType: nextType,
          aspectRatio: prev.aspectRatio || '16:9'
        };
      });
    } catch (err) {
      setUploadError(err.message || 'File upload failed. Maximum size is 5MB per file.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveMedia = (idxToRemove) => {
    setFormData(prev => {
      const nextMedia = prev.mediaUrls.filter((_, idx) => idx !== idxToRemove);
      let nextType = nextMedia.length === 0 ? 'text' : (nextMedia.length === 1 ? 'single_image' : 'gallery');
      return {
        ...prev,
        mediaUrls: nextMedia,
        postType: nextType
      };
    });
  };

  const handleAddNewTag = () => {
    const trimmed = newTagInput.trim();
    if (!trimmed) return;
    if (!availableTags.includes(trimmed)) {
      const updated = [...availableTags, trimmed];
      setAvailableTags(updated);
      try {
        localStorage.setItem('ellangala_community_custom_tags', JSON.stringify(updated));
      } catch (_) {}
    }
    const tagSlug = 'tag-' + trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    setFormData(prev => ({
      ...prev,
      categoryName: trimmed,
      categoryId: tagSlug
    }));
    setNewTagInput('');
    setIsAddingTag(false);
  };


  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (!formData.title.trim()) {
      setValidationError('Please provide a post title.');
      return;
    }
    if (!feedPostPlainText(formData.content).trim()) {
      setValidationError('Please write the post text.');
      return;
    }
    if (formData.status === 'scheduled' && !formData.scheduledFor) {
      setValidationError('Please choose when to publish the scheduled post.');
      return;
    }

    let finalMedia = [...formData.mediaUrls];
    if (formData.externalMediaUrl.trim() && (formData.postType === 'video' || formData.postType === 'audio')) {
      finalMedia.unshift({
        id: `ext-${Date.now()}`,
        mediaType: formData.postType,
        mediaUrl: formData.externalMediaUrl.trim(),
        caption: formData.title
      });
    }

    const hasMedia = finalMedia.length > 0 ||
                     Boolean(formData.externalMediaUrl.trim()) ||
                     formData.postType !== 'text';

    if (hasMedia && !formData.aspectRatio) {
      setValidationError('Please choose a frame shape for the media.');
      return;
    }

    const payload = {
      ...formData,
      // Clean editor HTML (non-breaking spaces, empty paragraphs, cursor marker).
      content: normalizeArticleHtml(formData.content),
      categoryId: formData.categoryId || 'cat-mindgym',
      categoryName: formData.categoryName || 'Positive MindGym',
      authorName: POST_AUTHOR,
      mediaUrls: finalMedia,
      aspectRatio: formData.aspectRatio || '16:9',
      scheduledFor: formData.status === 'scheduled' && formData.scheduledFor
        ? istInputToIso(formData.scheduledFor)
        : null
    };

    onSubmit(payload);
  };

  const postTypeOptions = [
    { type: 'text', label: 'Text', icon: FileText },
    { type: 'single_image', label: 'Image', icon: ImageIcon },
    { type: 'gallery', label: 'Gallery', icon: Images },
    { type: 'video', label: 'Video', icon: Video },
    { type: 'audio', label: 'Audio', icon: Music }
  ];

  const authorInitials = ((POST_AUTHOR).split(' ').filter(Boolean).map(p => p[0]).slice(-2).join('') || 'NE').toUpperCase();

  const showRatio = formData.postType !== 'text' || formData.mediaUrls.length > 0;
  const previewRatio = formData.aspectRatio === '1:1' ? '1 / 1' : formData.aspectRatio === '4:5' ? '4 / 5' : formData.aspectRatio === '9:16' ? '9 / 16' : '16 / 9';
  const previewMaxWidth = formData.aspectRatio === '9:16' ? 240 : formData.aspectRatio === '4:5' ? 320 : formData.aspectRatio === '1:1' ? 360 : '100%';
  const saveLabel = isSubmitting
    ? 'Saving…'
    : initialData
      ? 'Save changes'
      : formData.status === 'draft' ? 'Save draft' : formData.status === 'scheduled' ? 'Schedule post' : 'Publish post';

  return (
    <form onSubmit={handleSubmit} noValidate>
      {validationError && (
        <div className="feed-notice feed-notice--error" role="alert">
          <AlertCircle size={16} /> {validationError}
        </div>
      )}

      <div className="admin-split">
        <div className="admin-stack">
          <div className="admin-card">
            <div className="admin-card__body feed-fields">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="post-title">Title</label>
                <input
                  id="post-title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Bhagavad Gita for a Meaningful Life – Series 8"
                  className="admin-input"
                />
              </div>

              <div className="admin-form-group">
                <div className="feed-form-labelrow">
                  <label className="admin-label" htmlFor="post-body">Post</label>
                  <span className="feed-editor__count">{contentWords} {contentWords === 1 ? 'word' : 'words'}</span>
                </div>
                {/* Rich-text editor in the feed's own font and size (see .feed-editor in admin.css). */}
                <div className="feed-editor" id="post-body">
                  <ReactQuill
                    theme="snow"
                    value={formData.content}
                    onChange={(html) => setFormData(prev => ({ ...prev, content: html }))}
                    modules={FEED_QUILL_MODULES}
                    placeholder="Share a reflection, a quote or an announcement…"
                  />
                </div>
                <p className="feed-editor__hint">Select text to make it <strong>bold</strong>, or use the list buttons for points. Press Enter twice for a new paragraph.</p>
              </div>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card__header">
              <div>
                <h2 className="admin-card__title">Media</h2>
                <div className="admin-card__sub">Optional: a poster, photos, a video or an audio reflection</div>
              </div>
            </div>
            <div className="admin-card__body feed-fields">
              <div className="admin-form-group">
                <span className="admin-label">Format</span>
                <div className="feed-type-picker" role="group" aria-label="Post format">
                  {postTypeOptions.map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        aria-pressed={formData.postType === item.type}
                        onClick={() => setFormData(prev => ({ ...prev, postType: item.type, aspectRatio: prev.aspectRatio || '16:9' }))}
                      >
                        <Icon size={15} aria-hidden="true" /> {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(formData.postType === 'video' || formData.postType === 'audio') && (
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="post-ext-url">
                    {formData.postType === 'video' ? 'Video link' : 'Audio link'} <span className="admin-hint">(or upload a file below)</span>
                  </label>
                  <input
                    id="post-ext-url"
                    type="url"
                    className="admin-input"
                    placeholder={formData.postType === 'video' ? 'https://www.youtube.com/watch?v=…' : 'https://example.com/audio.mp3'}
                    value={formData.externalMediaUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, externalMediaUrl: e.target.value }))}
                  />
                </div>
              )}

              {showRatio && (
                <div className="admin-form-group">
                  <span className="admin-label">Frame shape</span>
                  <div className="feed-ratio-grid" role="group" aria-label="Frame shape">
                    {aspectRatioOptions.map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={(formData.aspectRatio || '16:9') === opt.value}
                        onClick={() => {
                          setFormData(prev => ({ ...prev, aspectRatio: opt.value, postType: prev.postType === 'text' ? 'single_image' : prev.postType }));
                          setValidationError('');
                        }}
                      >
                        <span className={`feed-ratio-shape feed-ratio-shape--${opt.value.replace(':', '-')}`} aria-hidden="true" />
                        <span className="feed-ratio-text">
                          <strong>{opt.label}</strong>
                          <span>{opt.desc}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="admin-form-group">
                <span className="admin-label">Files</span>
                <button type="button" className="feed-dropzone" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                  <Upload size={18} aria-hidden="true" />
                  <span className="feed-dropzone__title">{isUploading ? 'Uploading…' : 'Choose files to attach'}</span>
                  <span className="admin-hint">JPEG, PNG, WebP, MP4 or MP3 · up to 5 MB each · several images make a gallery</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/mp4,audio/mp3,audio/wav"
                  hidden
                  onChange={handleFileUpload}
                />
                {uploadError && <div className="feed-notice feed-notice--error" role="alert" style={{ margin: '4px 0 0' }}><AlertCircle size={16} /> {uploadError}</div>}
              </div>

              {formData.mediaUrls.length > 0 && (
                <div className="feed-media-grid">
                  {formData.mediaUrls.map((item, idx) => (
                    <div key={item.id || idx} className="feed-media-item">
                      {item.mediaType === 'video' ? (
                        <span className="feed-media-item__icon feed-media-item__icon--dark"><Video size={22} /></span>
                      ) : item.mediaType === 'audio' ? (
                        <span className="feed-media-item__icon"><Music size={22} /></span>
                      ) : (
                        <img src={item.mediaUrl} alt="" />
                      )}
                      <button type="button" className="feed-media-item__remove" onClick={() => handleRemoveMedia(idx)} aria-label="Remove file" title="Remove">
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="admin-stack feed-form-side">
          <div className="admin-card">
            <div className="admin-card__header"><h2 className="admin-card__title">Publishing</h2></div>
            <div className="admin-card__body feed-fields">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="post-status">Status</label>
                <select
                  id="post-status"
                  className="admin-select"
                  value={formData.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value;
                    setFormData(prev => ({
                      ...prev,
                      status: nextStatus,
                      scheduledFor: (nextStatus === 'scheduled' && !prev.scheduledFor)
                        ? toIstInputDateTime(new Date(Date.now() + 30 * 60 * 1000))
                        : prev.scheduledFor
                    }));
                  }}
                >
                  <option value="published">Publish now</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Schedule</option>
                </select>
              </div>

              {formData.status === 'scheduled' && (
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="post-schedule"><Clock size={13} /> Publish at (IST)</label>
                  <input
                    id="post-schedule"
                    type="datetime-local"
                    className="admin-input"
                    value={formData.scheduledFor}
                    onChange={(e) => setFormData(prev => ({ ...prev, scheduledFor: e.target.value }))}
                    required
                  />
                </div>
              )}

              <label className="feed-switch">
                <input
                  type="checkbox"
                  checked={formData.isPinned}
                  onChange={(e) => setFormData(prev => ({ ...prev, isPinned: e.target.checked }))}
                />
                <span className="feed-switch__track" aria-hidden="true" />
                <span className="feed-switch__text">
                  <strong>Pin to top</strong>
                  <span>Keeps this post first in the feed</span>
                </span>
              </label>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Topic</h2>
              {!isAddingTag && (
                <button type="button" className="admin-btn admin-btn--sm admin-btn--ghost" onClick={() => { setIsAddingTag(true); setNewTagInput(''); }}>
                  <Plus size={14} /> New topic
                </button>
              )}
            </div>
            <div className="admin-card__body feed-fields">
              {!isAddingTag ? (
                <select
                  className="admin-select"
                  aria-label="Topic"
                  value={formData.categoryName || 'Daily Positive Wisdom'}
                  onChange={(e) => {
                    if (e.target.value === '__add_new__') {
                      setIsAddingTag(true);
                      setNewTagInput('');
                    } else {
                      const val = e.target.value;
                      const tagSlug = 'tag-' + val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                      setFormData(prev => ({ ...prev, categoryName: val, categoryId: tagSlug }));
                    }
                  }}
                >
                  {availableTags.map(tag => (
                    <option key={tag} value={tag}>{tag}</option>
                  ))}
                  <option value="__add_new__">+ New topic…</option>
                </select>
              ) : (
                <div className="feed-newtag">
                  <input
                    type="text"
                    autoFocus
                    className="admin-input"
                    aria-label="New topic name"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    placeholder="e.g. Life Reflections"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); handleAddNewTag(); }
                      else if (e.key === 'Escape') { setIsAddingTag(false); setNewTagInput(''); }
                    }}
                  />
                  <div className="feed-newtag__actions">
                    <button type="button" className="admin-btn admin-btn--sm admin-btn--ghost" onClick={() => { setIsAddingTag(false); setNewTagInput(''); }}>Cancel</button>
                    <button type="button" className="admin-btn admin-btn--sm admin-btn--primary" onClick={handleAddNewTag}>Add topic</button>
                  </div>
                </div>
              )}
              <span className="admin-hint">Shown next to the date on the post.</span>
            </div>
          </div>

          <div className="feed-form-readonly">
            {formData.authorAvatar
              ? <img src={formData.authorAvatar} alt="" className="admin-avatar" />
              : <span className="admin-avatar admin-avatar--initials">{authorInitials}</span>}
            <span>Posted as <strong>{POST_AUTHOR}</strong></span>
          </div>
        </div>
      </div>

      <div className="admin-savebar">
        <span className={`admin-savebar__note${validationError ? ' is-error' : ''}`}>
          {validationError || (initialData ? 'Saving updates the post on the feed.' : 'Preview the card before publishing.')}
        </span>
        <button type="button" onClick={() => navigate('/admin/feed')} className="admin-btn admin-btn--ghost">Cancel</button>
        <button type="button" onClick={() => setShowPreviewModal(true)} className="admin-btn">
          <Eye size={15} /> Preview
        </button>
        <button type="submit" disabled={isSubmitting} className="admin-btn admin-btn--primary">
          <Check size={16} /> {saveLabel}
        </button>
      </div>

      {showPreviewModal && (
        <div className="admin-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowPreviewModal(false); }}>
          <div className="admin-modal" style={{ maxWidth: 620 }} role="dialog" aria-modal="true" aria-labelledby="post-preview-title">
            <div className="feed-modal__head">
              <h2 id="post-preview-title" className="feed-modal__title">Preview</h2>
              <button type="button" className="admin-icon-btn" onClick={() => setShowPreviewModal(false)} aria-label="Close preview"><X size={18} /></button>
            </div>
            <div className="admin-modal__body" style={{ paddingTop: 16 }}>
              <article className="feed-preview-post">
                <div className="feed-preview-post__head">
                  {formData.authorAvatar
                    ? <img src={formData.authorAvatar} alt="" className="feed-preview-post__avatar" />
                    : <span className="feed-preview-post__avatar admin-avatar--initials">{authorInitials}</span>}
                  <div>
                    <div className="feed-preview-post__name">
                      {POST_AUTHOR}
                      {formData.isPinned && <span className="admin-chip"><Pin size={11} /> Pinned</span>}
                    </div>
                    <div className="feed-comment__time">Just now · {formData.categoryName || 'Announcement'}</div>
                  </div>
                </div>
                <h3 className="feed-preview-post__title">{formData.title || 'Untitled post'}</h3>
                {feedPostPlainText(formData.content).trim()
                  ? <CommunityPostBody content={formData.content} collapsible={false} />
                  : <p className="admin-hint" style={{ margin: 0 }}>Your text will appear here.</p>}
                {formData.mediaUrls.length > 0 && (
                  <div className="feed-preview-post__media" style={{ aspectRatio: previewRatio, maxWidth: previewMaxWidth }}>
                    {formData.postType === 'video' || formData.mediaUrls[0]?.mediaType === 'video'
                      ? <video controls src={formData.mediaUrls[0]?.mediaUrl} />
                      : <img src={formData.mediaUrls[0]?.mediaUrl} alt="" />}
                  </div>
                )}
              </article>
            </div>
            <div className="admin-modal__foot">
              <button type="button" onClick={() => setShowPreviewModal(false)} className="admin-btn">Close</button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
