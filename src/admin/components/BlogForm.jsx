import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactQuill from 'react-quill-new';
import DOMPurify from 'dompurify';
import 'react-quill-new/dist/quill.snow.css';
import { Globe, AlertTriangle, Check, Eye, Search, Upload, ChevronDown } from 'lucide-react';
import { siteConfig } from '../../seo/siteConfig';
import { uploadService } from '../services/uploadService';
import { normalizeArticleHtml } from '../../shared/articleHtml';
import { blogEditorBody } from '../../shared/blogBody';
import { ARTICLE_QUILL_MODULES as QUILL_MODULES } from './quillConfig';
import '../styles/pages/content-shop.css';


export default function BlogForm({ initialData = null, onSubmit, isSubmitting = false }) {
  const navigate = useNavigate();

  const [showPreview, setShowPreview] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    category: 'Positive Psychology',
    excerpt: '',
    content: '',
    image: '/assets/images/blog/blog-mind-gym.png',
    author: 'Dr. Naveen Ellangala',
    status: 'published',
    readTime: '8 Mins Read',
    seo: {
      title: '',
      description: '',
      image: '',
      noindex: false
    }
  });

  const [showSeoSection, setShowSeoSection] = useState(true);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);
  const editorRef = useRef(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        slug: initialData.slug || '',
        category: initialData.category || 'Positive Psychology',
        excerpt: initialData.excerpt || '',
        content: normalizeArticleHtml(blogEditorBody(initialData)),
        image: initialData.image || '/assets/images/blog/blog-mind-gym.png',
        author: initialData.author || 'Dr. Naveen Ellangala',
        status: initialData.status || 'published',
        readTime: initialData.readTime || '8 Mins Read',
        seo: {
          title: initialData.seo?.title || '',
          description: initialData.seo?.description || '',
          image: initialData.seo?.image || '',
          noindex: Boolean(initialData.seo?.noindex)
        }
      });
    }
  }, [initialData]);

  // Handle title changes & auto-slug generation
  const handleTitleChange = (e) => {
    const titleVal = e.target.value;
    const newSlug = titleVal
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9 -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

    setFormData(prev => ({
      ...prev,
      title: titleVal,
      slug: prev.slug === '' || prev.slug === newSlug.slice(0, -1) ? newSlug : prev.slug
    }));
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSeoChange = (seoField, value) => {
    setFormData(prev => ({
      ...prev,
      seo: { ...prev.seo, [seoField]: value }
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const isContentEmpty = !formData.content || formData.content === '<p><br></p>';
    if (isContentEmpty) {
      setUploadError('');
      alert('Please write the article body before publishing.');
      return;
    }
    onSubmit({ ...formData, content: normalizeArticleHtml(formData.content) });
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setIsUploadingImage(true);
    try {
      const { url } = await uploadService.uploadImage(file);
      handleChange('image', url);
    } catch (err) {
      setUploadError(err.message || 'Image upload failed.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // SEO Computed Preview Values
  const effectiveTitle = formData.seo.title.trim() || (formData.title ? `${formData.title} | ${siteConfig.name}` : siteConfig.defaultTitle);
  const effectiveDesc = formData.seo.description.trim() || formData.excerpt || siteConfig.defaultDescription;
  const effectiveSlug = formData.slug || 'article-slug';
  const effectiveUrl = `${siteConfig.url}/blog/${effectiveSlug}`;

  const titleOverLimit = effectiveTitle.length > 60;
  const descOverLimit = effectiveDesc.length > 160;

  const isNew = !initialData;
  const submitLabel = isSubmitting
    ? 'Saving…'
    : formData.status === 'published'
      ? (isNew ? 'Publish article' : 'Save & publish')
      : (isNew ? 'Save article' : 'Save changes');


  return (
    <form onSubmit={handleSubmit}>
      <div className="admin-split">
        {/* Main column: the article itself */}
        <div className="cs-stack cs-stack--lg">
          <div className="admin-card">
            <div className="admin-card__body cs-stack">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="blog-title">Title</label>
                <input
                  id="blog-title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={handleTitleChange}
                  placeholder="e.g. Strengthening Mental Fitness: The Science of Positive Mind Gym"
                  className="admin-input"
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="blog-slug">URL</label>
                <div className="cs-prefix">
                  <span className="cs-prefix__text">{siteConfig.url.replace(/^https?:\/\//, '')}/blog/</span>
                  <input
                    id="blog-slug"
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => handleChange('slug', e.target.value)}
                    placeholder="article-url-slug"
                    className="admin-input"
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <div className="cs-label-row">
                  <label className="admin-label" htmlFor="blog-excerpt">Summary</label>
                  <span className="cs-count">{formData.excerpt.length} chars</span>
                </div>
                <textarea
                  id="blog-excerpt"
                  required
                  rows={3}
                  value={formData.excerpt}
                  onChange={(e) => handleChange('excerpt', e.target.value)}
                  placeholder="One or two sentences shown on blog cards and in search results."
                  className="admin-textarea"
                />
              </div>

              <div ref={editorRef}>
                <div className="blog-editor__label-row">
                  <label className="admin-label" style={{ margin: 0 }}>Article</label>
                  <div className="blog-editor__tabs" role="tablist" aria-label="Editor view">
                    <button type="button" role="tab" aria-selected={!showPreview} className={!showPreview ? 'is-active' : ''} onClick={() => setShowPreview(false)}>
                      Write
                    </button>
                    <button type="button" role="tab" aria-selected={showPreview} className={showPreview ? 'is-active' : ''} onClick={() => setShowPreview(true)}>
                      <Eye size={14} /> Preview
                    </button>
                  </div>
                </div>
                {/* The editing area uses the live article's fonts, sizes and
                    column width (see .blog-editor in admin.css), so what you
                    type looks the way it will on the site. */}
                <div className="blog-editor" hidden={showPreview}>
                  <ReactQuill
                    theme="snow"
                    value={formData.content}
                    onChange={(html) => handleChange('content', html)}
                    modules={QUILL_MODULES}
                    placeholder="Write the full article body — insights, paragraphs, and takeaways..."
                  />
                </div>
                {showPreview && (
                  // Same markup, cleanup and CSS as the public article page.
                  <div className="blog-editor-preview blog-details">
                    <div className="blog-details__content">
                      <h2 className="blog-editor-preview__title">{formData.title || 'Untitled article'}</h2>
                      <div className="blog-details__content-text1">
                        <div
                          className="text1"
                          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(normalizeArticleHtml(formData.content)) }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Search appearance */}
          <div className="admin-card">
            <button
              type="button"
              className="admin-card__header cs-card-toggle"
              aria-expanded={showSeoSection}
              onClick={() => setShowSeoSection(!showSeoSection)}
            >
              <span className="cs-card-title-row">
                <Globe size={18} />
                <span>
                  <span className="admin-card__title" style={{ display: 'block' }}>Search appearance</span>
                  <span className="admin-card__sub" style={{ display: 'block' }}>How the article shows up on Google and when shared</span>
                </span>
              </span>
              <ChevronDown size={18} className="cs-chev" />
            </button>

            {showSeoSection && (
              <div className="admin-card__body cs-stack">
                <div className="cs-serp">
                  <div className="cs-serp__kicker"><Search size={12} /> Google preview</div>
                  <div className="cs-serp__url">{effectiveUrl}</div>
                  <div className="cs-serp__title">{effectiveTitle}</div>
                  <div className="cs-serp__desc">{effectiveDesc}</div>
                </div>

                <div className="admin-form-group">
                  <div className="cs-label-row">
                    <label className="admin-label" htmlFor="seo-title">SEO title <span className="cs-muted" style={{ fontWeight: 400 }}>(optional)</span></label>
                    <span className={`cs-count${titleOverLimit ? ' is-over' : ''}`}>{effectiveTitle.length} / 60</span>
                  </div>
                  <input
                    id="seo-title"
                    type="text"
                    value={formData.seo.title}
                    onChange={(e) => handleSeoChange('title', e.target.value)}
                    placeholder="Leave empty to use the article title"
                    className="admin-input"
                  />
                  {titleOverLimit && <div className="cs-warn"><AlertTriangle size={12} /> Google may cut off titles longer than 60 characters.</div>}
                </div>

                <div className="admin-form-group">
                  <div className="cs-label-row">
                    <label className="admin-label" htmlFor="seo-desc">Meta description <span className="cs-muted" style={{ fontWeight: 400 }}>(optional)</span></label>
                    <span className={`cs-count${descOverLimit ? ' is-over' : ''}`}>{effectiveDesc.length} / 160</span>
                  </div>
                  <textarea
                    id="seo-desc"
                    rows={3}
                    value={formData.seo.description}
                    onChange={(e) => handleSeoChange('description', e.target.value)}
                    placeholder="Leave empty to use the summary"
                    className="admin-textarea"
                  />
                  {descOverLimit && <div className="cs-warn"><AlertTriangle size={12} /> Google may cut off descriptions longer than 160 characters.</div>}
                </div>

                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="seo-image">Social share image URL <span className="cs-muted" style={{ fontWeight: 400 }}>(optional)</span></label>
                  <input
                    id="seo-image"
                    type="text"
                    value={formData.seo.image}
                    onChange={(e) => handleSeoChange('image', e.target.value)}
                    placeholder="Leave empty to use the cover image"
                    className="admin-input"
                  />
                </div>

                <label className="cs-check" htmlFor="noindex-check">
                  <input
                    type="checkbox"
                    id="noindex-check"
                    checked={formData.seo.noindex}
                    onChange={(e) => handleSeoChange('noindex', e.target.checked)}
                  />
                  <span>
                    <strong>Hide from search engines</strong>
                    <span>Adds noindex and leaves the article out of the sitemap.</span>
                  </span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Side column: publishing settings */}
        <div className="cs-stack cs-stack--lg">
          <div className="admin-card">
            <div className="admin-card__header"><h2 className="admin-card__title">Publishing</h2></div>
            <div className="admin-card__body cs-stack">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="blog-status">Status</label>
                <select id="blog-status" value={formData.status} onChange={(e) => handleChange('status', e.target.value)} className="admin-select">
                  <option value="published">Published — live and indexed</option>
                  <option value="draft">Draft — not visible</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="blog-category">Category</label>
                <select id="blog-category" value={formData.category} onChange={(e) => handleChange('category', e.target.value)} className="admin-select">
                  <option value="Positive Psychology">Positive Psychology</option>
                  <option value="Indian Culture & Wisdom">Indian Culture & Wisdom</option>
                  <option value="Positive Parenting">Positive Parenting</option>
                  <option value="Workplace Wellness">Workplace Wellness</option>
                  <option value="Mind Gym Exercises">Mind Gym Exercises</option>
                </select>
              </div>

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="blog-author">Author</label>
                <input id="blog-author" type="text" value={formData.author} onChange={(e) => handleChange('author', e.target.value)} className="admin-input" />
              </div>

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="blog-readtime">Read time</label>
                <input id="blog-readtime" type="text" value={formData.readTime} onChange={(e) => handleChange('readTime', e.target.value)} placeholder="e.g. 8 Mins Read" className="admin-input" />
              </div>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card__header"><h2 className="admin-card__title">Cover image</h2></div>
            <div className="admin-card__body cs-stack">
              <div className="cs-media-preview">
                {formData.image ? (
                  <img
                    src={formData.image}
                    alt="Cover preview"
                    onError={(e) => { e.target.src = '/assets/images/blog/blog-mind-gym.png'; }}
                  />
                ) : (
                  <span>No cover image</span>
                )}
              </div>
              <div className="cs-input-action">
                <input
                  type="text"
                  aria-label="Cover image URL"
                  value={formData.image}
                  onChange={(e) => handleChange('image', e.target.value)}
                  className="admin-input"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageFileChange}
                  style={{ display: 'none' }}
                  id="blog-cover-upload"
                />
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploadingImage} className="admin-btn">
                  <Upload size={15} /> {isUploadingImage ? 'Uploading…' : 'Upload'}
                </button>
              </div>
              {uploadError && <div className="cs-error">{uploadError}</div>}
            </div>
          </div>
        </div>
      </div>

      <div className="admin-savebar">
        <span className="admin-savebar__note">
          {formData.status === 'published' ? 'Live at ' : 'Not public · '}/blog/{effectiveSlug}
        </span>
        <button type="button" onClick={() => navigate('/admin/blogs')} className="admin-btn">Cancel</button>
        <button type="submit" disabled={isSubmitting} className="admin-btn admin-btn--primary">
          <Check size={15} /> {submitLabel}
        </button>
      </div>
    </form>
  );
}
