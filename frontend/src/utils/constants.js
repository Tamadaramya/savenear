export const TOKEN_KEY = 'savenear_token';

export const CATEGORIES = [
  'Dairy', 'Bakery', 'Fruits & Vegetables', 'Beverages', 'Snacks', 'Packaged Food',
  'Frozen Food', 'Meat & Seafood', 'Personal Care', 'Household', 'Health & Wellness', 'Pet Supplies', 'Other',
];

export const CATEGORY_EMOJI = {
  Dairy: '🥛', Bakery: '🥐', 'Fruits & Vegetables': '🥦', Beverages: '🧃', Snacks: '🍿', 'Packaged Food': '🍜',
  'Frozen Food': '🧊', 'Meat & Seafood': '🍗', 'Personal Care': '🧴', Household: '🧽', 'Health & Wellness': '💊',
  'Pet Supplies': '🐾', Other: '🛒',
};

export const RADIUS_OPTIONS = [1, 5, 10, 20, 50, 100];

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Chandigarh', 'Puducherry',
];

export const ORDER_STATUS = {
  pending: { label: 'Pending', cls: 'bg-amber-100 text-amber-800' },
  accepted: { label: 'Accepted', cls: 'bg-blue-100 text-blue-800' },
  ready: { label: 'Ready for pickup', cls: 'bg-brand-100 text-brand-800' },
  completed: { label: 'Completed', cls: 'bg-gray-200 text-gray-700' },
  rejected: { label: 'Rejected', cls: 'bg-red-100 text-red-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-100 text-red-700' },
};
