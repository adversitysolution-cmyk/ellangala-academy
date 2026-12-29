import React, { useState, useEffect } from 'react';
import DOMPurify from 'dompurify';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import HeaderOne from '../components/layout/HeaderOne';
import FooterOne from '../components/layout/FooterOne';
import PageHeader from '../components/common/PageHeader';
import BlogSidebar from '../components/common/BlogSidebar';
import Preloader from '../components/layout/Preloader';
import CustomCursor from '../components/layout/CustomCursor';
import SearchPopup from '../components/layout/SearchPopup';
import ScrollToTop from '../components/layout/ScrollToTop';
import { useUterpyPlugins } from '../hooks/useUterpyPlugins';
import { blogService } from '../admin/services/blogService';
import Error404 from './Error404';
import { blogContent } from '../contents/blog.content';
import { normalizeArticleHtml } from '../shared/articleHtml';
import SEO from '../seo/SEO';
import { generateArticleSchema, generateBreadcrumbSchema } from '../seo/schemas/schemaGenerators';
import { EMAIL_INPUT_PATTERN, EMAIL_INPUT_TITLE } from '../shared/email';
import { blogSeo } from '../seo/seoTextHelpers';
import { blogSeoOverrides } from '../seo/seoOverrides';
import { InitialPageFallback, hasInitialPageSnapshot } from '../app/initialPageSnapshot';

// Maps each blog category to the most relevant program page, so every post
// links to real, related content instead of ending as a dead end.
const CATEGORY_PROGRAM_LINKS = {
  'Positive Psychology': { path: '/programs/positive-psychology-meaningful-life', label: 'Positive Psychology for a Meaningful Life' },
  'Indian Culture & Wisdom': { path: '/programs/bhagavadgita-for-daily-life', label: 'Bhagavad Gita for Daily Life' },
  'Positive Parenting': { path: '/programs/positive-parenting', label: 'Positive Parenting' },
  'Workplace Wellness': { path: '/programs/positive-psychology-at-the-workplace', label: 'Positive Psychology at the Workplace' },
  'Student Mentoring': { path: '/mentoring/student-mentoring', label: 'Student Mentoring' },
  'Mind Training': { path: '/programs/the-art-of-mind-training', label: 'The Art of Mind Training' },
  'Spiritual Psychology': { path: '/programs/spiritual-psychology-purposeful-life', label: 'Spiritual Psychology for Daily Life' },
  'Emotional Fitness': { path: '/programs/mind-and-emotional-wellness', label: 'Mind & Emotional Wellness' }
};
const DEFAULT_PROGRAM_LINK = { path: '/positive-workshops', label: 'Positive Workshops' };

