import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import HeaderOne from '../components/layout/HeaderOne';
import FooterOne from '../components/layout/FooterOne';
import PageHeader from '../components/common/PageHeader';
import Preloader from '../components/layout/Preloader';
import CustomCursor from '../components/layout/CustomCursor';
import SearchPopup from '../components/layout/SearchPopup';
import ScrollToTop from '../components/layout/ScrollToTop';
import { useUterpyPlugins } from '../hooks/useUterpyPlugins';
import { aboutContent } from '../contents/about.content';
import AboutEllangalaAcademySection from '../components/about/AboutEllangalaAcademySection';
import AboutFoundationSection from '../components/about/AboutFoundationSection';
import AboutPhilosophySection from '../components/about/AboutPhilosophySection';
import AboutMethodologySection from '../components/about/AboutMethodologySection';
import TestimonialsSection from '../components/common/TestimonialsSection';
import SEO from '../seo/SEO';
import { generateBreadcrumbSchema, generateOrganizationSchema } from '../seo/schemas/schemaGenerators';

export default function About() {
  useUterpyPlugins();
  const location = useLocation();

  useEffect(() => {
    const scrollToHash = () => {
      if (location.hash) {
        const targetId = location.hash.replace('#', '');
        const element = document.getElementById(targetId);
        if (element) {
          const headerOffset = -20;
          const elementPosition = element.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      }
    };

    const timer1 = setTimeout(scrollToHash, 80);
    const timer2 = setTimeout(scrollToHash, 300);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [location.pathname, location.hash]);

  return (
    <>
      <CustomCursor />
      <Preloader />

      <div className="page-wrapper">
        <SEO
          title="About Us | Ellangala’s Academy"
          description="Learn about Ellangala’s Academy, our mission, positive psychology framework, MindGym vision, and commitment to mental fitness and human flourishing."
          canonical="/about"
          structuredData={[
            generateOrganizationSchema(),
            generateBreadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'About Us', path: '/about' }
            ])
          ]}
        />
        <HeaderOne />
        <PageHeader title={aboutContent.header.title} />

        {/* Start Intro One */}
        <section className="intro-one intro-one--about">
          <div
            className="intro-one__pattern"
            style={{ backgroundImage: 'url(/assets/images/pattern/intro-v1-pattern.webp)' }}
          ></div>
          <div className="container">
            <ul className="row">
              {aboutContent.intro.map((item, idx) => (
                <li key={idx} className={`col-xl-3 col-lg-6 col-md-6 ${item.borderClass}`}>
                  <div className="intro-one__single">
                    <div className={`intro-one__single-icon ${item.iconStyle || ''}`}>
                      <span className={item.icon}></span>
                    </div>

                    <div className="intro-one__single-content">
                      <h2>
                        <a href="#">{item.title}</a>
                      </h2>
                      <p>{item.description}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
        {/* End Intro One */}

        {/* Start Why Choose One */}
        <section className="why-choose-one why-choose-one--about">
          <div className="shape3 float-bob-x">
            <img src="/assets/images/shapes/why-choose-v1-shape2.png" alt="" />
          </div>
          <div className="shape5">
            <img src="/assets/images/shapes/why-choose-v1-shape3.png" alt="" />
          </div>
          <div className="shape6">
            <img src="/assets/images/shapes/why-choose-v1-shape4.png" alt="" />
          </div>
          <div className="shape7">
            <img src="/assets/images/shapes/why-choose-v1-shape5.png" alt="" />
          </div>
          <div className="container">
            <div className="row">
              <div className="col-xl-6">
                <div className="why-choose-one__img">
                  <div className="shape2"></div>
                  <div className="shape1">
                    <img src="/assets/images/shapes/why-choose-v1-shape1.png" alt="" />
                  </div>
                  <div className="shape4 float-bob-y">
                    <img src="/assets/images/shapes/why-choose-v1-shape2.png" alt="" />
                  </div>
                  <div className="why-choose-one__img1">
                    <img src="/assets/images/resources/why-choose-v1-img1.webp" alt="Why Choose Ellangala Academy" />
                  </div>
                </div>
              </div>

              <div className="col-xl-6">
                <div className="why-choose-one__content">
                  <div className="sec-title">
                    <h2 className="sec-title__title">
                      {aboutContent.whyChoose.title.split('\n').map((line, lIdx, arr) => (
                        <React.Fragment key={lIdx}>
                          {line}
                          {lIdx < arr.length - 1 && <br />}
                        </React.Fragment>
                      ))}
                    </h2>
                  </div>

                  <div className="why-choose-one__content-text">
                    <p className="text1">{aboutContent.whyChoose.text1}</p>
                    <p className="text2">
                      {aboutContent.whyChoose.text2}
                    </p>
                  </div>

                  <ul className="why-choose-one__content-list">
                    {aboutContent.whyChoose.features.map((feat, idx) => (
                      <li key={idx}>
                        <p>
                          {' '}
                          <span className="icon-tick"></span> {feat}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <div className="why-choose-one__content-text2">
                    <div className="row">
                      {aboutContent.whyChoose.highlights.map((h, idx) => (
                        <div key={idx} className="col-xl-6 col-lg-6 col-md-6">
                          <div className="why-choose-one__content-text2-single">
                            <div className="inner">
                              <div className="icon-box">
                                <span className={h.icon}></span>
                              </div>

                              <div className="title-box">
                                <h2>
                                  {h.title.split('\n').map((line, lIdx, arr) => (
                                    <React.Fragment key={lIdx}>
                                      {line}
                                      {lIdx < arr.length - 1 && <br />}
                                    </React.Fragment>
                                  ))}
                                </h2>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="why-choose-one__content-text3">
                    <div className="text-box">
                      <p>
                        {aboutContent.whyChoose.ctaText.split('\n').map((line, lIdx, arr) => (
                          <React.Fragment key={lIdx}>
                            {line}
                            {lIdx < arr.length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </p>
                    </div>

                    <div className="btn-box">
                      <Link to={aboutContent.whyChoose.ctaBtnLink} className="thm-btn">
                        {aboutContent.whyChoose.ctaBtnText}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* End Why Choose One */}

        {/* Start Positive Psychology for Meaningful Life (Ellangala Academy) Section */}
        <AboutEllangalaAcademySection />
        {/* End Positive Psychology for Meaningful Life (Ellangala Academy) Section */}

        {/* Start Our Foundation (Mission & Vision) Section */}
        <AboutFoundationSection />
        {/* End Our Foundation (Mission & Vision) Section */}

        {/* Start Our Philosophy Section */}
        <AboutPhilosophySection />
        {/* End Our Philosophy Section */}

        {/* Start Our Methodology Section */}
        <AboutMethodologySection />
        {/* End Our Methodology Section */}

        {/* Start Original Doctoral Research & Trademarked Assets Spotlight */}
        <section className="about-research-spotlight" style={{ padding: '80px 0', backgroundColor: '#F8FAFC', borderTop: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0', position: 'relative', zIndex: 4 }}>
          <div className="container">
            <div className="row align-items-center">
              <div className="col-lg-7">
                <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', letterSpacing: '1px', textTransform: 'uppercase' }}>
                  Original Doctoral Research & Differentiation
                </span>
                <h2 style={{ fontSize: '30px', fontWeight: '800', color: '#0F172A', margin: '14px 0 16px' }}>
                  A Formulation of PERMA Model Based on Saint Purandaradasa
                </h2>
                <p style={{ color: '#475569', fontSize: '16px', lineHeight: '1.7', marginBottom: '16px' }}>
                  Dr. Naveen Ellangala’s doctoral dissertation establishes a unique synthesis between <strong>Martin Seligman’s PERMA Model</strong> of Positive Psychology and the 16th-century Haridasa philosophical compositions of <strong>Saint Purandaradasa</strong>. This indigenous framework translates classical spiritual wisdom into modern cognitive-emotional well-being.
                </p>
                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '20px' }}>
                  <Link to="/founder" className="thm-btn" style={{ padding: '10px 24px' }}>
                    About Our Founder
                  </Link>
                  <Link to="/mindgym" className="thm-btn" style={{ backgroundColor: '#1E293B', padding: '10px 24px' }}>
                    Explore Positive MindGym
                  </Link>
                </div>
              </div>

              <div className="col-lg-5 mt-4 mt-lg-0">
                <div style={{ backgroundColor: '#FFFFFF', padding: '28px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 8px 24px rgba(0,0,0,0.04)' }}>
                  <h4 style={{ fontSize: '18px', fontWeight: '800', color: '#0F172A', marginBottom: '16px' }}>
                    Our 3 Signature Named Assets
                  </h4>
                  <div style={{ marginBottom: '14px', paddingBottom: '14px', borderBottom: '1px solid #F1F5F9' }}>
                    <div style={{ fontWeight: '700', color: '#CA8A38', fontSize: '15px' }}>
                      <Link to="/mindgym" style={{ color: '#CA8A38', textDecoration: 'none' }}>1. Positive MindGym →</Link>
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>Structured experiential mental fitness training system.</div>
                  </div>
                  <div style={{ marginBottom: '14px', paddingBottom: '14px', borderBottom: '1px solid #F1F5F9' }}>
                    <div style={{ fontWeight: '700', color: '#CA8A38', fontSize: '15px' }}>
                      <Link to="/contact" style={{ color: '#CA8A38', textDecoration: 'none' }}>2. Positive MindGym Center →</Link>
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>Physical experiential space in Nayandahalli, Bengaluru.</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', color: '#CA8A38', fontSize: '15px' }}>
                      <Link to="/resources" style={{ color: '#CA8A38', textDecoration: 'none' }}>3. Positive Mind Toolkit →</Link>
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>17 published books, affirmation decks, and cognitive reflection guides.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* End Original Doctoral Research & Trademarked Assets Spotlight */}

        {/* Start Counter One */}
        <section className="counter-one" style={{ marginTop: '0', position: 'relative', zIndex: 3 }}>
          <div className="container">
            <div className="counter-one__inner">
              <div
                className="counter-one__inner-bg"
                style={{ backgroundImage: 'url(/assets/images/backgrounds/counter-v1-bg.jpg)' }}
              ></div>
              <div className="row">
                {aboutContent.counter.map((cnt, idx) => (
                  <div key={idx} className="col-xl-3 col-lg-6 col-md-6">
                    <div className="counter-one__single text-center">
                      <div className="counter-one__single-top">
                        <div className={`icon-box ${cnt.iconStyle || ''}`}>
                          <span className={cnt.icon}></span>
                        </div>
                        <div className="text-box">
                          <div className="counter-value">
                            {/* TRUST-02: the real figure in the HTML (crawlers, no-JS, slow JS),
                                not a placeholder "00"; the odometer script sets the same value. */}
                            <span className="odometer" data-count={cnt.count}>
                              {cnt.count}
                            </span>
                            {cnt.hasPlus && (
                              <>
                                {' '}
                                <span className="icon-plus plus"></span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="counter-one__single-bottom">
                        <p>{cnt.label}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        {/* Start Therapy One */}
        <section className="therapy-one">
          <div className="container">
            <div className="therapy-one__inner">
              <div
                className="therapy-one__pattern"
                style={{ backgroundImage: 'url(/assets/images/pattern/therapy-v1-pattern.webp)' }}
              ></div>
              <div
                className="therapy-one__bg"
                style={{ backgroundImage: 'url(/assets/images/backgrounds/therapy-v1-bg.webp)' }}
              ></div>
              <div className="therapy-one__img1 wow fadeInUp" data-wow-delay="100ms" data-wow-duration="2500ms">
                <img src="/assets/images/resources/therapy-v1-img1.webp" alt={aboutContent.therapy.title.replace(/\n/g, ' ')} />
              </div>
              <div className="shape1"></div>
              <div className="shape2"></div>
              <div className="shape3"></div>
              <div className="row">
                {/* Start Therapy One Left */}
                <div className="col-xl-5">
                  <div className="therapy-one__left">
                    <div className="sec-title">
                      <div className="sec-title__tagline">
                        <span>{aboutContent.therapy.tagline}</span>
                      </div>
                      <h2 className="sec-title__title">
                        {aboutContent.therapy.title.split('\n').map((line, lIdx, arr) => (
                          <React.Fragment key={lIdx}>
                            {line}
                            {lIdx < arr.length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </h2>
                      {aboutContent.therapy.founderInfo && (
                        <div className="therapy-one__founder-badge" style={{ marginTop: '14px' }}>
                          <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--uterpy-black)', margin: '0 0 2px' }}>
                            {aboutContent.therapy.founderInfo.name}
                          </h3>
                          <p style={{ fontSize: '13.5px', fontWeight: '600', color: 'var(--uterpy-base)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            {aboutContent.therapy.founderInfo.role}
                          </p>
                        </div>
                      )}
                    </div>

                    <ul className="therapy-one__left-list">
                      {aboutContent.therapy.leftItems.map((item, idx) => (
                        <li key={idx} className="wow fadeInLeft" data-wow-delay={item.delay} data-wow-duration="1500ms">
                          <div className="icon-box">
                            <span className={item.icon}></span>
                          </div>
                          <div className="content-box">
                            <h2>{item.title}</h2>
                            <p>{item.description}</p>
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div className="btn-box" style={{ marginTop: '35px' }}>
                      <Link to="/founder" className="thm-btn">
                        About Founder
                      </Link>
                    </div>
                  </div>
                </div>
                {/* End Therapy One Left */}

                {/* Start Therapy One Right */}
                <div className="col-xl-7">
                  <div className="therapy-one__right clearfix">
                    <div className="therapy-one__right-content">
                      <div
                        className="therapy-one__right-content-bg"
                        style={{ backgroundImage: 'url(/assets/images/backgrounds/therapy-v1-bg2.jpg)' }}
                      ></div>
                      <div className="inner">
                        <div className="icon-box">
                          <span className={aboutContent.therapy.rightBox.icon}></span>
                        </div>
                        <div className="content-box">
                          <h2>
                            {aboutContent.therapy.rightBox.title.split('\n').map((line, lIdx, arr) => (
                              <React.Fragment key={lIdx}>
                                {line}
                                {lIdx < arr.length - 1 && <br />}
                              </React.Fragment>
                            ))}
                          </h2>
                          <p>{aboutContent.therapy.rightBox.description}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* End Therapy One Right */}
              </div>
            </div>
          </div>
        </section>
        {/* End Therapy One */}

        {/* Start Testimonial One */}
        <TestimonialsSection />
        {/* End Testimonial One */}

        {/* Start Team One */}
        <section className="team-one" id="our-team">
          <div className="container">
            <div className="sec-title text-center">
              <div className="sec-title__tagline">
                <span>{aboutContent.team.tagline}</span>
              </div>
              <h2 className="sec-title__title">
                {aboutContent.team.title.split('\n').map((line, lIdx, arr) => (
                  <React.Fragment key={lIdx}>
                    {line}
                    {lIdx < arr.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </h2>
            </div>
            <div className="row justify-content-center gy-5">
              {aboutContent.team.members.map((member, idx) => (
                <div
                  key={idx}
                  className={`col-xl-3 col-lg-6 col-md-6 d-flex mb-4 wow ${member.animation}`}
                  data-wow-delay=".3s"
                >
                  <div className="team-one__single">
                    <div className="team-one__single-img">
                      <img src={member.image} alt={member.name} />
                    </div>
                    <div className="team-one__single-content">
                      <div className="title-box text-center">
                        <h2>{member.name}</h2>
                        <p className="team-one__designation">{member.designation}</p>
                        {member.qualification && (
                          <p className="team-one__qualification">{member.qualification}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* End Team One */}
        <FooterOne />
      </div>

      <SearchPopup />
      <ScrollToTop />
    </>
  );
}
