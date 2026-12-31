import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import HeaderOne from '../../../components/layout/HeaderOne';
import FooterOne from '../../../components/layout/FooterOne';
import PageHeader from '../../../components/common/PageHeader';
import Preloader from '../../../components/layout/Preloader';
import CustomCursor from '../../../components/layout/CustomCursor';
import SearchPopup from '../../../components/layout/SearchPopup';
import ScrollToTop from '../../../components/layout/ScrollToTop';
import { useUterpyPlugins } from '../../../hooks/useUterpyPlugins';
import { eventService, isEventClosed, formatEventTimeRange } from '../services/eventService';
import { initialEvents } from '../data/eventSeedData';
import { useEnrollModal } from '../../../context/EnrollModalContext';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Tag,
  CreditCard,
  ExternalLink,
  Video,
  Globe,
  Award,
  BookOpen,
  Sparkles,
  HelpCircle,
  Quote
} from 'lucide-react';
import SEO from '../../../seo/SEO';
import { generateEventSchema, generateBreadcrumbSchema, generateFAQSchema } from '../../../seo/schemas/schemaGenerators';
import { eventSeo } from '../../../seo/seoTextHelpers';
import { InitialPageFallback, hasInitialPageSnapshot } from '../../../app/initialPageSnapshot';
import { normalizeArticleHtml } from '../../../shared/articleHtml';
import EventSocialMedia from '../components/EventSocialMedia';

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

// Supports both legacy plain-text descriptions (saved before the rich text
// editor was added) and HTML from the Quill editor.
function richTextToSafeHtml(text) {
  if (!text) return '';
  const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(text);
  const html = looksLikeHtml ? normalizeArticleHtml(text) : text.replace(/\n/g, '<br/>');
  return DOMPurify.sanitize(html);
}

