import api from './api.js';

const data = (p) => p.then((r) => r.data);

export const authApi = {
  register: (body) => data(api.post('/auth/register', body)),
  login: (body) => data(api.post('/auth/login', body)),
  forgotPassword: (body) => data(api.post('/auth/forgot-password', body)),
  resetPassword: (body) => data(api.post('/auth/reset-password', body)),
  me: () => data(api.get('/auth/me')),
  updateMe: (body) => data(api.put('/auth/me', body)),
  changePassword: (body) => data(api.put('/auth/password', body)),
};

export const adminApi = {
  requestOtp: (body) => data(api.post('/admin/auth/request-otp', body)),
  verifyOtp: (body) => data(api.post('/admin/auth/verify-otp', body)),
  shops: (params) => data(api.get('/admin/shops', { params })),
  reviewShop: (id, status) => data(api.put(`/admin/shops/${id}/approval`, { status })),
};

export const productApi = {
  list: (params) => data(api.get('/products', { params })),
  mine: (params) => data(api.get('/products/my-products', { params })),
  get: (id, params) => data(api.get(`/products/${id}`, { params })),
  create: (form) => data(api.post('/products', form)),
  update: (id, body) => data(api.put(`/products/${id}`, body)),
  remove: (id) => data(api.delete(`/products/${id}`)),
};

export const shopApi = {
  list: (params) => data(api.get('/shops', { params })),
  get: (id, params) => data(api.get(`/shops/${id}`, { params })),
  mine: () => data(api.get('/shops/me')),
  stats: () => data(api.get('/shops/me/stats')),
  update: (id, form) => data(api.put(`/shops/${id}`, form)),
};

export const favoriteApi = {
  list: () => data(api.get('/favorites')),
  add: (shopId) => data(api.put(`/favorites/${shopId}`)),
  remove: (shopId) => data(api.delete(`/favorites/${shopId}`)),
};

export const notificationApi = {
  list: () => data(api.get('/notifications')),
  markRead: (id) => data(api.put(`/notifications/${id}/read`)),
  markAllRead: () => data(api.put('/notifications/read-all')),
};

export const reviewApi = {
  forShop: (shopId, params) => data(api.get(`/reviews/shops/${shopId}`, { params })),
  forOrder: (orderId) => data(api.get(`/reviews/orders/${orderId}`)),
  create: (orderId, body) => data(api.post(`/reviews/orders/${orderId}`, body)),
};

export const cartApi = {
  get: () => data(api.get('/cart')),
  add: (productId, quantity = 1) => data(api.post('/cart/items', { productId, quantity })),
  setQty: (productId, quantity) => data(api.put(`/cart/items/${productId}`, { quantity })),
  remove: (productId) => data(api.delete(`/cart/items/${productId}`)),
  clear: () => data(api.delete('/cart')),
};

export const orderApi = {
  create: (body) => data(api.post('/orders', body)),
  mine: (params) => data(api.get('/orders/my-orders', { params })),
  impact: () => data(api.get('/orders/my-impact')),
  forShop: (params) => data(api.get('/orders/shop-orders', { params })),
  get: (id) => data(api.get(`/orders/${id}`)),
  setStatus: (id, status, reason) => data(api.put(`/orders/${id}/status`, { status, reason })),
  cancel: (id, reason) => data(api.put(`/orders/${id}/cancel`, { reason })),
};

export const geoApi = {
  search: (q) => data(api.get('/geo/geocode', { params: { q } })),
  reverse: (lat, lng) => data(api.get('/geo/reverse', { params: { lat, lng } })),
};
