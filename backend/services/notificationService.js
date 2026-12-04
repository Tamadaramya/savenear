import Favorite from '../models/Favorite.js';
import Notification from '../models/Notification.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import { appUrl, escapeHtml, queueEmail } from './emailService.js';

export async function notifyShopFollowers(shopId, product) {
  const shop = await Shop.findOne({ _id: shopId, isActive: true, verificationStatus: 'approved' }).select('_id');
  if (!shop) return;
  if (product.status !== 'available' || product.quantity <= 0 || product.expiryDate <= new Date()) {
    await Product.updateOne(
      { _id: product._id, dealAlertPending: true, dealAlertVersion: product.dealAlertVersion },
      { $set: { dealAlertPending: false, dealAlertEmailPending: false } }
    );
    return;
  }
  const favorites = await Favorite.find({ shop: shopId })
    .select('customer')
    .populate({ path: 'customer', select: 'name email emailDealAlerts' })
    .lean();
  if (favorites.length) {
    await Promise.all(favorites.map(async ({ customer }) => {
      if (!customer) return;
      try {
        await Notification.updateOne(
          { recipient: customer._id, product: product._id, type: 'deal_available', alertVersion: product.dealAlertVersion },
          {
            $setOnInsert: {
              recipient: customer._id,
              type: 'deal_available',
              shop: shopId,
              product: product._id,
              alertVersion: product.dealAlertVersion,
              message: `${product.name} is now available at a special price.`,
            },
          },
          { upsert: true }
        );
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
      if (product.dealAlertEmailPending && customer.emailDealAlerts !== false && customer.email) {
        const productUrl = appUrl(`/products/${product._id}`);
        const name = escapeHtml(product.name);
        const shopName = escapeHtml(product.shopName || 'a shop you saved');
        await queueEmail({
          to: customer.email,
          subject: 'A favorite shop has a new product',
          html: `<p>Hi ${escapeHtml(customer.name)},</p><p><strong>${name}</strong> is newly available from ${shopName}.</p><p>Quantity available: ${product.quantity}</p><p><a href="${productUrl}">View this product</a></p>`,
          text: `Hi ${customer.name},\n\n${product.name} is newly available from ${product.shopName || 'a shop you saved'}.\nQuantity available: ${product.quantity}\n\nView it here: ${productUrl}`,
          idempotencyKey: `favorite-product:${product._id}:${product.dealAlertVersion}:${customer._id}`,
        });
      }
    }));
  }
  await Product.updateOne(
    { _id: product._id, dealAlertPending: true, dealAlertVersion: product.dealAlertVersion },
    { $set: { dealAlertPending: false, dealAlertEmailPending: false } }
  );
}

export async function processPendingProductAlerts(batchSize = 100) {
  const approvedShops = await Shop.find({ isActive: true, verificationStatus: 'approved' }).distinct('_id');
  if (!approvedShops.length) return 0;
  const products = await Product.find({ dealAlertPending: true, shop: { $in: approvedShops } })
    .select('+dealAlertPending +dealAlertVersion +dealAlertEmailPending shop shopName name quantity expiryDate status')
    .limit(batchSize)
    .lean();
  for (const product of products) {
    await notifyShopFollowers(product.shop, product);
  }
  return products.length;
}

export function startNotificationJob(intervalMs = 10 * 1000) {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await processPendingProductAlerts();
    } catch (error) {
      console.error('Deal alert delivery job failed:', error.message);
    } finally {
      running = false;
    }
  };
  run();
  const timer = setInterval(run, intervalMs);
  timer.unref();
  return timer;
}
