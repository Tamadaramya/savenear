import ApiError from '../utils/ApiError.js';

export function assertCustomerCanPurchaseFromShop(customer, shop) {
  if (!shop) throw new ApiError(409, 'This shop is no longer available');

  const owner = shop.owner;
  const sameAccount = String(owner?._id || owner || '') === String(customer._id);
  const customerEmail = customer.email?.trim().toLowerCase();
  const ownerEmail = owner?.email?.trim().toLowerCase();
  if (sameAccount || (customerEmail && ownerEmail && customerEmail === ownerEmail)) {
    throw new ApiError(403, 'You cannot purchase your own products.');
  }
}
