import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import ActionMenu from '../components/ActionMenu';
import EmptyState from '../components/EmptyState';
import { communityAdminService } from '../services/communityAdminService';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  MessageSquareShare,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Pin,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  MessageSquare,
  ThumbsUp,
  Image as ImageIcon,
  Images,
  Video,
  Music,
  FileText,
  AlertTriangle,
  X,
  Check,
  Reply,
  Send,
  Sparkles,
  Upload,
  RefreshCw,
  CheckCircle,
  Layout
} from 'lucide-react';
import { hexToRgb } from '../../features/community/components/CommunityWelcomeBanner';
import { feedPostExcerpt, feedPostPlainText } from '../../shared/feedPostBody';
import '../styles/pages/feed.css';

export default function CommunityAdminPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') === 'quote-card'
    ? 'quote-card'
    : searchParams.get('tab') === 'hero-banner'
      ? 'hero-banner'
      : 'posts';
  const [activeTab, setActiveTab] = useState(initialTab); // 'posts' | 'comments' | 'quote-card' | 'hero-banner'

  useEffect(() => {
    const tab = new URLSearchParams(location.search).get('tab');
    if (tab === 'quote-card') {
      setActiveTab('quote-card');
    } else if (tab === 'hero-banner') {
      setActiveTab('hero-banner');
    }
  }, [location.search]);

  // Quote Poster Card state & handlers
  const [quoteCardData, setQuoteCardData] = useState({
    quote: 'A calmer mind creates a brighter life.',
    author: 'DR. NAVEEN ELLANGALA',
    imageUrl: '/assets/images/community/mountain-quote-bg.jpg'
  });
  const [quoteCardLoading, setQuoteCardLoading] = useState(false);
  const [quoteCardSaving, setQuoteCardSaving] = useState(false);
  const [quoteCardSuccess, setQuoteCardSuccess] = useState('');
  const [quoteCardError, setQuoteCardError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const quoteImageInputRef = useRef(null);

  const loadQuoteCard = async () => {
    try {
      setQuoteCardLoading(true);
      const data = await communityAdminService.getQuoteCard();
      if (data) {
        setQuoteCardData({
          quote: data.quote || 'A calmer mind creates a brighter life.',
          author: data.author || 'DR. NAVEEN ELLANGALA',
          imageUrl: data.imageUrl || '/assets/images/community/mountain-quote-bg.jpg'
        });
      }
    } catch (err) {
      console.error('Error loading quote card:', err);
    } finally {
      setQuoteCardLoading(false);
    }
  };

  useEffect(() => {
    loadQuoteCard();
  }, []);

  const handleSaveQuoteCard = async (e) => {
    if (e) e.preventDefault();
    try {
      setQuoteCardSaving(true);
      setQuoteCardError('');
      setQuoteCardSuccess('');
      const res = await communityAdminService.updateQuoteCard({
        quote: quoteCardData.quote,
        author: quoteCardData.author,
        imageUrl: quoteCardData.imageUrl
      });
      if (res?.quoteCard) {
        setQuoteCardData(res.quoteCard);
      }
      setQuoteCardSuccess('Quote card saved. It is live on the feed.');
      setTimeout(() => setQuoteCardSuccess(''), 4000);
    } catch (err) {
      setQuoteCardError(err.message || 'Failed to save quote card.');
    } finally {
      setQuoteCardSaving(false);
    }
  };

  const handleQuoteImageFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      setQuoteCardError('');
      const uploadedUrl = await communityAdminService.uploadQuoteCardImage(file);
      setQuoteCardData((prev) => ({ ...prev, imageUrl: uploadedUrl }));
      setQuoteCardSuccess('Image uploaded. Save to put it live.');
      setTimeout(() => setQuoteCardSuccess(''), 4000);
    } catch (err) {
      setQuoteCardError(err.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      if (quoteImageInputRef.current) quoteImageInputRef.current.value = '';
    }
  };

  const handleResetQuoteCardDefault = () => {
    if (window.confirm('Reset this poster card to the default mountain artwork and Dr. Naveen Ellangala quote?')) {
      setQuoteCardData({
        quote: 'A calmer mind creates a brighter life.',
        author: 'DR. NAVEEN ELLANGALA',
        imageUrl: '/assets/images/community/mountain-quote-bg.jpg'
      });
      setQuoteCardSuccess('Reset to the default quote and image. Save to put it live.');
    }
  };

  const [heroBannerData, setHeroBannerData] = useState({
    heading: "Welcome to the\nEllangala Feed",
    subheading: "Learn, reflect, and grow with Dr. Naveen Ellangala.",
    imageUrl: "/assets/images/community/founder-feed-hero.png",
    gradientColor: "#FFFDF8",
    textColorMode: "auto"
  });
  const [heroBannerLoading, setHeroBannerLoading] = useState(false);
  const [heroBannerSaving, setHeroBannerSaving] = useState(false);
  const [heroBannerSuccess, setHeroBannerSuccess] = useState('');
  const [heroBannerError, setHeroBannerError] = useState('');
  const [uploadingHeroImage, setUploadingHeroImage] = useState(false);
  const heroImageInputRef = useRef(null);

  const loadHeroBanner = async () => {
    try {
      setHeroBannerLoading(true);
      const data = await communityAdminService.getHeroBanner();
      if (data) {
        setHeroBannerData({
          heading: data.heading || "Welcome to the\nEllangala Feed",
          subheading: data.subheading || "Learn, reflect, and grow with Dr. Naveen Ellangala.",
          imageUrl: data.imageUrl || "/assets/images/community/founder-feed-hero.png",
          gradientColor: data.gradientColor || "#FFFDF8",
          textColorMode: data.textColorMode || "auto"
        });
      }
    } catch (err) {
      console.error('Error loading hero banner:', err);
    } finally {
      setHeroBannerLoading(false);
    }
  };

  useEffect(() => {
    loadHeroBanner();
  }, []);

  const handleSaveHeroBanner = async (e) => {
    if (e) e.preventDefault();
    try {
      setHeroBannerSaving(true);
      setHeroBannerError('');
      setHeroBannerSuccess('');
      const res = await communityAdminService.updateHeroBanner(heroBannerData);
      if (res?.heroBanner) {
        setHeroBannerData(res.heroBanner);
      }
      setHeroBannerSuccess('Banner saved. It is live on the feed.');
      setTimeout(() => setHeroBannerSuccess(''), 4500);
    } catch (err) {
      setHeroBannerError(err.message || 'Failed to save hero banner.');
    } finally {
      setHeroBannerSaving(false);
    }
  };

  const handleHeroImageFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingHeroImage(true);
      setHeroBannerError('');
      const uploadedUrl = await communityAdminService.uploadHeroBannerImage(file);
      setHeroBannerData(prev => ({ ...prev, imageUrl: uploadedUrl }));
      setHeroBannerSuccess('Photo uploaded. Save to put it live.');
      setTimeout(() => setHeroBannerSuccess(''), 4500);
    } catch (err) {
      setHeroBannerError(err.message || 'Hero image upload failed.');
    } finally {
      setUploadingHeroImage(false);
      if (heroImageInputRef.current) heroImageInputRef.current.value = '';
    }
  };

  const handleResetHeroBannerDefault = () => {
    if (window.confirm('Reset the feed hero banner to original defaults (Founder photograph, default text & Warm Sand gradient)?')) {
      setHeroBannerData({
        heading: "Welcome to the\nEllangala Feed",
        subheading: "Learn, reflect, and grow with Dr. Naveen Ellangala.",
        imageUrl: "/assets/images/community/founder-feed-hero.png",
        gradientColor: "#FFFDF8",
        textColorMode: "auto"
      });
      setHeroBannerSuccess('Reset to the default banner. Save to put it live.');
    }
  };

  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters for Posts
  const [postSearch, setPostSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Filters for Comments
  const [commentStatusFilter, setCommentStatusFilter] = useState('all');

  // Modal States
  const [deleteModalPost, setDeleteModalPost] = useState(null);
  const [deleteModalComment, setDeleteModalComment] = useState(null);

  // Dedicated Post Comments & Reply Modal State
  const { currentUser: adminUser } = useAdminAuth();
  const [selectedPostDetails, setSelectedPostDetails] = useState(null);
  const [postComments, setPostComments] = useState([]);
  const [loadingPostComments, setLoadingPostComments] = useState(false);
  const [adminReplyText, setAdminReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [replySuccessMsg, setReplySuccessMsg] = useState('');
  const [replyingToComment, setReplyingToComment] = useState(null);
  const replyInputRef = useRef(null);

  // Quick Comment Reply Modal State
  const [quickReplyComment, setQuickReplyComment] = useState(null);
  const [quickReplyText, setQuickReplyText] = useState('');
  const [isSubmittingQuickReply, setIsSubmittingQuickReply] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cats, postsRes, commentsRes] = await Promise.all([
        communityAdminService.getCategories(),
        communityAdminService.getPosts({ status: 'all', limit: 100 }),
        communityAdminService.getComments({ status: 'all', limit: 100 })
      ]);
      setCategories(cats || []);
      setPosts(postsRes.posts || []);
      setComments(commentsRes.comments || []);
    } catch (err) {
      console.error('Error loading community admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Open post and load its specific comments
  const handleOpenPostComments = async (post) => {
    setSelectedPostDetails(post);
    setAdminReplyText('');
    setReplySuccessMsg('');
    setReplyingToComment(null);
    setLoadingPostComments(true);
    try {
      const res = await communityAdminService.getComments({ postId: post.id, limit: 100 });
      setPostComments(res.comments || []);
    } catch (err) {
      console.error('Error loading comments for post:', err);
    } finally {
      setLoadingPostComments(false);
    }
  };

  // Submit Admin reply to post / comment
  const handlePostAdminReply = async (e) => {
    if (e) e.preventDefault();
    if (!selectedPostDetails || !adminReplyText.trim()) return;

    setIsSubmittingReply(true);
    setReplySuccessMsg('');

    try {
      const authorName = adminUser?.name || 'Dr. Naveen Ellangala';
      const authorEmail = adminUser?.email || 'admin@ellangala.com';

      const newComment = await communityAdminService.postComment(selectedPostDetails.id, {
        authorName,
        authorEmail,
        content: adminReplyText.trim()
      });

      setPostComments(prev => [...prev, newComment]);
      setAdminReplyText('');
      setReplyingToComment(null);
      setReplySuccessMsg('Reply posted.');
      setTimeout(() => setReplySuccessMsg(''), 3500);

      // Increment commentsCount in table and add to global comments queue
      setPosts(prevPosts =>
        prevPosts.map(p =>
          p.id === selectedPostDetails.id
            ? { ...p, commentsCount: (p.commentsCount || 0) + 1 }
            : p
        )
      );
      setComments(prev => [newComment, ...prev]);
    } catch (err) {
      alert(err.message || 'Failed to post reply.');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  // Delete a specific comment directly from post modal
  const handleDeletePostComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to permanently delete this comment?')) return;
    try {
      await communityAdminService.deleteComment(commentId);
      setPostComments(prev => prev.filter(c => c.id !== commentId));
      setComments(prev => prev.filter(c => c.id !== commentId));
      setPosts(prevPosts =>
        prevPosts.map(p =>
          p.id === selectedPostDetails?.id
            ? { ...p, commentsCount: Math.max(0, (p.commentsCount || 1) - 1) }
            : p
        )
      );
    } catch (err) {
      alert(err.message || 'Failed to delete comment.');
    }
  };

  // Open Quick Reply modal for any comment
  const handleOpenReplyModal = (comment) => {
    setQuickReplyComment(comment);
    setQuickReplyText(`@${comment.authorName} `);
  };

  // Submit Quick Reply from comment table
  const handleSubmitQuickReply = async (e) => {
    if (e) e.preventDefault();
    if (!quickReplyComment || !quickReplyText.trim()) return;

    setIsSubmittingQuickReply(true);
    try {
      const authorName = adminUser?.name || 'Dr. Naveen Ellangala';
      const authorEmail = adminUser?.email || 'admin@ellangala.com';
      const targetPostId = quickReplyComment.postId || posts[0]?.id || 'post-seed-001';

      const newComment = await communityAdminService.postComment(targetPostId, {
        authorName,
        authorEmail,
        content: quickReplyText.trim()
      });

      setComments(prev => [newComment, ...prev]);
      setPosts(prevPosts =>
        prevPosts.map(p =>
          p.id === targetPostId
            ? { ...p, commentsCount: (p.commentsCount || 0) + 1 }
            : p
        )
      );

      if (selectedPostDetails?.id === targetPostId) {
        setPostComments(prev => [...prev, newComment]);
      }

      setQuickReplyComment(null);
      setQuickReplyText('');
    } catch (err) {
      alert(err.message || 'Failed to submit reply.');
    } finally {
      setIsSubmittingQuickReply(false);
    }
  };

  // Post Actions
  const handleTogglePin = async (post) => {
    try {
      await communityAdminService.togglePin(post.id, !post.isPinned);
      loadData();
    } catch (err) {
      alert(err.message || 'Error updating pin status.');
    }
  };

  const handleDeletePost = async () => {
    if (!deleteModalPost) return;
    try {
      await communityAdminService.deletePost(deleteModalPost.id);
      setDeleteModalPost(null);
      loadData();
    } catch (err) {
      alert(err.message || 'Error deleting post.');
    }
  };

  // Comment Actions
  const handleUpdateCommentStatus = async (commentId, newStatus) => {
    try {
      await communityAdminService.updateCommentStatus(commentId, newStatus);
      loadData();
    } catch (err) {
      alert(err.message || 'Error updating comment status.');
    }
  };

  const handleDeleteComment = async () => {
    if (!deleteModalComment) return;
    try {
      await communityAdminService.deleteComment(deleteModalComment.id);
      setDeleteModalComment(null);
      loadData();
    } catch (err) {
      alert(err.message || 'Error deleting comment.');
    }
  };

  // Filtered Posts
  const filteredPosts = posts.filter(p => {
    const matchesSearch =
      p.title.toLowerCase().includes(postSearch.toLowerCase()) ||
      feedPostPlainText(p.content).toLowerCase().includes(postSearch.toLowerCase());
    const matchesCat = categoryFilter === 'all' || p.categoryId === categoryFilter || p.categoryName === categoryFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'pinned' ? p.isPinned : p.status === statusFilter);
    return matchesSearch && matchesCat && matchesStatus;
  });

  // Filtered Comments
  const filteredComments = comments.filter(c => {
    if (commentStatusFilter === 'all') return true;
    if (commentStatusFilter === 'hidden') return c.status !== 'approved';
    return c.status === commentStatusFilter;
  });

  // Metrics
  const totalPosts = posts.length;
  const publishedPosts = posts.filter(p => p.status === 'published').length;
  const scheduledPosts = posts.filter(p => p.status === 'scheduled').length;
  const totalComments = comments.length;

  const hiddenComments = comments.filter(c => c.status !== 'approved').length;
  const postTitleById = posts.reduce((acc, p) => { acc[p.id] = p.title; return acc; }, {});

  const switchTab = (tab) => {
    setActiveTab(tab);
    const query = tab === 'quote-card' || tab === 'hero-banner' ? `?tab=${tab}` : '';
    navigate(`/admin/feed${query}`, { replace: true });
  };

  const showPosts = (status) => {
    setStatusFilter(status);
    switchTab('posts');
  };

  const heroRgb = hexToRgb(heroBannerData.gradientColor || '#FFFDF8');
  const heroDarkText = heroBannerData.textColorMode === 'dark'
    ? true
    : heroBannerData.textColorMode === 'light' ? false : !heroRgb.isDark;
  const heroGradient = `linear-gradient(90deg, rgba(${heroRgb.r}, ${heroRgb.g}, ${heroRgb.b}, 0.96) 0%, rgba(${heroRgb.r}, ${heroRgb.g}, ${heroRgb.b}, 0.90) 45%, rgba(${heroRgb.r}, ${heroRgb.g}, ${heroRgb.b}, 0.35) 68%, rgba(${heroRgb.r}, ${heroRgb.g}, ${heroRgb.b}, 0) 100%)`;

  const closePostDetails = () => {
    setSelectedPostDetails(null);
    setReplyingToComment(null);
    setAdminReplyText('');
  };

  const tabs = [
    { id: 'posts', label: 'Posts', icon: MessageSquareShare, count: posts.length },
    { id: 'comments', label: 'Comments', icon: MessageSquare, count: comments.length },
    { id: 'hero-banner', label: 'Hero banner', icon: Layout },
    { id: 'quote-card', label: 'Quote card', icon: Sparkles }
  ];

  return (
    <AdminLayout
      title="Feed"
      subtitle="Posts and comments on the community feed, plus its hero banner and quote card."
      action={
        <button type="button" onClick={() => navigate('/admin/feed/new')} className="admin-btn admin-btn--primary">
          <Plus size={16} /> New post
        </button>
      }
    >
      <div className="admin-stats-grid">
        <StatCard title="All posts" value={totalPosts} icon={MessageSquareShare} color="#175CD3" bgColor="#EFF8FF"
          onClick={() => showPosts('all')} active={activeTab === 'posts' && statusFilter === 'all'} />
        <StatCard title="Published" value={publishedPosts} icon={CheckCircle2} color="#067647" bgColor="#ECFDF3"
          onClick={() => showPosts('published')} active={activeTab === 'posts' && statusFilter === 'published'} />
        <StatCard title="Scheduled" value={scheduledPosts} icon={Clock} color="#5925DC" bgColor="#F4F3FF"
          onClick={() => showPosts('scheduled')} active={activeTab === 'posts' && statusFilter === 'scheduled'} />
        <StatCard title="Comments" value={totalComments} icon={MessageSquare} color="#B54708" bgColor="#FFFAEB"
          subtitle={hiddenComments ? `${hiddenComments} hidden` : undefined}
          onClick={() => switchTab('comments')} active={activeTab === 'comments'} />
      </div>

      <div className="admin-tabs feed-tabs" role="tablist" aria-label="Feed sections">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={`admin-tab-btn${activeTab === id ? ' active' : ''}`}
            onClick={() => switchTab(id)}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
            {typeof count === 'number' && <span className="admin-tab-count">{count}</span>}
          </button>
        ))}
      </div>

      {/* POSTS */}
      {activeTab === 'posts' && (
        <div className="admin-card">
          <div className="admin-toolbar feed-toolbar">
            <div className="admin-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search title or text"
                aria-label="Search posts"
                value={postSearch}
                onChange={(e) => setPostSearch(e.target.value)}
                className="admin-input"
              />
            </div>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="admin-select" aria-label="Channel">
              <option value="all">All channels</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="admin-select" aria-label="Status">
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
              <option value="scheduled">Scheduled</option>
              <option value="pinned">Pinned only</option>
            </select>
            <span className="admin-toolbar__spacer" />
            <span className="admin-hint">{filteredPosts.length} of {posts.length}</span>
          </div>

          {loading ? (
            <div className="admin-empty">Loading posts…</div>
          ) : filteredPosts.length === 0 ? (
            <EmptyState
              bare
              icon={MessageSquareShare}
              title={posts.length ? 'No posts match these filters' : 'No posts yet'}
              description={posts.length ? 'Try a different search, channel or status.' : 'Write the first post for the community feed.'}
              action={posts.length ? null : (
                <button type="button" className="admin-btn admin-btn--primary" onClick={() => navigate('/admin/feed/new')}>
                  <Plus size={16} /> New post
                </button>
              )}
            />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-table--actions admin-table--cards feed-posts-table">
                <thead>
                  <tr>
                    <th className="feed-col-post">Post</th>
                    <th>Type</th>
                    <th>Channel</th>
                    <th>Status</th>
                    <th>Engagement</th>
                    <th>Published</th>
                    <th><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPosts.map(post => {
                    const type = POST_TYPES[post.postType] || POST_TYPES.text;
                    const TypeIcon = type.icon;
                    return (
                      <tr key={post.id}>
                        <td className="feed-col-post">
                          <div className="cell-title">
                            {post.isPinned && <Pin size={14} className="feed-pin-mark" aria-label="Pinned" />}
                            <span>
                              <button type="button" className="feed-title-btn admin-clamp-2" onClick={() => handleOpenPostComments(post)} title="Open post and comments">
                                {post.title}
                              </button>
                            </span>
                          </div>
                          <div className="cell-sub admin-clamp-1">{feedPostExcerpt(post.content, 140)}</div>
                        </td>
                        <td data-label="Type">
                          <span className="feed-type"><TypeIcon size={15} aria-hidden="true" />{type.label}</span>
                        </td>
                        <td data-label="Channel">
                          <span className="admin-chip feed-channel" title={post.categoryName || 'General'}>{post.categoryName || 'General'}</span>
                        </td>
                        <td data-label="Status">
                          <div>
                            <StatusBadge status={post.status} />
                            {post.status === 'scheduled' && post.scheduledFor && (
                              <span className="feed-sched">{formatIstDateTime(post.scheduledFor)}</span>
                            )}
                          </div>
                        </td>
                        <td data-label="Engagement">
                          <span className="feed-engagement">
                            <span className="feed-engagement__item" title="Likes"><ThumbsUp size={14} aria-hidden="true" />{post.likesCount || 0}</span>
                            <button type="button" className="feed-engagement__item" onClick={() => handleOpenPostComments(post)} title="View comments" aria-label={`${post.commentsCount || 0} comments — view`}>
                              <MessageSquare size={14} aria-hidden="true" />{post.commentsCount || 0}
                            </button>
                          </span>
                        </td>
                        <td data-label="Published" className="cell-nowrap cell-muted">
                          {formatShortDate(post.publishedAt)}
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              onClick={() => handleTogglePin(post)}
                              className={`admin-action-btn admin-action-btn--gold${post.isPinned ? ' is-on' : ''}`}
                              title={post.isPinned ? 'Unpin' : 'Pin to top of feed'}
                              aria-label={post.isPinned ? `Unpin ${post.title}` : `Pin ${post.title}`}
                              aria-pressed={!!post.isPinned}
                            >
                              <Pin size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/feed/${post.id}/edit`)}
                              className="admin-action-btn admin-action-btn--primary"
                              title="Edit"
                              aria-label={`Edit ${post.title}`}
                            >
                              <Edit size={16} />
                            </button>
                            <ActionMenu
                              label={`More actions for ${post.title}`}
                              items={[
                                { label: 'View post & comments', icon: Eye, onClick: () => handleOpenPostComments(post) },
                                post.status === 'published' ? { label: 'Open on live feed', icon: ExternalLink, href: `/feed/posts/${post.id}` } : null,
                                { divider: true },
                                { label: 'Delete post', icon: Trash2, danger: true, onClick: () => setDeleteModalPost(post) }
                              ]}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* COMMENTS */}
      {activeTab === 'comments' && (
        <div className="admin-card">
          <div className="admin-toolbar">
            <div className="admin-segmented" role="group" aria-label="Filter comments">
              {[
                { id: 'all', label: `All (${comments.length})` },
                { id: 'approved', label: `Visible (${comments.length - hiddenComments})` },
                { id: 'hidden', label: `Hidden (${hiddenComments})` }
              ].map(f => (
                <button key={f.id} type="button" aria-pressed={commentStatusFilter === f.id} onClick={() => setCommentStatusFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
            <span className="admin-toolbar__spacer" />
            <span className="admin-hint">Comments appear on the feed as soon as they are posted. Hide any that shouldn't be public.</span>
          </div>

          {filteredComments.length === 0 ? (
            <EmptyState bare icon={MessageSquare} title="No comments here" description="Nothing to review in this view." />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-table--actions admin-table--cards feed-comments-table">
                <thead>
                  <tr>
                    <th className="feed-col-comment">Comment</th>
                    <th>On post</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredComments.map(c => {
                    const visible = c.status === 'approved';
                    return (
                      <tr key={c.id}>
                        <td className="feed-col-comment">
                          <div className="cell-title">{c.authorName || 'Anonymous member'}</div>
                          {c.authorEmail && <div className="cell-sub">{c.authorEmail}</div>}
                          <div className="feed-comment-text admin-clamp-2">{c.content}</div>
                        </td>
                        <td data-label="On post">
                          <span className="feed-comment-post admin-clamp-2">{postTitleById[c.postId] || '—'}</span>
                        </td>
                        <td data-label="Status">
                          <span className={`status-badge ${visible ? 'status-published' : 'status-draft'}`}>
                            <span className="status-badge__dot" />
                            {visible ? 'Visible' : c.status === 'flagged' ? 'Flagged' : 'Hidden'}
                          </span>
                        </td>
                        <td data-label="Date" className="cell-nowrap cell-muted">{formatShortDate(c.createdAt)}</td>
                        <td>
                          <div className="admin-row-actions">
                            <button type="button" onClick={() => handleOpenReplyModal(c)} className="admin-action-btn admin-action-btn--primary" title="Reply" aria-label={`Reply to ${c.authorName}`}>
                              <Reply size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateCommentStatus(c.id, visible ? 'hidden' : 'approved')}
                              className="admin-action-btn admin-action-btn--gold"
                              title={visible ? 'Hide from feed' : 'Show on feed'}
                              aria-label={visible ? `Hide comment by ${c.authorName}` : `Show comment by ${c.authorName}`}
                            >
                              {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                            <button type="button" onClick={() => setDeleteModalComment(c)} className="admin-action-btn admin-action-btn--danger" title="Delete" aria-label={`Delete comment by ${c.authorName}`}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* HERO BANNER */}
      {activeTab === 'hero-banner' && (
        <form onSubmit={handleSaveHeroBanner}>
          {heroBannerSuccess && <div className="feed-notice feed-notice--ok" role="status"><CheckCircle size={16} />{heroBannerSuccess}</div>}
          {heroBannerError && <div className="feed-notice feed-notice--error" role="alert"><AlertTriangle size={16} />{heroBannerError}</div>}

          <div className="admin-stack">
            <div className="admin-card">
              <div className="admin-card__header">
                <div>
                  <h2 className="admin-card__title">Preview</h2>
                  <div className="admin-card__sub">The banner at the top of the feed page{heroBannerLoading ? ' — loading…' : ''}</div>
                </div>
              </div>
              <div className="admin-card__body">
                <div
                  className="feed-hero-preview"
                  style={{ backgroundImage: `${heroGradient}, url(${heroBannerData.imageUrl || '/assets/images/community/founder-feed-hero.png'})` }}
                >
                  <div className="feed-hero-preview__text">
                    <h3
                      className="feed-hero-preview__heading"
                      style={{ color: heroDarkText ? '#0F172A' : '#FFFFFF', textShadow: heroDarkText ? '0 1px 2px rgba(255,255,255,0.9)' : '0 2px 4px rgba(0,0,0,0.45)' }}
                    >
                      {heroBannerData.heading || 'Welcome to the\nEllangala Feed'}
                    </h3>
                    <p
                      className="feed-hero-preview__sub"
                      style={{ color: heroDarkText ? '#334155' : '#E2E8F0', textShadow: heroDarkText ? '0 1px 2px rgba(255,255,255,0.8)' : '0 1px 3px rgba(0,0,0,0.4)' }}
                    >
                      {heroBannerData.subheading || 'Learn, reflect, and grow with Dr. Naveen Ellangala.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="admin-grid admin-grid--2">
              <div className="admin-card">
                <div className="admin-card__header"><h2 className="admin-card__title">Text</h2></div>
                <div className="admin-card__body feed-fields">
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="hero-heading">Heading</label>
                    <textarea id="hero-heading" rows={2} value={heroBannerData.heading}
                      onChange={(e) => setHeroBannerData({ ...heroBannerData, heading: e.target.value })}
                      placeholder={'Welcome to the\nEllangala Feed'} className="admin-textarea" />
                    <span className="admin-hint">Press Enter for a line break.</span>
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="hero-sub">Description</label>
                    <textarea id="hero-sub" rows={3} value={heroBannerData.subheading}
                      onChange={(e) => setHeroBannerData({ ...heroBannerData, subheading: e.target.value })}
                      placeholder="Learn, reflect, and grow with Dr. Naveen Ellangala." className="admin-textarea" />
                  </div>
                </div>
              </div>

              <div className="admin-card">
                <div className="admin-card__header"><h2 className="admin-card__title">Background photo</h2></div>
                <div className="admin-card__body feed-fields">
                  <div className="feed-image-picker">
                    <img
                      className="feed-image-picker__thumb"
                      src={heroBannerData.imageUrl || '/assets/images/community/founder-feed-hero.png'}
                      alt=""
                      onError={(e) => { e.currentTarget.src = '/assets/images/community/founder-feed-hero.png'; }}
                    />
                    <div className="feed-image-picker__text">
                      <input ref={heroImageInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={handleHeroImageFileSelect} />
                      <button type="button" className="admin-btn admin-btn--sm" onClick={() => heroImageInputRef.current?.click()} disabled={uploadingHeroImage}>
                        <Upload size={14} /> {uploadingHeroImage ? 'Uploading…' : 'Upload photo'}
                      </button>
                      <span className="admin-hint">PNG, JPG or WebP, up to 5 MB. Shown on the right, cropped to fit.</span>
                    </div>
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="hero-url">Or image URL</label>
                    <input id="hero-url" type="text" value={heroBannerData.imageUrl}
                      onChange={(e) => setHeroBannerData({ ...heroBannerData, imageUrl: e.target.value })}
                      placeholder="/assets/images/community/founder-feed-hero.png" className="admin-input feed-mono" />
                  </div>
                </div>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card__header">
                <div>
                  <h2 className="admin-card__title">Colour</h2>
                  <div className="admin-card__sub">The fade behind the text, from the left edge</div>
                </div>
              </div>
              <div className="admin-card__body feed-fields">
                <div className="feed-swatches">
                  {HERO_SWATCHES.map((swatch) => {
                    const isSelected = heroBannerData.gradientColor?.toUpperCase() === swatch.color.toUpperCase();
                    return (
                      <button key={swatch.color} type="button" aria-pressed={isSelected}
                        className={`feed-swatch${isSelected ? ' is-selected' : ''}`}
                        onClick={() => setHeroBannerData({ ...heroBannerData, gradientColor: swatch.color })}>
                        <span className="feed-swatch__chip" style={{ backgroundColor: swatch.color }} />
                        <span className="feed-swatch__name">{swatch.name}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="feed-field-row">
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="hero-color">Custom colour</label>
                    <div className="feed-color-input">
                      <input type="color" aria-label="Pick a colour" value={heroBannerData.gradientColor || '#FFFDF8'}
                        onChange={(e) => setHeroBannerData({ ...heroBannerData, gradientColor: e.target.value })} />
                      <input id="hero-color" type="text" value={heroBannerData.gradientColor || '#FFFDF8'}
                        onChange={(e) => setHeroBannerData({ ...heroBannerData, gradientColor: e.target.value })}
                        placeholder="#FFFDF8" className="admin-input feed-mono" />
                    </div>
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="hero-contrast">Text colour</label>
                    <select id="hero-contrast" value={heroBannerData.textColorMode || 'auto'}
                      onChange={(e) => setHeroBannerData({ ...heroBannerData, textColorMode: e.target.value })} className="admin-select">
                      <option value="auto">Automatic (recommended)</option>
                      <option value="dark">Dark text, for light colours</option>
                      <option value="light">Light text, for dark colours</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="admin-savebar">
            <span className="admin-savebar__note">Changes go live on the feed when you save.</span>
            <button type="button" className="admin-btn admin-btn--ghost" onClick={handleResetHeroBannerDefault}>
              <RefreshCw size={14} /> Reset to default
            </button>
            <a href="/feed" target="_blank" rel="noopener noreferrer" className="admin-btn">
              <ExternalLink size={14} /> View feed
            </a>
            <button type="submit" disabled={heroBannerSaving || uploadingHeroImage} className="admin-btn admin-btn--primary">
              <Check size={16} /> {heroBannerSaving ? 'Saving…' : 'Save banner'}
            </button>
          </div>
        </form>
      )}

      {/* QUOTE CARD */}
      {activeTab === 'quote-card' && (
        <form onSubmit={handleSaveQuoteCard}>
          {quoteCardSuccess && <div className="feed-notice feed-notice--ok" role="status"><CheckCircle size={16} />{quoteCardSuccess}</div>}
          {quoteCardError && <div className="feed-notice feed-notice--error" role="alert"><AlertTriangle size={16} />{quoteCardError}</div>}

          <div className="admin-split">
            <div className="admin-stack">
              <div className="admin-card">
                <div className="admin-card__header">
                  <div>
                    <h2 className="admin-card__title">Quote</h2>
                    <div className="admin-card__sub">The tall poster in the feed's left sidebar</div>
                  </div>
                </div>
                <div className="admin-card__body feed-fields">
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="quote-text">Quote</label>
                    <textarea id="quote-text" rows={3} value={quoteCardData.quote}
                      onChange={(e) => setQuoteCardData({ ...quoteCardData, quote: e.target.value })}
                      placeholder="A calmer mind creates a brighter life." className="admin-textarea feed-quote-input" />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="quote-author">Attribution</label>
                    <input id="quote-author" type="text" value={quoteCardData.author}
                      onChange={(e) => setQuoteCardData({ ...quoteCardData, author: e.target.value })}
                      placeholder="DR. NAVEEN ELLANGALA" className="admin-input" />
                    <span className="admin-hint">Shown in capitals under the quote.</span>
                  </div>
                </div>
              </div>

              <div className="admin-card">
                <div className="admin-card__header">
                  <div>
                    <h2 className="admin-card__title">Background image</h2>
                    <div className="admin-card__sub">Any shape works: it's cropped to the card's fixed 3:4 size</div>
                  </div>
                </div>
                <div className="admin-card__body feed-fields">
                  <div className="feed-image-picker">
                    <img
                      className="feed-image-picker__thumb feed-image-picker__thumb--tall"
                      src={quoteCardData.imageUrl || '/assets/images/community/mountain-quote-bg.jpg'}
                      alt=""
                      onError={(e) => { e.currentTarget.src = '/assets/images/community/mountain-quote-bg.jpg'; }}
                    />
                    <div className="feed-image-picker__text">
                      <input type="file" ref={quoteImageInputRef} accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleQuoteImageFileSelect} hidden />
                      <button type="button" className="admin-btn admin-btn--sm" onClick={() => quoteImageInputRef.current?.click()} disabled={uploadingImage}>
                        <Upload size={14} /> {uploadingImage ? 'Uploading…' : 'Upload image'}
                      </button>
                      <span className="admin-hint">JPG, PNG, WebP or GIF, up to 5 MB.</span>
                    </div>
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="quote-url">Or image URL</label>
                    <input id="quote-url" type="text" value={quoteCardData.imageUrl}
                      onChange={(e) => setQuoteCardData({ ...quoteCardData, imageUrl: e.target.value })}
                      placeholder="/assets/images/community/mountain-quote-bg.jpg" className="admin-input feed-mono" />
                  </div>
                </div>
              </div>
            </div>

            <div className="admin-card feed-preview-card">
              <div className="admin-card__header">
                <div>
                  <h2 className="admin-card__title">Preview</h2>
                  <div className="admin-card__sub">{quoteCardLoading ? 'Loading…' : 'As shown on the feed'}</div>
                </div>
              </div>
              <div className="admin-card__body">
                <div className="feed-quote-preview">
                  <img
                    src={quoteCardData.imageUrl || '/assets/images/community/mountain-quote-bg.jpg'}
                    alt=""
                    onError={(e) => { e.currentTarget.src = '/assets/images/community/mountain-quote-bg.jpg'; }}
                  />
                  <div className="feed-quote-preview__overlay">
                    <p className="feed-quote-preview__text">“{quoteCardData.quote || 'A calmer mind creates a brighter life.'}”</p>
                    <cite className="feed-quote-preview__author">
                      {quoteCardData.author
                        ? (quoteCardData.author.startsWith('—') ? quoteCardData.author : `— ${quoteCardData.author}`)
                        : '— DR. NAVEEN ELLANGALA'}
                    </cite>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="admin-savebar">
            <span className="admin-savebar__note">Changes go live on the feed when you save.</span>
            <button type="button" className="admin-btn admin-btn--ghost" onClick={handleResetQuoteCardDefault}>
              <RefreshCw size={14} /> Reset to default
            </button>
            <a href="/feed" target="_blank" rel="noopener noreferrer" className="admin-btn">
              <ExternalLink size={14} /> View feed
            </a>
            <button type="submit" disabled={quoteCardSaving || uploadingImage} className="admin-btn admin-btn--primary">
              <Check size={16} /> {quoteCardSaving ? 'Saving…' : 'Save quote card'}
            </button>
          </div>
        </form>
      )}

      {/* DELETE POST */}
      {deleteModalPost && (
        <div className="admin-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setDeleteModalPost(null); }}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="delete-post-title">
            <div className="admin-modal__head">
              <h2 id="delete-post-title" className="feed-modal__title">Delete this post?</h2>
            </div>
            <div className="admin-modal__body">
              <p style={{ margin: 0 }}><strong>{deleteModalPost.title}</strong> and its comments will be removed from the feed. This can't be undone.</p>
            </div>
            <div className="admin-modal__foot">
              <button type="button" onClick={() => setDeleteModalPost(null)} className="admin-btn">Cancel</button>
              <button type="button" onClick={handleDeletePost} className="admin-btn admin-btn--danger"><Trash2 size={15} /> Delete post</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE COMMENT */}
      {deleteModalComment && (
        <div className="admin-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setDeleteModalComment(null); }}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="delete-comment-title">
            <div className="admin-modal__head">
              <h2 id="delete-comment-title" className="feed-modal__title">Delete this comment?</h2>
            </div>
            <div className="admin-modal__body">
              <p style={{ margin: 0 }}>The comment by <strong>{deleteModalComment.authorName}</strong> will be removed permanently. To keep it but take it off the feed, hide it instead.</p>
            </div>
            <div className="admin-modal__foot">
              <button type="button" onClick={() => setDeleteModalComment(null)} className="admin-btn">Cancel</button>
              <button type="button" onClick={handleDeleteComment} className="admin-btn admin-btn--danger"><Trash2 size={15} /> Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK REPLY */}
      {quickReplyComment && (
        <div className="admin-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setQuickReplyComment(null); }}>
          <form className="admin-modal" style={{ maxWidth: 540 }} onSubmit={handleSubmitQuickReply} role="dialog" aria-modal="true" aria-labelledby="quick-reply-title">
            <div className="feed-modal__head">
              <h2 id="quick-reply-title" className="feed-modal__title">Reply to comment</h2>
              <button type="button" className="admin-icon-btn" onClick={() => setQuickReplyComment(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="admin-modal__body" style={{ paddingTop: 16 }}>
              <div className="feed-quote-target">
                <div className="feed-comment__who">
                  <span className="feed-initial">{(quickReplyComment.authorName || 'U').charAt(0).toUpperCase()}</span>
                  <div>
                    <div className="feed-comment__name">{quickReplyComment.authorName}</div>
                    <div className="feed-comment__time">{formatShortDate(quickReplyComment.createdAt)}{postTitleById[quickReplyComment.postId] ? ` · on “${postTitleById[quickReplyComment.postId]}”` : ''}</div>
                  </div>
                </div>
                <p>“{quickReplyComment.content}”</p>
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="quick-reply">Your reply</label>
                <textarea id="quick-reply" autoFocus value={quickReplyText} onChange={(e) => setQuickReplyText(e.target.value)} rows={4} className="admin-textarea" />
                <span className="admin-hint">Posted publicly as <strong>{adminUser?.name || 'Dr. Naveen Ellangala'}</strong>.</span>
              </div>
            </div>
            <div className="admin-modal__foot">
              <button type="button" onClick={() => setQuickReplyComment(null)} className="admin-btn">Cancel</button>
              <button type="submit" disabled={isSubmittingQuickReply || !quickReplyText.trim()} className="admin-btn admin-btn--primary">
                <Send size={15} /> {isSubmittingQuickReply ? 'Posting…' : 'Send reply'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* POST DETAILS & COMMENTS */}
      {selectedPostDetails && (
        <div className="admin-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closePostDetails(); }}>
          <div className="admin-modal feed-modal-wide" role="dialog" aria-modal="true" aria-labelledby="post-details-title">
            <div className="feed-modal__head">
              <div className="feed-modal__head-meta">
                <span className="admin-chip">{selectedPostDetails.categoryName || 'Feed post'}</span>
                <StatusBadge status={selectedPostDetails.status} />
                {selectedPostDetails.isPinned && <span className="admin-chip"><Pin size={12} /> Pinned</span>}
              </div>
              <div className="admin-row-actions">
                <button type="button" className="admin-btn admin-btn--sm" onClick={() => navigate(`/admin/feed/${selectedPostDetails.id}/edit`)}>
                  <Edit size={14} /> Edit
                </button>
                <button type="button" className="admin-icon-btn" onClick={closePostDetails} aria-label="Close"><X size={18} /></button>
              </div>
            </div>

            <div className="feed-modal__scroll">
              <div className="feed-modal__post">
                <h2 id="post-details-title" className="feed-modal__title">{selectedPostDetails.title}</h2>
                <p className="feed-modal__post-text">{feedPostPlainText(selectedPostDetails.content)}</p>
                {selectedPostDetails.mediaUrls?.length > 0 && (
                  <div className="feed-modal__media">
                    {selectedPostDetails.postType === 'video' ? (
                      <video src={selectedPostDetails.mediaUrls[0].mediaUrl} controls />
                    ) : selectedPostDetails.postType === 'audio' ? (
                      <audio src={selectedPostDetails.mediaUrls[0].mediaUrl} controls />
                    ) : (
                      selectedPostDetails.mediaUrls.map((m, idx) => <img key={idx} src={m.mediaUrl} alt="" />)
                    )}
                  </div>
                )}
                <div className="feed-modal__stats">
                  <span><ThumbsUp size={13} /> {selectedPostDetails.likesCount || 0} likes</span>
                  <span><MessageSquare size={13} /> {postComments.length} comments</span>
                  {selectedPostDetails.publishedAt && <span><Clock size={13} /> Published {formatShortDate(selectedPostDetails.publishedAt)}</span>}
                </div>
              </div>

              <div>
                <h3 className="admin-card__title" style={{ marginBottom: 10 }}>Comments ({postComments.length})</h3>
                {loadingPostComments ? (
                  <div className="admin-empty">Loading comments…</div>
                ) : postComments.length === 0 ? (
                  <EmptyState bare icon={MessageSquare} title="No comments yet" description="Replies you post below appear on the feed under this post." />
                ) : (
                  <div className="feed-comment-list">
                    {postComments.map(comment => {
                      const isAdmin = comment.authorName?.toLowerCase().includes('ellangala') || comment.authorName?.toLowerCase().includes('admin');
                      return (
                        <div key={comment.id} className={`feed-comment${isAdmin ? ' is-admin' : ''}`}>
                          <div className="feed-comment__head">
                            <div className="feed-comment__who">
                              <span className="feed-initial">{(comment.authorName || 'U').charAt(0).toUpperCase()}</span>
                              <div>
                                <div className="feed-comment__name">
                                  {comment.authorName || 'Anonymous member'}
                                  {isAdmin && <span className="admin-chip" style={{ marginLeft: 6, height: 18, fontSize: 11 }}>Author</span>}
                                </div>
                                <div className="feed-comment__time">
                                  {comment.createdAt ? new Date(comment.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Recently'}
                                </div>
                              </div>
                            </div>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-action-btn admin-action-btn--primary"
                                title="Reply"
                                aria-label={`Reply to ${comment.authorName}`}
                                onClick={() => {
                                  setReplyingToComment(comment);
                                  const mention = `@${comment.authorName} `;
                                  setAdminReplyText(prev => prev.includes(mention) ? prev : `${mention}${prev}`);
                                  if (replyInputRef.current) replyInputRef.current.focus();
                                }}
                              >
                                <Reply size={15} />
                              </button>
                              <button type="button" className="admin-action-btn admin-action-btn--danger" title="Delete" aria-label={`Delete comment by ${comment.authorName}`} onClick={() => handleDeletePostComment(comment.id)}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                          <div className="feed-comment__body">{comment.content}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="feed-modal__foot">
              {replySuccessMsg && <div className="feed-notice feed-notice--ok" role="status" style={{ marginBottom: 8 }}><Check size={15} />{replySuccessMsg}</div>}
              {replyingToComment && (
                <div className="feed-replying">
                  <span>Replying to <strong>@{replyingToComment.authorName}</strong></span>
                  <button type="button" onClick={() => setReplyingToComment(null)} aria-label="Cancel reply"><X size={14} /></button>
                </div>
              )}
              <form onSubmit={handlePostAdminReply}>
                <div className="feed-reply-row">
                  <textarea
                    ref={replyInputRef}
                    value={adminReplyText}
                    onChange={(e) => setAdminReplyText(e.target.value)}
                    placeholder={`Reply as ${adminUser?.name || 'Dr. Naveen Ellangala'}…`}
                    aria-label="Write a reply"
                    rows={2}
                    className="admin-textarea"
                  />
                  <button type="submit" disabled={isSubmittingReply || !adminReplyText.trim()} className="admin-btn admin-btn--primary">
                    <Send size={15} /> {isSubmittingReply ? 'Posting…' : 'Reply'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

const POST_TYPES = {
  text: { label: 'Text', icon: FileText },
  single_image: { label: 'Image', icon: ImageIcon },
  gallery: { label: 'Gallery', icon: Images },
  video: { label: 'Video', icon: Video },
  audio: { label: 'Audio', icon: Music }
};

const HERO_SWATCHES = [
  { name: 'Warm sand', color: '#FFFDF8' },
  { name: 'White', color: '#FFFFFF' },
  { name: 'Ivory', color: '#FAF5EB' },
  { name: 'Sunrise amber', color: '#FEF3C7' },
  { name: 'Academy navy', color: '#082349' },
  { name: 'Midnight', color: '#0F172A' },
  { name: 'Sage', color: '#F0FDF4' },
  { name: 'Peach', color: '#FFF7ED' }
];

function formatShortDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatIstDateTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true
  });
}
