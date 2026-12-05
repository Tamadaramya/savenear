import assert from 'node:assert/strict';
import test from 'node:test';
import { validationResult } from 'express-validator';
import {
  openingHoursRules, updateProfileRules, forgotPasswordRules, resetPasswordRules, registerRules, loginRules,
} from '../validators/authValidators.js';
import {
  adminOtpRequestRules, adminOtpVerifyRules, adminShopListQueryRules, shopApprovalRules,
} from '../validators/adminValidators.js';
import { reviewRules } from '../validators/reviewValidators.js';
import { impactMetrics, impactPipeline } from '../services/impactService.js';
import { pickupExpiry, PICKUP_HOLD_MS } from '../services/reservationService.js';
import { effectiveNearbyRadiusKm } from '../utils/geo.js';
import { deliverWithBrevo, escapeHtml } from '../services/emailService.js';
import { saveImage } from '../services/imageService.js';
import { requiresLocationForProductSearch } from '../controllers/productController.js';
import { assertCustomerCanPurchaseFromShop } from '../services/purchaseRules.js';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import { PUBLIC_ROLES, ROLES } from '../utils/constants.js';

async function validationErrors(rules, body) {
  const req = { body, headers: {}, params: {}, query: {}, cookies: {} };
  for (const rule of rules) await rule.run(req);
  return validationResult(req).array();
}

async function queryValidationErrors(rules, query) {
  const req = { body: {}, headers: {}, params: {}, query, cookies: {} };
  for (const rule of rules) await rule.run(req);
  return validationResult(req).array();
}

const weeklyHours = Array.from({ length: 7 }, (_, day) => (
  day === 0
    ? { day, closed: true }
    : { day, closed: false, open: '09:00', close: '18:00' }
));

test('opening hours accept a complete week and parse multipart JSON', async () => {
  const body = { openingHours: JSON.stringify(weeklyHours) };
  const errors = await validationErrors([openingHoursRules()], body);
  assert.equal(errors.length, 0);
  assert.equal(body.openingHours, JSON.stringify(weeklyHours));
});

test('opening hours reject duplicate weekdays and invalid ranges', async () => {
  const duplicateDays = weeklyHours.map((entry) => ({ ...entry }));
  duplicateDays[6].day = 5;
  assert.ok((await validationErrors([openingHoursRules()], { openingHours: duplicateDays })).length);

  const invalidRange = weeklyHours.map((entry) => ({ ...entry }));
  invalidRange[1] = { day: 1, closed: false, open: '18:00', close: '09:00' };
  assert.ok((await validationErrors([openingHoursRules()], { openingHours: invalidRange })).length);
});

test('review ratings are constrained to one through five stars', async () => {
  assert.equal((await validationErrors(reviewRules, { rating: 5 })).length, 0);
  assert.ok((await validationErrors(reviewRules, { rating: 6 })).length);
});

test('user email uniqueness is scoped to role, allowing one account for each role', () => {
  const index = User.schema.indexes().find(([keys]) => keys.email === 1 && keys.role === 1);
  assert.equal(index?.[1].unique, true);
  assert.equal(User.schema.path('email').options.unique, undefined);
});

test('admin role is private to admin bootstrap and OTP authentication', async () => {
  assert.ok(ROLES.includes('admin'));
  assert.ok(!PUBLIC_ROLES.includes('admin'));
  assert.ok((await validationErrors(registerRules, { role: 'admin' })).some((error) => error.path === 'role'));
  assert.ok((await validationErrors(loginRules, {
    email: 'admin@example.com', password: 'Password123', role: 'admin',
  })).some((error) => error.path === 'role'));
  assert.equal((await validationErrors(adminOtpRequestRules, {
    email: 'admin@example.com', password: 'Password123',
  })).length, 0);
  assert.equal((await validationErrors(adminOtpVerifyRules, {
    email: 'admin@example.com', otp: '012345',
  })).length, 0);
  assert.ok((await validationErrors(adminOtpVerifyRules, {
    email: 'admin@example.com', otp: '12ab56',
  })).length);
});

test('new shops require explicit admin approval before public visibility', async () => {
  const status = Shop.schema.path('verificationStatus');
  assert.equal(status.defaultValue, 'pending');
  assert.deepEqual(status.enumValues, ['pending', 'approved', 'rejected']);
  assert.equal((await validationErrors(shopApprovalRules, { status: 'approved' })).length, 0);
  assert.ok((await validationErrors(shopApprovalRules, { status: 'pending' })).length);
  assert.equal((await queryValidationErrors(adminShopListQueryRules, { status: 'approved' })).length, 0);
  assert.equal((await queryValidationErrors(adminShopListQueryRules, { status: 'all' })).length, 0);
  assert.ok((await queryValidationErrors(adminShopListQueryRules, { status: 'unknown' })).length);
});