export default function BlogDetails() {
  useUterpyPlugins();
  const [searchParams] = useSearchParams();
  const { id: paramId, slug: paramSlug } = useParams();
  const [commentSubmitted, setCommentSubmitted] = useState(false);
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  const identifier = paramSlug || paramId || searchParams.get('id');
  const isAdminPreview = Boolean(searchParams.get('admin'));

  useEffect(() => {
    setLoading(true);
    blogService
      .getBlogBySlug(identifier, { admin: isAdminPreview })
      .then((data) => {
        if (data) {
          setPost(data);
        } else {
          const localMatch = (blogContent.list?.posts || []).find(
            (p) => p.slug === identifier || p.id === identifier || String(p.id) === String(identifier)
          );
          setPost(localMatch || null);
        }
        setLoading(false);
      })
      .catch(() => {
        const localMatch = (blogContent.list?.posts || []).find(
          (p) => p.slug === identifier || p.id === identifier || String(p.id) === String(identifier)
        );
        setPost(localMatch || null);
        setLoading(false);
      });
  }, [identifier, isAdminPreview]);

  if (loading) {
    // First load of a prerendered page: keep the server-rendered page on
    // screen while the data loads (see app/initialPageSnapshot.jsx).
    if (hasInitialPageSnapshot(window.location.pathname)) return <InitialPageFallback />;
    return (
      <>
        <CustomCursor />
        <Preloader />
      </>
    );
  }

  // Return 404 if post doesn't exist or is not published
  if (!post || (post.status && post.status !== 'published' && !isAdminPreview)) {
    return <Error404 />;
  }

  const rawAuthor = post.details?.author || post.author;
  const authorObj = typeof rawAuthor === 'object' && rawAuthor !== null ? rawAuthor : {
    image: '/assets/images/team/naveen-ellangala.jpg',
    name: typeof rawAuthor === 'string' ? rawAuthor : 'Dr. Naveen Ellangala',
    bio: 'Founder and Chief Mentor at Ellangala Academy.'
  };

  const resolveBlogImg = (item) => {
    if (!item) return '/assets/images/blog/blog-mind-gym.webp';
    const match = (blogContent.list?.posts || []).find(
      (b) => b.id === item.id || b.slug === item.slug || (b.title && item.title && b.title.trim().toLowerCase() === item.title.trim().toLowerCase())
    );
    if (match && (match.image || match.img)) {
      return match.image || match.img;
    }
    if (item.image && typeof item.image === 'string' && item.image.trim()) return item.image;
    if (item.img && typeof item.img === 'string' && item.img.trim()) return item.img;
    return '/assets/images/blog/blog-mind-gym.webp';
  };

  const articleCoverImg = resolveBlogImg(post);

  const postDetails = {
    headerTitle: post.details?.headerTitle || post.title,
    category: post.details?.category || post.category || 'Positive Psychology',
    date: post.details?.date || (post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Nov 15, 2024'),
    comments: post.details?.comments || '0 Comments',
    author: authorObj,
    title: post.details?.title || post.title,
    text1: post.details?.text1 || post.content || post.excerpt,
    heading2: post.details?.heading2 || '',
    text2: post.details?.text2 || '',
    text3: post.details?.text3 || '',
    quote: post.details?.quote || post.excerpt,
    articleImage: articleCoverImg,
  };

  const relatedProgram = CATEGORY_PROGRAM_LINKS[postDetails.category] || DEFAULT_PROGRAM_LINK;

  const form = blogContent?.form || {
    title: 'Leave a Comment',
    namePlaceholder: 'Your Name',
    emailPlaceholder: 'Email Address',
    messagePlaceholder: 'Write a Message',
    submitBtnText: 'Submit Comment'
  };

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    setCommentSubmitted(true);
  };

  const { title: seoTitle, description: blogSeoDesc } = blogSeo(post, blogSeoOverrides);
  const seoDesc = blogSeoDesc || post.title;
  const seoImg = post.seo?.image || articleCoverImg;
  const isNoindex = Boolean(post.seo?.noindex);

  return (
    <>
      <CustomCursor />
      <Preloader />

      <div className="page-wrapper">
        <SEO
          title={seoTitle}
          exactMeta
          description={seoDesc}
          canonical={`/blog/${post.slug || post.id}`}
          image={seoImg}
          type="article"
          noindex={isNoindex}
          structuredData={[
            generateArticleSchema(post),
            generateBreadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Blog', path: '/blog' },
              { name: post.title, path: `/blog/${post.slug || post.id}` }
            ])
          ]}
        />
        <HeaderOne />
        <PageHeader title={postDetails.headerTitle || post.title} breadcrumb="Blog Details" />

        {/* Start Blog Details */}
        <section className="blog-details">
          <div className="container">
            <div className="row">
              <div className="col-xl-8">
                <div className="blog-details__content">
                  <div className="blog-list-page__single">
                    <div className="blog-list-page__single-img">
                      <img
                        src={articleCoverImg}
                        alt={post.title}
                        onError={(e) => { e.currentTarget.src = '/assets/images/blog/blog-mind-gym.jpg'; }}
                        style={{ width: '100%', height: 'clamp(220px, 45vw, 420px)', objectFit: 'cover' }}
                      />
                    </div>
                    <div className="blog-list-page__single-content">
                      <div className="blog-list-page__single-content-top">
                        <ul className="meta-box">
                          <li>
                            <div className="icon">
                              <span className="icon-calendar-cells"></span>
                            </div>
                            <div className="text">
                              <p>
                                <span>{postDetails.date}</span>
                              </p>
                            </div>
                          </li>
                          <li>
                            <div className="icon">
                              <span className="icon-comment-o"></span>
                            </div>
                            <div className="text">
                              <p>
                                <span>{postDetails.comments}</span>
                              </p>
                            </div>
                          </li>
                          <li>
                            <div className="icon">
                              <span className="icon-user"></span>
                            </div>
                            <div className="text">
                              <p>
                                <span>{postDetails.author.name}</span>
                              </p>
                            </div>
                          </li>
                        </ul>

                        <div className="btn-box">
                          <a href="#" onClick={(e) => e.preventDefault()} title="Share Article">
                            <span className="icon-share"></span>
                          </a>
                        </div>
                      </div>

                      <h2>{post.title}</h2>
                    </div>
                  </div>

                  <div className="blog-details__content-text1">
                    <div
                      className="text1"
                      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(normalizeArticleHtml(postDetails.text1)) }}
                    />
                    {postDetails.heading2 && <h2>{postDetails.heading2}</h2>}
                    {postDetails.text2 && (
                      <p
                        className="text2"
                        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(normalizeArticleHtml(postDetails.text2)) }}
                      />
                    )}
                  </div>

                  <div className="blog-details__content-text3">
                    <div className="text-box">
                      <h2>
                        "{postDetails.quote}"
                      </h2>
                    </div>
                    <div className="icon-box">
                      <span className="icon-quote-left"></span>
                    </div>
                  </div>

                  <div className="blog-details__content-text4">
                    <p
                      className="text1"
                      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(normalizeArticleHtml(postDetails.text3)) }}
                    />
                    <div className="img-box text-center" style={{ padding: '20px', backgroundColor: '#fcfaf7', borderRadius: '24px', margin: '30px 0' }}>
                      <Link to={relatedProgram.path}>
                        <img
                          src={postDetails.articleImage}
                          alt={`Related program: ${relatedProgram.label}`}
                          style={{ maxHeight: '340px', width: 'auto', margin: '0 auto', borderRadius: '16px', objectFit: 'contain' }}
                        />
                      </Link>
                      <p style={{ marginTop: '14px', fontSize: '14px' }}>
                        <Link to={relatedProgram.path} style={{ fontWeight: '600' }}>
                          Explore the {relatedProgram.label} program →
                        </Link>
                      </p>
                    </div>
                  </div>

                  {/* Author Box */}
                  <div className="blog-details__author">
                    <div className="img-box" style={{ width: '130px', height: '130px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                      <img
                        src={postDetails.author.image}
                        alt={postDetails.author.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div className="content-box">
                      <h2>{postDetails.author.name}</h2>
                      <p>
                        {postDetails.author.bio}
                      </p>
                    </div>
                  </div>

                  {/* Comment Form (hidden as requested, easy to re-enable in future)
                  <div className="comment-form">
                    <h3 className="comment-form__title">{form.title}</h3>
                    {commentSubmitted ? (
                      <div className="alert alert-success" style={{ padding: '16px 20px', borderRadius: '8px' }}>
                        <i className="fas fa-check-circle me-2"></i> Thank you for your thoughtful comment! It will be displayed after moderation.
                      </div>
                    ) : (
                      <form onSubmit={handleCommentSubmit} className="comment-one__form">
                        <div className="row">
                          <div className="col-xl-6 col-lg-6">
                            <div className="comment-form__input-box">
                              <input type="text" placeholder={form.namePlaceholder} name="name" required />
                            </div>
                          </div>
                          <div className="col-xl-6 col-lg-6">
                            <div className="comment-form__input-box">
                              <input type="email" placeholder={form.emailPlaceholder} name="email" pattern={EMAIL_INPUT_PATTERN} title={EMAIL_INPUT_TITLE} autoComplete="email" required />
                            </div>
                          </div>
                        </div>
                        <div className="row">
                          <div className="col-xl-12">
                            <div className="comment-form__input-box text-message-box">
                              <textarea name="message" placeholder={form.messagePlaceholder} required></textarea>
                            </div>
                            <div className="comment-form__btn-box">
                              <button type="submit" className="thm-btn comment-form__btn">
                                <span>{form.submitBtnText}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                  */}
                </div>
              </div>

              <BlogSidebar
                currentSlug={post.slug || identifier}
                currentId={post.id || identifier}
                currentCategory={post.category || postDetails.category}
              />
            </div>
          </div>
        </section>
        {/* End Blog Details */}

        <FooterOne />
      </div>

      <SearchPopup />
      <ScrollToTop />
    </>
  );
}
