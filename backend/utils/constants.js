export const CATEGORIES = [
  'Dairy', 'Bakery', 'Fruits & Vegetables', 'Beverages', 'Snacks', 'Packaged Food',
  'Frozen Food', 'Meat & Seafood', 'Personal Care', 'Household', 'Health & Wellness',
  'Pet Supplies', 'Other',
];
export const PUBLIC_ROLES = ['customer', 'shopkeeper'];
export const ROLES = [...PUBLIC_ROLES, 'admin'];
export const ORDER_STATUSES = ['pending', 'accepted', 'rejected', 'ready', 'completed', 'cancelled'];
export const PRODUCT_STATUSES = ['available', 'sold_out', 'expired'];
export const DEFAULT_NEARBY_RADIUS_KM = 20;
export const MAX_NEARBY_RADIUS_KM = 100;