export default function EventDetailsPage() {
  useUterpyPlugins();
  const { slug } = useParams();
  const { openEnrollModal } = useEnrollModal();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    eventService
      .getEventBySlug(slug)
      .then((evt) => {
        if (evt) {
          setEvent(evt);
        } else {
          const localMatch = initialEvents.find(
            (e) => e.slug === slug || e.id === slug || String(e.id) === String(slug)
          );
          setEvent(localMatch || null);
        }
        setLoading(false);
      })
      .catch(() => {
        const localMatch = initialEvents.find(
          (e) => e.slug === slug || e.id === slug || String(e.id) === String(slug)
        );
        setEvent(localMatch || null);
        setLoading(false);
      });
  }, [slug]);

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

  if (!event || event.status === 'draft') {
    return (
      <>
        <CustomCursor />
        <Preloader />
        <div className="page-wrapper">
          <HeaderOne />
          <PageHeader title="Event Not Found" breadcrumb="Event" />
          <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
            <h2>Event Not Found</h2>
            <p style={{ color: '#64748B', margin: '16px 0 24px' }}>The event you are looking for could not be found or has been removed.</p>
            <Link to="/events" className="thm-btn">Back to All Events</Link>
          </div>
          <FooterOne />
        </div>
      </>
    );
  }

  // Description shown once. The top of the page keeps the full description
  // (it is the page's main content and its largest early paint: moving it
  // down pushed mobile LCP from 1.4 s to 5.2 s on EVT-2026-0006). "About the
  // Program" only appears when the event has its own, different text; it
  // used to fall back to the same description, so 6 of 7 events showed it twice.
  const introText = event.description || event.shortDescription;
  const plain = (html) => String(html || '').replace(/<[^>]*>|&nbsp;|\s+/g, ' ').replace(/\s+/g, ' ').trim();
  const aboutText = event.aboutProgram && plain(event.aboutProgram) !== plain(introText) ? event.aboutProgram : '';
  const timeRange = formatEventTimeRange(event.startTime, event.endTime, event.timeDisplay);

  const handleRegisterClick = () => {
    openEnrollModal(event.title, {
      sourceType: 'Event',
      eventId: event.id,
      eventTitle: event.title,
      priceType: event.priceType,
      price: event.price
    });
  };

  const isCancelled = event.status === 'cancelled';
  const isCompleted = event.status === 'completed' || (!isCancelled && isEventClosed(event));
  const registrationClosed = isCancelled || isCompleted;

  const eventMeta = eventSeo(event);
  const seoTitle = eventMeta.title;
  const seoDesc = eventMeta.description || `Join ${event.title} conducted by ${event.speaker || 'Dr. Naveen Ellangala'}.`;
  const seoImg = event.seo?.image || event.image;
  const isNoindex = Boolean(event.seo?.noindex);

  return (
    <>
      <CustomCursor />
      <Preloader />

      <div className="page-wrapper">
        <SEO
          title={seoTitle}
          exactMeta
          description={seoDesc}
          canonical={`/events/${event.id}`}
          image={seoImg}
          type="event"
          noindex={isNoindex}
          structuredData={[
            generateEventSchema(event),
            generateBreadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Events', path: '/events' },
              { name: event.title, path: `/events/${event.id}` }
            ]),
            ...(Array.isArray(event.faqs) && event.faqs.length > 0
              ? [generateFAQSchema(event.faqs.map(f => ({ q: f.question, a: f.answer })))]
              : [])
          ]}
        />
        <HeaderOne />
        <PageHeader title={event.title} breadcrumb={`Events / ${event.title}`} headingTag="h2" />

        {/* Start Event Detail Page */}
        <section style={{ paddingTop: '60px', paddingBottom: '90px', backgroundColor: '#FAF8F5' }}>
          <div className="container">
            {/* Back Button */}
            <div style={{ marginBottom: '24px' }}>
              <Link
                to="/events"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: '#CA8A38',
                  fontWeight: '700',
                  fontSize: '14px',
                  textDecoration: 'none'
                }}
              >
                <ArrowLeft size={16} />
                <span>Back to All Events</span>
              </Link>
            </div>

            <div className="row gy-4">
              {/* Left Column: Event Content */}
              <div className="col-xl-8 col-lg-7">
                {/* Hero Card */}
                <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #ECE7DE', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '32px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        backgroundColor: '#FAF5EC',
                        color: '#CA8A38',
                        padding: '4px 12px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: '800',
                        textTransform: 'uppercase',
                        letterSpacing: '0.6px'
                      }}
                    >
                      {event.subtitle || event.series || event.category}
                    </span>

                    {event.language && (
                      <span
                        style={{
                          backgroundColor: '#EFF6FF',
                          color: '#2563EB',
                          padding: '4px 12px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: '800',
                          textTransform: 'uppercase'
                        }}
                      >
                        {event.language}
                      </span>
                    )}

                    {isCancelled && (
                      <span style={{ backgroundColor: '#FEE2E2', color: '#DC2626', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '800' }}>
                        EVENT CANCELLED
                      </span>
                    )}

                    {isCompleted && (
                      <span style={{ backgroundColor: '#E2E8F0', color: '#475569', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '800' }}>
                        PAST EVENT
                      </span>
                    )}
                  </div>

                  <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#0F231B', marginBottom: '10px', lineHeight: '1.25' }}>
                    {event.title}
                  </h1>

                  {event.heroTagline && (
                    <div style={{ fontSize: '17px', fontWeight: '700', color: '#CA8A38', marginBottom: '16px' }}>
                      {event.heroTagline}
                    </div>
                  )}

                  <div
                    className="rich-text-content"
                    style={{ fontSize: '16px', color: '#475569', lineHeight: '1.7', marginBottom: '24px' }}
                    dangerouslySetInnerHTML={{ __html: richTextToSafeHtml(introText) }}
                  />

                  <div style={{ marginBottom: '28px' }}>
                    {!registrationClosed && (
                    <button
                      type="button"
                      onClick={handleRegisterClick}
                      className="thm-btn"
                      style={{
                        padding: '12px 30px',
                        borderRadius: '8px',
                        fontSize: '14.5px',
                        fontWeight: '700',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <span>Register Now</span>
                      <Sparkles size={16} />
                    </button>
                    )}
                  </div>

                  {/* Cover Image */}
                  <div style={{ width: '100%', borderRadius: '16px', overflow: 'hidden', backgroundColor: '#0F172A', boxShadow: '0 6px 20px rgba(0,0,0,0.08)' }}>
                    <img
                      src={event.image}
                      alt={event.title}
                      className="event-detail-cover"
                      onError={(e) => { e.currentTarget.src = '/assets/images/events/bhagavadgita-meaningful-life-series-5.jpg'; }}
                    />
                  </div>
                </div>

                {/* Instagram / YouTube posts promoting this event */}
                <EventSocialMedia items={event.socialMedia} eventTitle={event.title} fallbackImage={event.image} />

                {/* About the Program (only when it adds something) */}
                {aboutText && (
                <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #ECE7DE', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '32px' }}>
                  <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0F231B', marginBottom: '16px', borderBottom: '2px solid #FAF5EC', paddingBottom: '12px' }}>
                    About the Program
                  </h2>
                  <div
                    className="rich-text-content"
                    style={{ fontSize: '16px', color: '#334155', lineHeight: '1.8' }}
                    dangerouslySetInnerHTML={{ __html: richTextToSafeHtml(aboutText) }}
                  />
                </div>
                )}

                {/* What You Will Learn */}
                {Array.isArray(event.whatYouWillLearn) && event.whatYouWillLearn.length > 0 && (
                  <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #ECE7DE', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0F231B', marginBottom: '18px', borderBottom: '2px solid #FAF5EC', paddingBottom: '12px' }}>
                      What You Will Learn
                    </h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '14px' }}>
                      {event.whatYouWillLearn.map((point, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '12px',
                            padding: '14px 16px',
                            backgroundColor: '#FAF8F5',
                            borderRadius: '12px',
                            border: '1px solid #ECE7DE'
                          }}
                        >
                          <CheckCircle2 size={18} style={{ color: '#CA8A38', flexShrink: 0, marginTop: '2px' }} />
                          <span style={{ fontSize: '14.5px', color: '#1E293B', fontWeight: '600', lineHeight: '1.5' }}>
                            {point}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Program Highlights */}
                {Array.isArray(event.highlights) && event.highlights.length > 0 && (
                  <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #ECE7DE', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0F231B', marginBottom: '18px', borderBottom: '2px solid #FAF5EC', paddingBottom: '12px' }}>
                      Program Highlights
                    </h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {event.highlights.map((point, idx) => {
                        const parts = point.split(':');
                        const title = parts.length > 1 ? parts[0] : null;
                        const desc = parts.length > 1 ? parts.slice(1).join(':') : point;

                        return (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '14px',
                              padding: '16px 20px',
                              backgroundColor: '#FCFAF7',
                              borderRadius: '12px',
                              border: '1px solid #EFEAE1'
                            }}
                          >
                            <Award size={20} style={{ color: '#CA8A38', flexShrink: 0, marginTop: '2px' }} />
                            <div>
                              {title ? (
                                <>
                                  <strong style={{ fontSize: '15.5px', color: '#0F231B', display: 'block', marginBottom: '2px' }}>
                                    {title}
                                  </strong>
                                  <span style={{ fontSize: '14px', color: '#475569', lineHeight: '1.6' }}>{desc}</span>
                                </>
                              ) : (
                                <span style={{ fontSize: '15px', color: '#334155', fontWeight: '600' }}>{desc}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Event Information Table */}
                <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #ECE7DE', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '32px' }}>
                  <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0F231B', marginBottom: '18px', borderBottom: '2px solid #FAF5EC', paddingBottom: '12px' }}>
                    Event Information
                  </h2>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14.5px' }}>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: '700', color: '#0F231B', width: '35%', backgroundColor: '#FAF8F5' }}>Start Date</td>
                          <td style={{ padding: '12px 16px', color: '#334155' }}>{event.date === '2026-09-09' ? '9 September 2026' : formatDate(event.date)}</td>
                        </tr>
                        {/* Only rows the event actually has: no default duration,
                            time or language (EVT-01: "12 Days" was shown for an
                            event with no duration set). */}
                        {event.duration && (
                        <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: '700', color: '#0F231B', backgroundColor: '#FAF8F5' }}>Duration</td>
                          <td style={{ padding: '12px 16px', color: '#334155' }}>{event.duration}</td>
                        </tr>
                        )}
                        {timeRange && (
                        <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: '700', color: '#0F231B', backgroundColor: '#FAF8F5' }}>Time</td>
                          <td style={{ padding: '12px 16px', color: '#334155' }}>{timeRange}</td>
                        </tr>
                        )}
                        {event.language && (
                        <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: '700', color: '#0F231B', backgroundColor: '#FAF8F5' }}>Language</td>
                          <td style={{ padding: '12px 16px', color: '#334155' }}>{event.language}</td>
                        </tr>
                        )}
                        <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 16px', fontWeight: '700', color: '#0F231B', backgroundColor: '#FAF8F5' }}>Mode</td>
                          <td style={{ padding: '12px 16px', color: '#334155' }}>{event.mode || 'Online'}</td>
                        </tr>
                        <tr>
                          <td style={{ padding: '12px 16px', fontWeight: '700', color: '#0F231B', backgroundColor: '#FAF8F5' }}>Series</td>
                          <td style={{ padding: '12px 16px', color: '#334155' }}>{event.series || event.subtitle || '5th Transformational Learning Series'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Who Should Attend? */}
                {Array.isArray(event.whoIsItFor) && event.whoIsItFor.length > 0 && (
                  <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #ECE7DE', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0F231B', marginBottom: '16px', borderBottom: '2px solid #FAF5EC', paddingBottom: '12px' }}>
                      Who Should Attend?
                    </h2>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      {event.whoIsItFor.map((item, idx) => (
                        <div
                          key={idx}
                          style={{
                            backgroundColor: '#FAF5EC',
                            border: '1px solid #E8C77D',
                            color: '#0F231B',
                            padding: '9px 18px',
                            borderRadius: '20px',
                            fontSize: '14.5px',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          <Tag size={15} style={{ color: '#CA8A38' }} />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Expected Outcomes */}
                {Array.isArray(event.expectedOutcomes) && event.expectedOutcomes.length > 0 && (
                  <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #ECE7DE', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0F231B', marginBottom: '18px', borderBottom: '2px solid #FAF5EC', paddingBottom: '12px' }}>
                      Expected Outcomes
                    </h2>
                    <p style={{ fontSize: '15px', color: '#64748B', marginBottom: '16px' }}>
                      After completing the program, participants will:
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '12px' }}>
                      {event.expectedOutcomes.map((point, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '12px 16px',
                            backgroundColor: '#F8FAFC',
                            borderRadius: '10px',
                            border: '1px solid #E2E8F0',
                            fontSize: '14.5px',
                            fontWeight: '600',
                            color: '#1E293B'
                          }}
                        >
                          <Sparkles size={16} style={{ color: '#CA8A38', flexShrink: 0 }} />
                          <span>{point}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Inspirational Quote Section */}
                {event.quote && (
                  <div
                    className="event-detail-card"
                    style={{
                      background: 'linear-gradient(135deg, #1B2A38 0%, #0F172A 100%)',
                      borderRadius: '20px',
                      color: '#FFFFFF',
                      boxShadow: '0 8px 30px rgba(15, 23, 42, 0.15)',
                      marginBottom: '32px',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    <Quote size={48} style={{ position: 'absolute', top: '20px', right: '20px', opacity: 0.1, color: '#D4A359' }} />
                    <div style={{ fontSize: '18.5px', fontStyle: 'italic', lineHeight: '1.7', color: '#F1F5F9', marginBottom: '16px' }}>
                      “{event.quote}”
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#D4A359', textTransform: 'uppercase', letterSpacing: '1px' }}>
                      — Dr. Naveen Ellangala
                    </div>
                  </div>
                )}

                {/* FAQ Section */}
                {Array.isArray(event.faqs) && event.faqs.length > 0 && (
                  <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #ECE7DE', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0F231B', marginBottom: '18px', borderBottom: '2px solid #FAF5EC', paddingBottom: '12px' }}>
                      Frequently Asked Questions
                    </h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {event.faqs.map((faq, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '18px 20px',
                            backgroundColor: '#FAF8F5',
                            borderRadius: '12px',
                            border: '1px solid #ECE7DE'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15.5px', fontWeight: '700', color: '#0F231B', marginBottom: '6px' }}>
                            <HelpCircle size={17} style={{ color: '#CA8A38', flexShrink: 0 }} />
                            <span>{faq.question}</span>
                          </div>
                          <p className="event-faq-answer">
                            {faq.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Final CTA Section */}
                <div
                  className="event-detail-card"
                  style={{
                    backgroundColor: '#FAF5EC',
                    border: '1.5px solid #E8C77D',
                    borderRadius: '20px',
                    textAlign: 'center',
                    boxShadow: '0 6px 20px rgba(202, 138, 56, 0.08)'
                  }}
                >
                  <h2 style={{ fontSize: '26px', fontWeight: '800', color: '#0F231B', marginBottom: '8px' }}>
                    Begin Your Transformational Journey
                  </h2>
                  <div style={{ fontSize: '16px', fontWeight: '700', color: '#CA8A38', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '24px' }}>
                    Learn. Reflect. Apply. Transform.
                  </div>
                  {!registrationClosed && (
                  <button
                    type="button"
                    onClick={handleRegisterClick}
                    className="thm-btn"
                    style={{
                      padding: '14px 36px',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: '700'
                    }}
                  >
                    <span>Register Now</span>
                  </button>
                  )}
                </div>
              </div>

              {/* Right Column: Information & Registration Sidebar */}
              <div className="col-xl-4 col-lg-5">
                <div className="event-sidebar-sticky">
                  <div className="event-detail-card" style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1.5px solid #ECE7DE', boxShadow: '0 6px 25px rgba(0,0,0,0.06)', marginBottom: '24px' }}>
                    <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0F231B', marginBottom: '20px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
                      Event Key Details
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginBottom: '28px' }}>
                      <div style={{ display: 'flex', gap: '14px' }}>
                        <div style={{ width: '38px', height: '38px', borderRadius: '8px', backgroundColor: '#FAF5EC', color: '#CA8A38', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Calendar size={18} />
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Start Date</div>
                          <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#0F231B', marginTop: '2px' }}>
                            {event.date === '2026-09-09' ? '9 Sept 2026' : formatDate(event.date)}
                          </div>
                        </div>
                      </div>

                      {event.duration && (
                        <div style={{ display: 'flex', gap: '14px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '8px', backgroundColor: '#FAF5EC', color: '#CA8A38', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Clock size={18} />
                          </div>
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Duration</div>
                            <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#0F231B', marginTop: '2px' }}>{event.duration}</div>
                          </div>
                        </div>
                      )}

                      {timeRange && (
                      <div style={{ display: 'flex', gap: '14px' }}>
                        <div style={{ width: '38px', height: '38px', borderRadius: '8px', backgroundColor: '#FAF5EC', color: '#CA8A38', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Clock size={18} />
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Time</div>
                          <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#0F231B', marginTop: '2px' }}>
                            {timeRange}
                          </div>
                        </div>
                      </div>
                      )}

                      {event.language && (
                        <div style={{ display: 'flex', gap: '14px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '8px', backgroundColor: '#FAF5EC', color: '#CA8A38', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Globe size={18} />
                          </div>
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Language</div>
                            <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#0F231B', marginTop: '2px' }}>{event.language}</div>
                          </div>
                        </div>
                      )}

                      {event.perspective && (
                        <div style={{ display: 'flex', gap: '14px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '8px', backgroundColor: '#FAF5EC', color: '#CA8A38', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Sparkles size={18} />
                          </div>
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Perspective</div>
                            <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#0F231B', marginTop: '2px' }}>{event.perspective}</div>
                          </div>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '14px' }}>
                        <div style={{ width: '38px', height: '38px', borderRadius: '8px', backgroundColor: '#FAF5EC', color: '#CA8A38', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <MapPin size={18} />
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Venue &amp; Mode</div>
                          <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#0F231B', marginTop: '2px' }}>
                            {event.venue || (event.mode === 'Online' ? 'Online Live Event' : `${event.venue}, ${event.city}`)}
                          </div>
                        </div>
                      </div>

                      {event.speaker && (
                        <div style={{ display: 'flex', gap: '14px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '8px', backgroundColor: '#FAF5EC', color: '#CA8A38', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <User size={18} />
                          </div>
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Facilitator</div>
                            <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#0F231B', marginTop: '2px' }}>{event.speaker}</div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Registration CTA Button */}
                    <div style={{ backgroundColor: '#FAF8F5', borderRadius: '12px', padding: '20px', textAlign: 'center', border: '1px solid #ECE7DE' }}>
                      {!registrationClosed && (
                      <button
                        type="button"
                        onClick={handleRegisterClick}
                        className="thm-btn"
                        style={{
                          width: '100%',
                          padding: '14px 20px',
                          fontSize: '15px',
                          borderRadius: '8px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px'
                        }}
                      >
                        <span>Register Now</span>
                        <Sparkles size={16} />
                      </button>
                      )}

                      {event.registrationNote && (
                        <p style={{ fontSize: '12.5px', color: '#64748B', marginTop: '12px', margin: '12px 0 0' }}>
                          * {event.registrationNote}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* End Event Detail Page */}

        <FooterOne hideFaq={Array.isArray(event.faqs) && event.faqs.length > 0} />
      </div>

      <SearchPopup />
      <ScrollToTop />
    </>
  );
}
