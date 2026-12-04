import React from 'react';
import LegalPageLayout from '../components/common/LegalPageLayout';

export default function ShippingPolicyPage() {
  return (
    <LegalPageLayout
      title="Shipping Policy"
      path="/shipping-policy"
      description="Shipping timelines, charges, and delivery areas for physical book orders placed on ellangala.com."
      updatedOn="December 2026"
    >
      <p>
        This policy covers delivery of physical books and printed resources ordered through our{' '}
        <a href="/resources">Resources & Books</a> store. Digital resources and workshop/event
        enrolments are not shipped — access is provided by email/WhatsApp after confirmation.
      </p>

      <h2>Delivery Areas</h2>
      <p>
        We currently ship across India. For delivery outside India, please write to us at{' '}
        <a href="mailto:info@ellangala.com">info@ellangala.com</a> before ordering to confirm
        feasibility and shipping charges.
      </p>

      <h2>Processing & Delivery Time</h2>
      <ul>
        <li>Orders are processed within 1–2 business days of payment confirmation (or order placement, for Cash on Delivery).</li>
        <li>Delivery typically takes 4–8 business days within India depending on your location and courier partner serviceability.</li>
        <li>You will receive order and dispatch updates by email and/or WhatsApp to the number provided at checkout.</li>
      </ul>

      <h2>Shipping Charges</h2>
      <p>
        Shipping charges, if any, are calculated at checkout based on your delivery state and
        shown before you confirm payment. Orders above the free-shipping threshold shown at
        checkout ship free within India.
      </p>

      <h2>Cash on Delivery</h2>
      <p>
        Where offered, Cash on Delivery is available for eligible pin codes. The courier partner
        will collect payment at the time of delivery.
      </p>

      <h2>Damaged or Missing Items</h2>
      <p>
        If your order arrives damaged or incomplete, please contact us within 7 days of delivery
        with photos of the package and item — see our{' '}
        <a href="/refund-policy">Refund &amp; Cancellation Policy</a> for how we resolve this.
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