test('customers cannot purchase from a shop owned by their account or shared email', () => {
  const customer = { _id: 'customer-account', email: 'buyer@example.com' };
  assert.throws(
    () => assertCustomerCanPurchaseFromShop(customer, { owner: { _id: 'shop-owner', email: ' BUYER@example.com ' } }),
    { status: 403 }
  );
  assert.throws(
    () => assertCustomerCanPurchaseFromShop(customer, { owner: { _id: 'customer-account', email: 'owner@example.com' } }),
    { status: 403 }
  );
  assert.doesNotThrow(
    () => assertCustomerCanPurchaseFromShop(customer, { owner: { _id: 'different-owner', email: 'owner@example.com' } })
  );
});

test('customers can save a nearby radius from 1 to 100 km', async () => {
  assert.equal((await validationErrors(updateProfileRules, { nearbyRadiusKm: '35' })).length, 0);
  assert.ok((await validationErrors(updateProfileRules, { nearbyRadiusKm: '0' })).length);
  assert.ok((await validationErrors(updateProfileRules, { nearbyRadiusKm: '101' })).length);
  assert.ok((await validationErrors(updateProfileRules, { nearbyRadiusKm: '2.5' })).length);
});

test('password reset endpoints validate email, six-digit OTP, and password rules', async () => {
  assert.equal((await validationErrors(forgotPasswordRules, { email: 'person@example.com', role: 'customer' })).length, 0);
  assert.ok((await validationErrors(forgotPasswordRules, { email: 'invalid', role: 'customer' })).length);
  const valid = { email: 'person@example.com', role: 'shopkeeper', otp: '012345', password: 'Password123' };
  assert.equal((await validationErrors(resetPasswordRules, valid)).length, 0);
  assert.ok((await validationErrors(resetPasswordRules, { ...valid, otp: '12345' })).length);
  assert.ok((await validationErrors(resetPasswordRules, { ...valid, otp: '12ab56' })).length);
  assert.ok((await validationErrors(resetPasswordRules, { ...valid, password: 'short' })).length);
});

test('email templates can escape user-provided HTML', () => {
  assert.equal(escapeHtml('<script>"&</script>'), '&lt;script&gt;&quot;&amp;&lt;/script&gt;');
});

test('production image uploads fail when persistent storage is not configured', async () => {
  const keys = ['NODE_ENV', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  process.env.NODE_ENV = 'production';
  keys.slice(1).forEach((key) => { delete process.env[key]; });
  try {
    await assert.rejects(
      saveImage({ mimetype: 'image/png', buffer: Buffer.from('image') }, {}),
      { status: 503, message: 'Image storage is not configured. Please contact support.' }
    );
  } finally {
    keys.forEach((key) => {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    });
  }
});

test('shop-specific product searches do not require customer location', () => {
  const shopId = '507f1f77bcf86cd799439011';
  assert.equal(requiresLocationForProductSearch({ shopId }, false, false), false);
  assert.equal(requiresLocationForProductSearch({}, false, false), true);
});

test('Brevo email delivery uses the transactional API and reports provider errors', async () => {
  const originalFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, status: 201, statusText: 'Created' };
  };
  try {
    await deliverWithBrevo(
      { to: 'buyer@example.com', subject: 'Code', html: '<p>123456</p>', text: '123456' },
      'test-api-key',
      { name: 'SaveNear', email: 'verified@example.com' }
    );
    assert.equal(request.url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(request.options.method, 'POST');
    assert.equal(request.options.headers['api-key'], 'test-api-key');
    assert.deepEqual(JSON.parse(request.options.body), {
      sender: { name: 'SaveNear', email: 'verified@example.com' },
      to: [{ email: 'buyer@example.com' }],
      subject: 'Code',
      htmlContent: '<p>123456</p>',
      textContent: '123456',
    });

    globalThis.fetch = async () => ({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: async () => 'Invalid API key',
    });
    await assert.rejects(
      deliverWithBrevo(
        { to: 'buyer@example.com', subject: 'Code', html: '', text: '' },
        'invalid-test-key',
        { name: 'SaveNear', email: 'verified@example.com' }
      ),
      /Brevo API request failed \(401\): Invalid API key/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('nearby radius defaults to 20 km and cannot exceed the saved account radius', () => {
  assert.equal(effectiveNearbyRadiusKm(undefined), 20);
  assert.equal(effectiveNearbyRadiusKm(80, 35), 35);
  assert.equal(effectiveNearbyRadiusKm(10, 35), 10);
  assert.equal(effectiveNearbyRadiusKm(undefined, 50), 50);
});

test('impact metrics expose only completed-order counts and monetary savings', () => {
  assert.deepEqual(
    impactMetrics([{ completedOrders: 2, itemsCollected: 5, moneySaved: 87.5 }]),
    { completedOrders: 2, itemsCollected: 5, moneySaved: 87.5 }
  );
  assert.deepEqual(impactMetrics([]), { completedOrders: 0, itemsCollected: 0, moneySaved: 0 });
  assert.equal(impactPipeline({ customer: 'customer-id' })[0].$match.status, 'completed');
});

test('pickup expiry is exactly 24 hours after acceptance', () => {
  const acceptedAt = new Date('2026-01-01T10:00:00.000Z');
  assert.equal(pickupExpiry(acceptedAt).getTime() - acceptedAt.getTime(), PICKUP_HOLD_MS);
});
