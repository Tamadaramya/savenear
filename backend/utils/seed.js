// DEV ONLY: wipes the database and inserts demo users, shops and products.
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import { toPoint } from './geo.js';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed in production');
  process.exit(1);
}

const day = (n) => new Date(Date.now() + n * 86400000);
const base = { lat: 14.4426, lng: 79.9865 }; // Nellore - change to your city

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User, Shop, Product, Order, Cart].map((m) => m.deleteMany({})));

const shops = [
  { owner: 'Ravi Kumar', shop: 'Fresh Mart', email: 'shop1@savenear.test', dLat: 0.004, dLng: 0.003, addr: '12 Main Road, Stonehousepet' },
  { owner: 'Lakshmi Devi', shop: 'Daily Basket', email: 'shop2@savenear.test', dLat: -0.02, dLng: 0.015, addr: '4 Trunk Road, Dargamitta' },
  { owner: 'Imran Khan', shop: 'Bake & Brew', email: 'shop3@savenear.test', dLat: 0.05, dLng: -0.03, addr: '77 Gandhi Nagar' },
];
const created = [];
for (const [i, s] of shops.entries()) {
  const user = await User.create({
    name: s.owner, email: s.email, phone: `98765432${10 + i}`, password: 'Password123', role: 'shopkeeper',
    address: s.addr, city: 'Nellore', state: 'Andhra Pradesh', pincode: '524001', location: toPoint(base.lat + s.dLat, base.lng + s.dLng),
  });
  const shop = await Shop.create({
    owner: user._id, name: s.shop, description: 'Neighbourhood store clearing near-expiry stock at low prices.', address: s.addr,
    city: 'Nellore', state: 'Andhra Pradesh', pincode: '524001', phone: user.phone, location: toPoint(base.lat + s.dLat, base.lng + s.dLng),
    verificationStatus: 'approved',
  });
  created.push(shop);
}

await User.create({
  name: 'Demo Customer', email: 'customer@savenear.test', phone: '9876543200', password: 'Password123', role: 'customer',
  city: 'Nellore', state: 'Andhra Pradesh', pincode: '524001', location: toPoint(base.lat, base.lng),
});

const items = [
  ['Full Cream Milk 1L', 'Dairy', 'Amul', 68, 45, 20, 1], ['Greek Yogurt 400g', 'Dairy', 'Epigamia', 120, 70, 12, 2],
  ['Paneer 200g', 'Dairy', 'Milky Mist', 95, 60, 9, 3], ['Whole Wheat Bread', 'Bakery', 'Britannia', 55, 30, 15, 1],
  ['Chocolate Croissant', 'Bakery', '', 80, 40, 8, 0], ['Banana Bread Loaf', 'Bakery', '', 150, 90, 5, 2],
  ['Mixed Fruit Juice 1L', 'Beverages', 'Real', 120, 75, 18, 6], ['Cold Coffee 200ml', 'Beverages', 'Cavins', 40, 25, 30, 4],
  ['Masala Chips 90g', 'Snacks', "Lay's", 30, 18, 40, 12], ['Protein Bar Box (6)', 'Snacks', 'RiteBite', 360, 220, 10, 20],
  ['Instant Noodles 4-pack', 'Packaged Food', 'Maggi', 56, 38, 25, 25], ['Basmati Rice 5kg', 'Packaged Food', 'India Gate', 650, 520, 6, 28],
  ['Frozen Peas 500g', 'Frozen Food', 'Safal', 110, 70, 14, 9], ['Chicken Nuggets 400g', 'Frozen Food', 'Venky\'s', 260, 170, 7, 14],
  ['Face Wash 100ml', 'Personal Care', 'Himalaya', 180, 110, 11, 29], ['Dishwash Liquid 750ml', 'Household', 'Vim', 175, 120, 9, 21],
  ['Tomatoes 1kg', 'Fruits & Vegetables', '', 50, 28, 30, 1], ['Dog Food 1kg', 'Pet Supplies', 'Pedigree', 380, 260, 5, 18],
];
for (const [i, [name, category, brand, orig, disc, qty, exp]] of items.entries()) {
  const shop = created[i % created.length];
  await Product.create({
    name, category, brand, originalPrice: orig, discountedPrice: disc, quantity: qty, expiryDate: day(exp + 0.5),
    description: `${name} - sold at a discount because it is close to its expiry date.`,
    shop: shop._id, shopName: shop.name, location: { type: 'Point', coordinates: [...shop.location.coordinates] },
  });
}

console.log('Seeded. Logins (password: Password123): customer@savenear.test, shop1@savenear.test, shop2@savenear.test, shop3@savenear.test');
await mongoose.disconnect();
