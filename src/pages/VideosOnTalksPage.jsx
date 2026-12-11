import React from 'react';
import HeaderOne from '../components/layout/HeaderOne';
import FooterOne from '../components/layout/FooterOne';
import PageHeader from '../components/common/PageHeader';
import Preloader from '../components/layout/Preloader';
import CustomCursor from '../components/layout/CustomCursor';
import SearchPopup from '../components/layout/SearchPopup';
import ScrollToTop from '../components/layout/ScrollToTop';
import { useUterpyPlugins } from '../hooks/useUterpyPlugins';
import SEO from '../seo/SEO';
import { generateBreadcrumbSchema, generateVideoCollectionSchema } from '../seo/schemas/schemaGenerators';
import { videos } from '../contents/videos.content';

export default function VideosOnTalksPage() {
  useUterpyPlugins();

  return (
    <>
      <CustomCursor />
      <Preloader />

      <div className="page-wrapper">
        <SEO
          title="Videos & Keynote Talks | Dr. Naveen Ellangala | Ellangala’s Academy"
          description="Watch keynote talks, free video masterclasses, and mind training lectures by Dr. Naveen Ellangala on mental wellness, positive psychology, and emotional resilience."
          canonical="/videos"
          structuredData={[
            generateBreadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Videos', path: '/videos' }
            ]),
            generateVideoCollectionSchema(videos)
          ]}
        />
        <HeaderOne />
        <PageHeader title="Videos" breadcrumb="Videos" />

        {/* Start Videos Page */}
        <section style={{ paddingTop: '60px', paddingBottom: '90px', backgroundColor: '#FAF8F5' }}>
          <div className="container">
            {/* Page Section Header */}
            <div className="text-center" style={{ maxWidth: '680px', margin: '0 auto 45px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', backgroundColor: '#FAF5EC', borderRadius: '30px', color: '#CA8A38', fontWeight: '700', fontSize: '13px', marginBottom: '12px' }}>
                <i className="fab fa-youtube" style={{ color: '#FF0000', fontSize: '15px' }}></i>
                <span>KEYNOTE TALKS &amp; PRESENTATIONS</span>
              </div>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0F231B', marginBottom: '12px' }}>
                Videos by Dr. Naveen Ellangala
              </h2>
              <p style={{ fontSize: '15px', color: '#64748B', lineHeight: '1.65' }}>
                Explore video presentations, keynote addresses, free mind training lectures, and masterclasses on Positive Psychology and holistic wellbeing.
              </p>
            </div>

            {/* Embedded YouTube Videos Grid */}
            <div className="row gy-4">
              {videos.map((video) => (
                <div key={video.id} className="col-xl-4 col-lg-4 col-md-6">
                  <div
                    style={{
                      position: 'relative',
                      paddingBottom: '56.25%',
                      height: 0,
                      borderRadius: '12px',
                      overflow: 'hidden',
                      boxShadow: '0 4px 18px rgba(0,0,0,0.08)',
                      backgroundColor: '#000000'
                    }}
                  >
                    <iframe
                      src={`https://www.youtube.com/embed/${video.id}`}
                      title={video.title}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        border: 'none'
                      }}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#0F231B', lineHeight: '1.4', margin: '0 0 4px' }}>
                      {video.title}
                    </h3>
                    {video.channel && (
                      <p style={{ fontSize: '13px', color: '#94A3B8', margin: 0 }}>{video.channel}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* End Videos Page */}

        <FooterOne />
      </div>

      <SearchPopup />
      <ScrollToTop />
    </>
  );
}
