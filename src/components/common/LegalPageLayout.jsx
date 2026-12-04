import React from 'react';
import HeaderOne from '../layout/HeaderOne';
import FooterOne from '../layout/FooterOne';
import PageHeader from './PageHeader';
import Preloader from '../layout/Preloader';
import CustomCursor from '../layout/CustomCursor';
import SearchPopup from '../layout/SearchPopup';
import ScrollToTop from '../layout/ScrollToTop';
import SEO from '../../seo/SEO';
import { generateBreadcrumbSchema } from '../../seo/schemas/schemaGenerators';

export default function LegalPageLayout({ title, path, description, updatedOn, children }) {
  return (
    <>
      <CustomCursor />
      <Preloader />

      <div className="page-wrapper">
        <SEO
          title={`${title} | Ellangala’s Academy`}
          description={description}
          canonical={path}
          structuredData={[
            generateBreadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: title, path }
            ])
          ]}
        />
        <HeaderOne />
        <PageHeader title={title} />

        <section className="legal-page" style={{ padding: '80px 0' }}>
          <div className="container">
            <div className="row">
              <div className="col-xl-9 col-lg-10 mx-auto">
                {updatedOn && (
                  <p style={{ color: '#888', fontSize: '14px', marginBottom: '30px' }}>
                    Last updated: {updatedOn}
                  </p>
                )}
                <div className="legal-page__content" style={{ lineHeight: '1.8', color: '#444' }}>
                  {children}
                </div>
              </div>
            </div>
          </div>
        </section>

        <FooterOne hideFaq={true} />
      </div>

      <SearchPopup />
      <ScrollToTop />
    </>
  );
}
