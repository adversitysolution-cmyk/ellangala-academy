import React from 'react';
import LegalPageLayout from '../components/common/LegalPageLayout';

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      path="/privacy-policy"
      description="How Ellangala’s Academy collects, uses, and protects the personal information of students, workshop participants, book buyers, and website visitors."
      updatedOn="December 2026"
    >
      <p>
        Ellangala’s Academy ("we", "us", "our") respects your privacy. This policy explains what
        information we collect through ellangala.com, why we collect it, and how it is used and
        protected.
      </p>

      <h2>Information We Collect</h2>
      <ul>
        <li>Name, email address, phone number and WhatsApp number when you enrol in a workshop, register for an event, join a mentoring programme, order a book, or sign up for our community/WhatsApp list.</li>
        <li>Billing and delivery address when you purchase a physical book or resource.</li>
        <li>Payment information processed securely by our payment partner, Razorpay. We do not store your card, UPI or net-banking details on our servers.</li>
        <li>Account details (name, email, password) if you create a community account to comment, like or save posts on our Feed.</li>
        <li>Usage data such as pages visited and device/browser type, collected automatically via Google Analytics (GA4).</li>
      </ul>

      <h2>How We Use Your Information</h2>
      <ul>
        <li>To process workshop, mentoring and event registrations, and book orders.</li>
        <li>To send confirmations, certificates, reminders and WhatsApp/email updates about programmes you have joined.</li>
        <li>To respond to enquiries made via our contact form, phone or WhatsApp.</li>
        <li>To improve our website, programmes and content based on aggregate usage patterns.</li>
        <li>To comply with legal, accounting and payment-gateway recordkeeping requirements.</li>
      </ul>

      <h2>Sharing of Information</h2>
      <p>
        We do not sell your personal information. We share information only with service providers
        who help us run the Academy — our payment gateway (Razorpay) for processing payments, our
        hosting provider for running this website, and courier partners for shipping physical book
        orders. These providers may only use your data to perform the service we have asked for.
      </p>

      <h2>Data Security</h2>
      <p>
        We use industry-standard safeguards (HTTPS encryption, access-controlled admin accounts) to
        protect the information you share with us. No method of transmission over the internet is
        100% secure, and we cannot guarantee absolute security.
      </p>

      <h2>Your Choices</h2>
      <p>
        You may ask us to correct, update or delete your personal information, or to unsubscribe
        from WhatsApp/email updates, at any time by writing to{' '}
        <a href="mailto:info@ellangala.com">info@ellangala.com</a>.
      </p>

      <h2>Children's Privacy</h2>
      <p>
        Some of our programmes (such as Positive Parenting and Student Success workshops) are
        designed for parents, educators and students. Where a minor participates in a workshop, we
        collect information only through a parent or guardian.
      </p>

      <h2>Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. Material changes will be reflected by
        updating the "Last updated" date above.
      </p>

      <h2>Contact Us</h2>
      <p>
        410, C Block, Radiant Karel, Nayandahalli, Bengaluru, Karnataka 560039, India
        <br />
        Email: <a href="mailto:info@ellangala.com">info@ellangala.com</a>
        <br />
        Phone: <a href="tel:+919986744700">+91 99867 44700</a>
      </p>
    </LegalPageLayout>
  );
}
