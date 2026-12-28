import { checkoutShipping } from '../../src/shared/checkoutShipping.js';
import { shopContent } from '../../src/contents/shop.content.js';
import { createCheckoutProof } from '../lib/checkoutProof.js';
import { emailError, normalizeEmail } from '../../src/shared/email.js';
import {
  getDbOrders,
  getDbProducts,
  getDbOrderById,
  createDbOrder,
  updateDbOrderStatus,
  validateDbCoupon,
  incrementCouponUsage
} from '../db/store.js';
import { asyncRouter } from '../lib/asyncRouter.js';
import { sendMail } from '../lib/mailer.js';
import { siteConfig } from '../../src/seo/siteConfig.js';
import { createNotification } from '../db/notificationStore.js';

const STATUS_MESSAGES = {
  New: 'has been received and is being reviewed',
  Processing: 'is now being processed',
  Shipped: 'has been shipped',
  Delivered: 'has been delivered',
  Cancelled: 'has been cancelled'
};

function sendOrderStatusEmail(order) {
  const trackUrl = `${siteConfig.url}/track-order?orderId=${encodeURIComponent(order.id)}`;
  const statusPhrase = STATUS_MESSAGES[order.status] || `is now marked as "${order.status}"`;
  return sendMail({
    to: order.email,
    subject: `Your order ${order.id} ${statusPhrase}`,
    text: `Hi ${order.customerName || ''},\n\nYour order ${order.id} ${statusPhrase}.\n\nTrack your order: ${trackUrl}\n\n— Ellangala’s Academy`
  });
}

const router = asyncRouter();

// Public: POST /api/orders (checkout submission)
router.post('/orders', async (req, res) => {
  const limits = { firstName: 100, lastName: 100, phone: 40, streetAddress: 500,
    email: 254, state: 100, city: 100, zipcode: 30, country: 100, orderNotes: 2000 };
  const address = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = req.body?.[key] ?? '';
    if (typeof value !== 'string' || value.length > max) {
      return res.status(400).json({ error: 'A checkout field is invalid or too long.' });
    }
    address[key] = value.trim();
  }
  const { firstName, phone, streetAddress } = address;
  if (!firstName || !phone || !streetAddress) {
    return res.status(400).json({ error: 'Name, phone and delivery address are required.' });
  }
  // The order confirmation and tracking both rely on the checkout email.
  const emailProblem = emailError(address.email);
  if (emailProblem) return res.status(400).json({ error: emailProblem });
  const { cartItems } = req.body;
  if (!Array.isArray(cartItems) || cartItems.length === 0 || cartItems.length > 40) {
    return res.status(400).json({ error: 'Your order must include between 1 and 40 items.' });
  }

  const catalog = new Map(shopContent.shop.products.map((product) => [product.id, product]));
  for (const product of await getDbProducts()) catalog.set(product.id, product);
  const quantities = new Map();
  for (const item of cartItems) {
    const quantity = item?.quantity;
    if (typeof item?.id !== 'string' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return res.status(400).json({ error: 'Check the item quantities in your cart.' });
    }
    quantities.set(item.id, (quantities.get(item.id) || 0) + quantity);
  }
  const products = [];
  for (const [id, quantity] of quantities) {
    const product = catalog.get(id);
    const price = product?.numericPrice ?? Number(String(product?.price || '').replace(/[₹,\s]/g, ''));
    if (!product || (product.status && product.status !== 'published') || product.inStock === false
      || quantity > 99 || (product.stock != null && quantity > product.stock)
      || !Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'An item or quantity in your cart is unavailable.' });
    }
    products.push({ id, quantity, price, title: product.title, img: product.image || product.img, link: `/shop/${id}` });
  }

  const { state, country } = address;
  const subtotal = products.reduce((total, item) => total + item.price * item.quantity, 0);
  const shipping = checkoutShipping(subtotal, state, country);
  const payload = {
    ...address,
    email: normalizeEmail(address.email),
    cartItems: products,
    subtotal,
    shipping,
    couponCode: null,
    discountAmount: 0,
    paymentMethod: req.body.paymentMethod === 'online' ? 'online' : 'cod'
  };
  if (req.body.couponCode) {
    if (typeof req.body.couponCode !== 'string') return res.status(400).json({ error: 'Invalid coupon.' });
    const check = await validateDbCoupon(req.body.couponCode, subtotal);
    if (!check.ok) return res.status(400).json({ error: check.error, couponRejected: true });
    payload.discountAmount = check.discount;
    payload.couponCode = check.coupon.code;
  }
  payload.total = Math.max(0, subtotal - payload.discountAmount + shipping);

  const order = await createDbOrder(payload);

  createNotification({
    type: 'order',
    title: `New Book Order #${order.id}`,
    message: `${payload.firstName || 'Customer'} placed an order for ₹${payload.total || 0}`,
    authorName: payload.firstName || 'Customer',
    authorEmail: payload.email || '',
    targetUrl: `/admin/orders/${order.id}`,
    metadata: { orderId: order.id }
  }).catch?.(() => {});

  res.status(201).json({ ...order, checkoutProof: createCheckoutProof('order', order.id) });

  // ponytail: counts usage at order-placement, so an abandoned online payment
  // still consumes one. Move to the payment-verify step if that matters.
  if (order.couponCode) {
    incrementCouponUsage(order.couponCode).catch(err =>
      console.error('Failed to increment coupon usage:', err.message)
    );
  }
});

// Public: POST /api/orders/track (order ID + email/phone lookup)
router.post('/orders/track', async (req, res) => {
  const { orderId, contact } = req.body || {};
  if (typeof orderId !== 'string' || typeof contact !== 'string' || !orderId.trim() || !contact.trim()) {
    return res.status(400).json({ error: 'Order ID and the email or phone used at checkout are required.' });
  }

  const order = await getDbOrderById(orderId.trim());
  const normalizedContact = contact.trim().toLowerCase();
  const digitsOnly = contact.trim().replace(/\D/g, '');
  const matches = order && (
    (order.email || '').toLowerCase() === normalizedContact ||
    (digitsOnly && (order.phone || '').replace(/\D/g, '') === digitsOnly)
  );

  if (!matches) {
    return res.status(404).json({ error: 'No order found matching that Order ID and contact info.' });
  }

  res.json({
    id: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    items: order.items,
    subtotal: order.subtotal,
    shipping: order.shipping,
    discount: order.discount,
    totalAmount: order.totalAmount,
    city: order.city,
    state: order.state,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  });
});

// Admin: GET /api/admin/orders
router.get('/admin/orders', async (req, res) => {
  res.json(await getDbOrders());
});

// Admin: GET /api/admin/orders/:id
router.get('/admin/orders/:id', async (req, res) => {
  const order = await getDbOrderById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// Admin: PATCH /api/admin/orders/:id
router.patch('/admin/orders/:id', async (req, res) => {
  const existing = await getDbOrderById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const updated = await updateDbOrderStatus(req.params.id, req.body);
  res.json(updated);

  if (req.body?.status && req.body.status !== existing.status && updated.email) {
    sendOrderStatusEmail(updated);
  }
});

export default router;
