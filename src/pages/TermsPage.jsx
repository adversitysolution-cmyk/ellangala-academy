import React from 'react';
import LegalPageLayout from '../components/common/LegalPageLayout';

export default function TermsPage() {
  return (
    <LegalPageLayout
      title="Terms of Use"
      path="/terms"
      description="The terms and conditions for using ellangala.com, enrolling in workshops and mentoring, and purchasing books and resources from Ellangala’s Academy."
      updatedOn="December 2026"
    >
      <p>
        These Terms of Use govern your access to and use of ellangala.com and the workshops,
        mentoring programmes, events, books and digital resources offered by Ellangala’s Academy
        ("the Academy"). By using this website or enrolling in a programme, you agree to these
        terms.
      </p>

      <h2>Programmes and Enrolment</h2>
      <ul>
        <li>Workshop, mentoring and event details (dates, fees, format) are as published on the relevant programme page at the time of booking and may change for future batches.</li>
        <li>Enrolment is confirmed only after successful payment (where applicable) or registration confirmation.</li>
        <li>Certificates are issued for programmes that offer one, subject to the attendance/completion criteria stated for that programme.</li>
      </ul>

      <h2>Payments</h2>
      <p>
        Payments for paid workshops, mentoring sessions, events and books are processed securely
        through Razorpay or via Cash on Delivery where offered at checkout. Prices are listed in
        Indian Rupees (₹) and are inclusive of applicable taxes unless stated otherwise.
      </p>

      <h2>Books and Digital Resources</h2>
      <p>
        Physical books are shipped as described in our{' '}
        <a href="/shipping-policy">Shipping Policy</a>. Digital resources (workbooks, affirmation
        cards, downloadable PDFs) are for your personal, non-commercial use and may not be
        redistributed, resold or shared publicly.
      </p>

      <h2>Community Feed</h2>
      <p>
        If you create an account to comment on or interact with our Community Feed, you agree to
        post respectful, relevant content. We reserve the right to remove content or suspend
        accounts that are abusive, spam, or unrelated to the Academy's mission.
      </p>

      <h2>Intellectual Property</h2>
      <p>
        All content on this website — including programme material, articles, book content,
        images and the Positive MindGym methodology — is the intellectual property of Dr. Naveen
        Ellangala and Ellangala’s Academy, and may not be reproduced without written permission.
      </p>

      <h2>No Substitute for Clinical Care</h2>
      <p>
        Our workshops, mentoring and MindGym content are educational and psychological
        well-being tools, not a substitute for diagnosis or treatment by a licensed mental health
        professional. If you are in crisis, please see the note on our{' '}
        <a href="/positive-mentoring">mentoring page</a> for helpline numbers.
      </p>

      <h2>Limitation of Liability</h2>
      <p>
        The Academy makes reasonable efforts to ensure the information on this site is accurate,
        but offers no warranty of outcomes from any workshop, mentoring programme or book. To the
        extent permitted by law, the Academy is not liable for indirect or consequential loss
        arising from use of this website or its programmes.
      </p>

      <h2>Governing Law</h2>
      <p>
        These terms are governed by the laws of India, and disputes are subject to the
        jurisdiction of the courts of Bengaluru, Karnataka.
      </p>

      <h2>Contact Us</h2>
      <p>
        Email: <a href="mailto:info@ellangala.com">info@ellangala.com</a>
        <br />
        Phone: <a href="tel:+919986744700">+91 99867 44700</a>
      </p>
    </LegalPageLayout>
  );
}
