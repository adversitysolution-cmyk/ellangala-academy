import React from 'react';
import { Link } from 'react-router-dom';
import HeaderOne from '../components/layout/HeaderOne';
import FooterOne from '../components/layout/FooterOne';
import { homeContent } from '../contents/home.content';
import SEO from '../seo/SEO';
import { generateOrganizationSchema } from '../seo/schemas/schemaGenerators';
import './HomeOne.css';

const primaryPrograms = [
  {
    title: 'Positive Workshops',
    description: 'Practice positive psychology and mind training in group sessions for schools, families and workplace teams.',
    to: '/positive-workshops'
  },
  {
    title: 'Positive Mentoring',
    description: 'Work one-to-one with a mentor on learning, wellbeing or a personal goal.',
    to: '/positive-mentoring'
  },
  {
    title: 'Positive MindGym',
    description: 'Build a regular mind-training practice with guided exercises, the MindGym centre and the app.',
    to: '/mindgym'
  }
];

export default function HomeOne() {
  const { whyChoose, therapy, caseStudies, blog } = homeContent;
  const featuredPrograms = caseStudies.items.filter(({ link }) => [
    '/programs/positive-psychology-meaningful-life',
    '/programs/positive-parenting',
    '/mentoring/student-mentoring'
  ].includes(link));

  return (
    <div className="page-wrapper academy-home">
      <SEO
        title="Ellangala’s Academy | Positive Psychology, Mind Training & MindGym"
        description="Explore Positive Psychology, mind training, Positive MindGym, mentoring, workshops, books and practical resources by Dr. Naveen Ellangala for meaningful everyday living."
        canonical="/"
        structuredData={[generateOrganizationSchema()]}
      />
      <a href="#home-main" className="academy-home__skip">Skip to content</a>
      <HeaderOne />

      <main id="home-main" tabIndex={-1}>
        <section className="academy-home__hero">
          <div className="academy-home__container academy-home__hero-grid">
            <div>
              <h1>Train your mind and live with greater meaning</h1>
              <p>Explore positive psychology through workshops, one-to-one mentoring and practical mind training in Bengaluru and online.</p>
              <div className="academy-home__actions">
                <Link className="academy-home__button" to="/positive-workshops">Explore workshops</Link>
                <Link className="academy-home__link" to="/positive-mentoring">See mentoring options</Link>
              </div>
            </div>
            <img
              src="/assets/images/slider/academy-workshop-720.webp"
              srcSet="/assets/images/slider/academy-workshop-420.webp 420w, /assets/images/slider/academy-workshop-720.webp 720w, /assets/images/slider/academy-workshop-1100.webp 1100w"
              sizes="(max-width: 760px) calc(100vw - 36px), (max-width: 1170px) 46vw, 530px"
              alt="Dr. Naveen Ellangala speaking with visitors at the MindGym centre"
              width={720}
              height={436}
              fetchPriority="high"
            />
          </div>
        </section>

        <section className="academy-home__section academy-home__container" aria-labelledby="home-programs">
          <h2 id="home-programs">Find the right way to learn</h2>
          <div className="academy-home__rows">
            {primaryPrograms.map(({ title, description, to }) => (
              <div className="academy-home__row" key={to}>
                <h3><Link to={to}>{title}</Link></h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
          <p><Link className="academy-home__link" to="/events">View upcoming events</Link></p>
        </section>

        <section className="academy-home__about" aria-labelledby="home-approach">
          <div className="academy-home__container academy-home__split">
            <div>
              <h2 id="home-approach">Our approach to mind training</h2>
              <p>{whyChoose.text2}</p>
              <Link className="academy-home__link" to="/about">Get to know the Academy</Link>
            </div>
            <div>
              <h2>{therapy.founderInfo.name}</h2>
              <p>{therapy.rightBox.description}</p>
              <Link className="academy-home__link" to="/founder">Meet the founder</Link>
            </div>
          </div>
        </section>

        <section className="academy-home__section academy-home__container academy-home__split">
          <div>
            <h2>Featured programs</h2>
            <ul className="academy-home__list">
              {featuredPrograms.map(({ title, link }) => <li key={link}><Link to={link}>{title}</Link></li>)}
            </ul>
          </div>
          <div>
            <h2>Articles and books</h2>
            <ul className="academy-home__list">
              {blog.posts.map(({ title, link }) => <li key={link}><Link to={link.replace('/insights/', '/blog/')}>{title}</Link></li>)}
              <li><Link to="/resources">Browse the Academy’s books</Link></li>
            </ul>
          </div>
        </section>

        <section className="academy-home__about">
          <div className="academy-home__container">
            <h2>Talk with the Academy</h2>
            <p>Get help choosing a program or ask about bringing a workshop to your school or organisation.</p>
            <Link className="academy-home__button" to="/contact">Contact the Academy</Link>
          </div>
        </section>
      </main>

      <FooterOne />
    </div>
  );
}
