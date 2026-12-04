import React from 'react';
import LegalPageLayout from '../components/common/LegalPageLayout';

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout
      title="Refund & Cancellation Policy"
      path="/refund-policy"
      description="Refund and cancellation terms for workshop and mentoring enrolments, event registrations, and book orders at Ellangala’s Academy."
      updatedOn="December 2026"
    >
      <p>
        We want every participant and reader to feel confident booking with us. This policy
        explains when a refund or cancellation is possible.
      </p>

      <h2>Workshops, Mentoring Programmes and Events</h2>
      <ul>
        <li>Cancellations made at least 7 days before the start date are eligible for a full refund, minus any payment-gateway transaction fee.</li>
        <li>Cancellations made between 3–7 days before the start date are eligible for a 50% refund.</li>
        <li>Cancellations made less than 3 days before the start date, or after the programme has started, are not eligible for a refund.</li>
        <li>If the Academy cancels or reschedules a workshop, mentoring session or event, you will be offered a full refund or a transfer to the next available batch, your choice.</li>
        <li>No-shows (registered but did not attend) are not eligible for a refund.</li>
      </ul>

      <h2>Books and Physical Resources</h2>
      <ul>
        <li>If a book arrives damaged, defective, or different from what was ordered, write to us within 7 days of delivery with photos, and we will arrange a replacement or full refund including return shipping.</li>
        <li>Once a book is delivered in good condition, we do not accept returns for change of mind, as these are printed-to-order/limited-stock titles.</li>
      </ul>

      <h2>Digital Resources</h2>
      <p>
        Digital downloads (workbooks, affirmation card PDFs, app subscriptions) are non-refundable
        once the download link has been accessed, except where the file is defective or does not
        match its description.
      </p>

      <h2>How to Request a Refund</h2>
      <p>
        Email <a href="mailto:info@ellangala.com">info@ellangala.com</a> or WhatsApp/call{' '}
        <a href="tel:+919986744700">+91 99867 44700</a> with your order ID, registration
        confirmation, or payment reference. Approved refunds are processed to the original payment
        method via Razorpay within 7–10 business days.
      </p>
    </LegalPageLayout>
  );
}
