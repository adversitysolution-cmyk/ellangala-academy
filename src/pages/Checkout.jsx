import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import HeaderOne from '../components/layout/HeaderOne';
import FooterOne from '../components/layout/FooterOne';
import PageHeader from '../components/common/PageHeader';
import Preloader from '../components/layout/Preloader';
import CustomCursor from '../components/layout/CustomCursor';
import SearchPopup from '../components/layout/SearchPopup';
import ScrollToTop from '../components/layout/ScrollToTop';
import { useUterpyPlugins } from '../hooks/useUterpyPlugins';
import { useCart } from '../context/CartContext';
import { orderService } from '../admin/services/orderService';
import { paymentService } from '../admin/services/paymentService';
import SEO from '../seo/SEO';
import { checkoutShipping } from '../shared/checkoutShipping';
import { emailError, EMAIL_INPUT_PATTERN, EMAIL_INPUT_TITLE } from '../shared/email';

export default function Checkout() {
  useUterpyPlugins();
  const navigate = useNavigate();
  const {
    cartItems, subtotal, discountAmount, shippingLocation, clearCart,
    couponCode, couponError, couponSuccess, couponLoading, applyCoupon, removeCoupon
  } = useCart();
  const [inputCoupon, setInputCoupon] = useState('');

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    country: shippingLocation.country === 'Worldwide' ? 'Worldwide' : 'India',
    streetAddress: '',
    city: '',
    state: shippingLocation.state || 'Karnataka',
    zipcode: '',
    phone: '',
    email: '',
    orderNotes: '',
    paymentMethod: 'cod'
  });

  const shipping = cartItems.length ? checkoutShipping(subtotal, formData.state, formData.country) : 0;
  const total = Math.max(0, subtotal + shipping - discountAmount);

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!formData.firstName || !formData.phone || !formData.streetAddress) {
      alert('Please fill in your name, phone number, and delivery address.');
      return;
    }
    const checkoutEmailProblem = emailError(formData.email);
    if (checkoutEmailProblem) {
      setOrderError(checkoutEmailProblem);
      return;
    }

    setIsPlacingOrder(true);
    setOrderError('');

    try {
      const created = await orderService.addOrder({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        streetAddress: formData.streetAddress,
        city: formData.city,
        state: formData.state,
        zipcode: formData.zipcode,
        country: formData.country,
        cartItems: cartItems,
        subtotal: subtotal,
        shipping: shipping,
        discountAmount: discountAmount,
        total: total,
        couponCode: couponCode || undefined,
        paymentMethod: formData.paymentMethod,
        orderNotes: formData.orderNotes
      });

      if (formData.paymentMethod === 'online') {
        await paymentService.payForOrder(created, { name: created.customerName, email: formData.email, contact: formData.phone });
      }

      setPlacedOrder(created);
      setOrderPlaced(true);
      clearCart();
    } catch (err) {
      setOrderError(err.message || 'Could not place your order. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <>
      <CustomCursor />
      <Preloader />

      <div className="page-wrapper">
        <SEO title="Checkout | Ellangala’s Academy" noindex={true} />
        <HeaderOne />
        <PageHeader title="Checkout" pageName="Checkout" />

        {/* Start Checkout Area */}
        <section className="checkout-area">
          <div className="container">
            {orderPlaced ? (
              <div className="text-center py-5">
                <div style={{ maxWidth: '650px', margin: '0 auto', backgroundColor: '#fcfaf7', padding: '50px 30px', borderRadius: '12px', border: '1px solid #e8e2d8' }}>
                  <i className="fas fa-check-circle text-success" style={{ fontSize: '64px', marginBottom: '20px' }}></i>
                  <h2 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '15px' }}>Thank You For Your Order!</h2>
                  <p style={{ fontSize: '17px', color: '#555', lineHeight: '1.7', marginBottom: '10px' }}>
                    Your book order has been successfully placed{formData.paymentMethod === 'online' ? ' and your payment was received' : ''}. We will contact you at <strong>{formData.phone}</strong> and ship your books to <strong>{formData.city}, {formData.state}</strong> shortly.
                  </p>
                  {placedOrder?.id && (
                    <p style={{ fontSize: '15px', color: '#0F231B', marginBottom: '25px' }}>
                      Your Order ID: <strong>{placedOrder.id}</strong> — save this to track your order status.
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <Link to="/resources" className="thm-btn">
                      <span>Continue Browsing Books</span>
                    </Link>
                    {placedOrder?.id && (
                      <Link
                        to={`/track-order?orderId=${encodeURIComponent(placedOrder.id)}`}
                        style={{ padding: '12px 28px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#334155', textDecoration: 'none', fontWeight: '700', fontSize: '14px', display: 'inline-flex', alignItems: 'center' }}
                      >
                        Track Your Order
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="row">
                <div className="col-xl-8 col-lg-7 col-md-12 col-sm-12">
                  <div className="form billing-info">
                    <div className="title">
                      <h3>Billing & Delivery details</h3>
                    </div>
                    <form onSubmit={handlePlaceOrder}>
                      <div className="row">
                        <div className="col-lg-6 col-md-6">
                          <div className="field-label">First name *</div>
                          <div className="field-input">
                            <input
                              type="text"
                              name="firstName"
                              placeholder="First name"
                              value={formData.firstName}
                              onChange={handleChange}
                              required
                            />
                          </div>
                        </div>
                        <div className="col-lg-6 col-md-6">
                          <div className="field-label">Last name *</div>
                          <div className="field-input">
                            <input
                              type="text"
                              name="lastName"
                              placeholder="Last name"
                              value={formData.lastName}
                              onChange={handleChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="col-lg-12">
                          <div className="field-label">Country / Region *</div>
                          <div className="field-input">
                            <input
                              type="text"
                              name="country"
                              value={formData.country}
                              onChange={handleChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="col-lg-12">
                          <div className="field-label">Street address *</div>
                          <div className="field-input address">
                            <input
                              type="text"
                              name="streetAddress"
                              placeholder="House number and street name"
                              value={formData.streetAddress}
                              onChange={handleChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="col-lg-6 col-md-6">
                          <div className="field-label">Town / City *</div>
                          <div className="field-input address">
                            <input
                              type="text"
                              name="city"
                              placeholder="Town or City"
                              value={formData.city}
                              onChange={handleChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="col-lg-6 col-md-6">
                          <div className="field-label">State *</div>
                          <div className="field-input">
                            <input
                              type="text"
                              name="state"
                              placeholder="State (e.g. Karnataka)"
                              value={formData.state}
                              onChange={handleChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="col-lg-6 col-md-6">
                          <div className="field-label">PIN / ZIP Code *</div>
                          <div className="field-input">
                            <input
                              type="text"
                              name="zipcode"
                              placeholder="PIN / ZIP Code"
                              value={formData.zipcode}
                              onChange={handleChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="col-lg-6 col-md-6">
                          <div className="field-label">Phone Number *</div>
                          <div className="field-input">
                            <input
                              type="tel"
                              name="phone"
                              placeholder="Phone number"
                              value={formData.phone}
                              onChange={handleChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="col-lg-12">
                          <div className="field-label">Email address *</div>
                          <div className="field-input">
                            <input
                              type="email"
                              name="email"
                              placeholder="Email address"
                              value={formData.email}
                              onChange={handleChange}
                              pattern={EMAIL_INPUT_PATTERN}
                              title={EMAIL_INPUT_TITLE}
                              autoComplete="email"
                              required
                            />
                          </div>
                        </div>

                        <div className="col-lg-12">
                          <div className="field-label">Order notes (optional)</div>
                          <div className="field-input">
                            <textarea
                              name="orderNotes"
                              placeholder="Special notes for delivery or book dedication..."
                              value={formData.orderNotes}
                              onChange={handleChange}
                            ></textarea>
                          </div>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Start Checkout Area Sidebar */}
                <div className="col-xl-4 col-lg-5 col-md-12 col-sm-12 mt-4 mt-lg-0">
                  <div className="checkout-area__sidebar">
                    <div className="checkout-area__sidebar-single">
                      <div className="title">
                        <h3>Your Order</h3>
                      </div>
                      <ul>
                        {cartItems && cartItems.length > 0 ? (
                          cartItems.map((item) => (
                            <li key={item.id}>
                              <div className="text-box d-flex align-items-center">
                                <div className="img-box me-3" style={{ width: '50px', height: '60px', overflow: 'hidden' }}>
                                  <img src={item.img} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                </div>
                                <div className="title-one">
                                  <p style={{ margin: 0, fontSize: '14px', fontWeight: '600' }}>
                                    {item.title} <br />
                                    <span style={{ fontSize: '12px', color: '#888' }}>Qty: {item.quantity}</span>
                                  </p>
                                </div>
                              </div>
                              <div className="price">
                                <p>₹{(item.price * item.quantity).toFixed(2)}</p>
                              </div>
                            </li>
                          ))
                        ) : (
                          <li>
                            <p className="text-muted">No items in cart</p>
                          </li>
                        )}

                        <li className="bg">
                          <div className="text-box">
                            <div className="title-box">
                              <p>Subtotal</p>
                            </div>
                          </div>
                          <div className="price">
                            <p>₹{subtotal}.00</p>
                          </div>
                        </li>

                        {discountAmount > 0 && (
                          <li className="bg">
                            <div className="text-box">
                              <div className="title-box">
                                <p>Discount ({couponCode})</p>
                              </div>
                            </div>
                            <div className="price">
                              <p style={{ color: '#28a745' }}>-₹{discountAmount}.00</p>
                            </div>
                          </li>
                        )}

                        <li className="bg">
                          <div className="text-box">
                            <div className="title-box">
                              <p>Shipping ({formData.state || 'Karnataka'})</p>
                            </div>
                          </div>
                          <div className="price">
                            <p>{shipping === 0 ? 'FREE' : `₹${shipping}.00`}</p>
                          </div>
                        </li>

                        <li className="bg">
                          <div className="text-box">
                            <div className="title-box">
                              <p>
                                <strong>Total Amount</strong>
                              </p>
                            </div>
                          </div>
                          <div className="price">
                            <p>
                              <strong>₹{total}.00</strong>
                            </p>
                          </div>
                        </li>
                      </ul>

                      <div className="coupon-box mt-4">
                        <div className="title-box mb-2"><p><strong>Have a coupon?</strong></p></div>
                        {couponCode ? (
                          <div className="alert alert-success d-flex justify-content-between align-items-center flex-wrap gap-2" style={{ padding: '8px 14px', marginBottom: 0 }}>
                            <span><i className="fas fa-check-circle me-2"></i>{couponSuccess || `Coupon ${couponCode} applied`}</span>
                            <button type="button" className="btn btn-sm btn-link text-danger p-0" onClick={removeCoupon}>Remove</button>
                          </div>
                        ) : (
                          <>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <input
                                type="text"
                                placeholder="Enter coupon code"
                                value={inputCoupon}
                                onChange={(e) => setInputCoupon(e.target.value)}
                                style={{ flex: '1 1 160px', minWidth: 0, padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '14px' }}
                              />
                              <button
                                type="button"
                                className="thm-btn"
                                disabled={couponLoading}
                                onClick={() => applyCoupon(inputCoupon)}
                                style={{ padding: '10px 18px', fontSize: '13px', flexShrink: 0 }}
                              >
                                <span>{couponLoading ? '…' : 'Apply'}</span>
                              </button>
                            </div>
                            {couponError && <p style={{ color: '#DC2626', fontSize: '13px', margin: '6px 0 0' }}>{couponError}</p>}
                          </>
                        )}
                      </div>

                      <div className="payment-method mt-4">
                        <div className="title-box mb-2"><p><strong>Payment Method</strong></p></div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="cod"
                            checked={formData.paymentMethod === 'cod'}
                            onChange={handleChange}
                          />
                          <span>Cash on Delivery</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="online"
                            checked={formData.paymentMethod === 'online'}
                            onChange={handleChange}
                          />
                          <span>Pay Online (UPI / Card / Netbanking)</span>
                        </label>
                      </div>

                      {orderError && (
                        <p className="text-danger mt-3 mb-0">{orderError}</p>
                      )}

                      <div className="btn-box mt-4">
                        <button
                          type="button"
                          className="thm-btn w-100"
                          disabled={cartItems.length === 0 || isPlacingOrder}
                          onClick={handlePlaceOrder}
                        >
                          <span>
                            {isPlacingOrder
                              ? 'Processing...'
                              : formData.paymentMethod === 'online'
                                ? `Pay ₹${total}.00`
                                : 'Place Order'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
        {/* End Checkout Area */}

        <FooterOne />
      </div>

      <SearchPopup />
      <ScrollToTop />
    </>
  );
}
