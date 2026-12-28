import React from 'react';
import { useLocation } from 'react-router-dom';
import { commonContent } from '../../contents/common.content';

// There was no call/WhatsApp enquiry CTA visible on page load anywhere on
// the site — the only click-to-call links lived in the footer (bottom of
// the page) and inside the mobile hamburger menu (requires opening it
// first). For a visitor who lands from an ad or a shared link and wants to
// enquire immediately, that's an easy enquiry lost. This renders a small,
// persistent WhatsApp + call button, visible on load, on every public page.
export default function FloatingContactCTA() {
  const { pathname } = useLocation();

  const hiddenPrefixes = ['/admin', '/login', '/cart', '/checkout', '/demo-landing'];
  if (pathname === '/' || hiddenPrefixes.some((p) => pathname.startsWith(p))) {
    return null;
  }

  const { contactPhoneCall } = commonContent.footer || {};
  const whatsappNumber = (contactPhoneCall || '').replace(/[^0-9]/g, '');

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '16px',
        zIndex: 999,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}
    >
      {whatsappNumber && (
        <a
          href={`https://wa.me/${whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '50%',
            backgroundColor: '#25D366',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
            color: '#fff',
            fontSize: '26px',
            textDecoration: 'none'
          }}
        >
          <i className="fab fa-whatsapp" aria-hidden="true"></i>
        </a>
      )}
      {contactPhoneCall && (
        <a
          href={`tel:${contactPhoneCall}`}
          aria-label="Call us"
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '50%',
            backgroundColor: '#CA8A38',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
            color: '#fff',
            fontSize: '20px',
            textDecoration: 'none'
          }}
        >
          <i className="fas fa-phone-alt" aria-hidden="true"></i>
        </a>
      )}
    </div>
  );
}
