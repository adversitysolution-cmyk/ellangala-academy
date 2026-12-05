import React from 'react';
import { Link } from 'react-router-dom';
import HeaderOne from '../components/layout/HeaderOne';
import FooterOne from '../components/layout/FooterOne';
import PageHeader from '../components/common/PageHeader';
import Preloader from '../components/layout/Preloader';
import CustomCursor from '../components/layout/CustomCursor';
import SearchPopup from '../components/layout/SearchPopup';
import ScrollToTop from '../components/layout/ScrollToTop';
import { useUterpyPlugins } from '../hooks/useUterpyPlugins';
import SEO from '../seo/SEO';
import { generateBreadcrumbSchema, generateScholarlyArticleSchema } from '../seo/schemas/schemaGenerators';

export default function ResearchPage() {
  useUterpyPlugins();

  return (
    <>
      <CustomCursor />
      <Preloader />

      <div className="page-wrapper">
        <SEO
          title="PERMA Model Research | Dr. Naveen Ellangala"
          description="Explore Dr. Naveen Ellangala’s doctoral research formulating a PERMA Model of Positive Psychology based on the literary works of Saint Purandaradasa."
          canonical="/research"
          image="/assets/images/team/naveen-ellangala.png"
          structuredData={[
            generateScholarlyArticleSchema(),
            generateBreadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Research', path: '/research' }
            ])
          ]}
        />
        <HeaderOne />
        <PageHeader title="Doctoral Research" pageName="Research" headingTag="h2" />

        <section className="services-details" style={{ padding: '80px 0' }}>
          <div className="container">
            <div className="row">
              <div className="col-xl-9 col-lg-10 mx-auto">
                <h1 style={{ fontSize: '30px', fontWeight: '800', color: '#0F231B', marginBottom: '16px', fontFamily: 'var(--fp-font-serif, "Playfair Display", Georgia, serif)' }}>
                  A Study and Formulation of a PERMA Model of Positive Psychology
                  Based on the Literary Works of Saint Purandaradasa
                </h1>
                <p style={{ fontSize: '16px', color: '#CA8A38', fontWeight: '600', marginBottom: '32px' }}>
                  Doctoral research by Dr. Naveen Ellangala
                </p>

                <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#0F231B', marginBottom: '14px' }}>
                  Abstract
                </h2>
                <p style={{ fontSize: '15.5px', color: '#4B5563', lineHeight: '1.75', marginBottom: '32px' }}>
                  This doctoral study explores the synthesis of Western Positive Psychology —
                  specifically Martin Seligman's PERMA framework (Positive Emotions, Engagement,
                  Relationships, Meaning, Accomplishment) — with the spiritual and ethical
                  philosophy embedded in the literary works of Saint Purandaradasa, the
                  16th-century Haridasa saint-composer revered in Karnataka's cultural and
                  musical heritage. The research establishes an indigenous, culturally rooted
                  model of psychological flourishing, emotional hygiene, and purposeful living,
                  bridging classical Indian wisdom with modern behavioural science.
                </p>

                <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#0F231B', marginBottom: '14px' }}>
                  Why This Research Matters
                </h2>
                <p style={{ fontSize: '15.5px', color: '#4B5563', lineHeight: '1.75', marginBottom: '32px' }}>
                  Most Positive Psychology frameworks in wide use today were developed in a
                  Western cultural context. This research builds an indigenous alternative —
                  grounded in Purandaradasa's devotional compositions (kirtanas) and their
                  underlying philosophy of detachment, devotion, and ethical living — so that
                  the PERMA model's five pillars of wellbeing can be taught and understood
                  through frameworks already familiar within Indian cultural life. This
                  cross-cultural grounding directly informs the Positive Psychology workshops,
                  mentoring programmes, and the Positive MindGym methodology offered by
                  Ellangala's Academy.
                </p>

                <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#0F231B', marginBottom: '14px' }}>
                  Key Topics
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '36px' }}>
                  {[
                    'PERMA Model', 'Saint Purandaradasa', 'Positive Psychology',
                    'Haridasa Literature', 'Indian Psychology', 'Human Flourishing',
                    'Emotional Hygiene', 'Spiritual Psychology'
                  ].map((kw) => (
                    <span
                      key={kw}
                      style={{
                        padding: '8px 16px',
                        backgroundColor: '#FAF5EC',
                        color: '#CA8A38',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        border: '1px solid #EFE4D2',
                      }}
                    >
                      {kw}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    backgroundColor: '#FAF8F5',
                    borderRadius: '12px',
                    borderLeft: '4px solid #CA8A38',
                    padding: '22px 26px',
                  }}
                >
                  <p style={{ fontSize: '15px', color: '#4B5563', lineHeight: '1.7', margin: 0 }}>
                    This research forms the academic foundation for Dr. Naveen Ellangala's work.
                    Read more about his background and credentials on the{' '}
                    <Link to="/founder" style={{ color: 'var(--uterpy-base)', fontWeight: '600' }}>
                      Founder page
                    </Link>
                    , or explore how these ideas are applied in practice through{' '}
                    <Link to="/positive-workshops" style={{ color: 'var(--uterpy-base)', fontWeight: '600' }}>
                      Positive Workshops
                    </Link>{' '}
                    and the{' '}
                    <Link to="/mindgym" style={{ color: 'var(--uterpy-base)', fontWeight: '600' }}>
                      Positive MindGym
                    </Link>{' '}
                    programme.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <FooterOne />
      </div>

      <SearchPopup />
      <ScrollToTop />
    </>
  );
}
