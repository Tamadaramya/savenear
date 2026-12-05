import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiLogOut, FiMapPin } from 'react-icons/fi';
import { FiHeart, FiBell, FiShoppingBag } from 'react-icons/fi';
import PageHeader from '../components/PageHeader.jsx';
import { Input, Select } from '../components/Form.jsx';
import { Spinner } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useUserLocation } from '../context/LocationContext.jsx';
import useForm from '../hooks/useForm.js';
import { authApi } from '../services/endpoints.js';
import { getErrorMessage, fieldErrors } from '../utils/errors.js';
import { INDIAN_STATES } from '../utils/constants.js';
import useFetch from '../hooks/useFetch.js';
import { orderApi } from '../services/endpoints.js';
import { money } from '../utils/format.js';

export default function Account() {
  const { user, setUser, logout, acceptSession } = useAuth();
  const { reset } = useCart();
  const { loc, openSheet } = useUserLocation();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const profile = useForm({
    name: user.name,
    phone: user.phone,
    city: user.city || '',
    state: user.state || '',
    pincode: user.pincode || '',
    nearbyRadiusKm: user.nearbyRadiusKm ?? 20,
    emailDealAlerts: user.emailDealAlerts !== false,
  });
  const pw = useForm({ currentPassword: '', newPassword: '' });
  const impact = useFetch(() => orderApi.impact(), []);

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (profile.values.name.trim().length < 2) errs.name = 'Name is required';
    if (!/^[6-9]\d{9}$/.test(profile.values.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
    if (!/^\d{6}$/.test(profile.values.pincode)) errs.pincode = 'Enter a valid 6-digit PIN code';
    const radius = Number(profile.values.nearbyRadiusKm);
    if (!Number.isInteger(radius) || radius < 1 || radius > 100) errs.nearbyRadiusKm = 'Choose a whole number from 1 to 100 km';
    profile.setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const payload = {
        ...profile.values,
        ...(user.role === 'customer' ? { nearbyRadiusKm: Number(profile.values.nearbyRadiusKm) } : {}),
        ...(user.role === 'customer' ? { emailDealAlerts: profile.values.emailDealAlerts } : {}),
        ...(loc ? { latitude: loc.lat, longitude: loc.lng } : {}),
      };
      const d = await authApi.updateMe(payload);
      setUser(d.user);
      toast.success('Profile updated');
    } catch (err) {
      profile.setErrors(fieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    try {
      const session = await authApi.changePassword(pw.values);
      acceptSession(session);
      pw.setValues({ currentPassword: '', newPassword: '' });
      pw.setErrors({});
      toast.success('Password changed');
    } catch (err) {
      pw.setErrors(fieldErrors(err));
      toast.error(getErrorMessage(err));
    }
  };

  const out = () => { logout(); reset(); navigate('/'); };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <PageHeader title="My account" subtitle={user.email} />
      <section className="card space-y-3 p-4" aria-label="Your SaveNear activity">
        <h2 className="font-bold">Your SaveNear impact</h2>
        {impact.error ? <p className="text-sm text-red-600">{impact.error}</p> : (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-brand-50 p-3"><p className="text-lg font-bold text-brand-700">{impact.data?.impact.completedOrders ?? '—'}</p><p className="text-xs text-gray-600">Orders collected</p></div>
            <div className="rounded-xl bg-brand-50 p-3"><p className="text-lg font-bold text-brand-700">{impact.data?.impact.itemsCollected ?? '—'}</p><p className="text-xs text-gray-600">Items collected</p></div>
            <div className="rounded-xl bg-brand-50 p-3"><p className="text-lg font-bold text-brand-700">{impact.data ? money(impact.data.impact.moneySaved) : '—'}</p><p className="text-xs text-gray-600">Money saved</p></div>
          </div>
        )}
        <p className="text-xs text-gray-500">Based on completed orders and the original prices listed by shops.</p>
        <div className="grid grid-cols-2 gap-2">
          <Link to="/favorites" className="btn-secondary"><FiHeart /> Saved shops</Link>
          <Link to="/notifications" className="btn-secondary"><FiBell /> Deal alerts</Link>
        </div>
      </section>
      <form onSubmit={save} className="card space-y-4 p-4" noValidate>
        <Input label="Full name" error={profile.errors.name} {...profile.bind('name')} />
        <Input label="Mobile number" inputMode="numeric" maxLength={10} error={profile.errors.phone} {...profile.bind('phone')} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="City" error={profile.errors.city} {...profile.bind('city')} />
          <Input label="PIN code" inputMode="numeric" maxLength={6} error={profile.errors.pincode} {...profile.bind('pincode')} />
        </div>
        <Select label="State" error={profile.errors.state} {...profile.bind('state')}>
          <option value="">Select state</option>
          {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <button type="button" onClick={openSheet} className="flex w-full items-center gap-2 rounded-xl bg-gray-50 p-3 text-left text-sm ring-1 ring-gray-100">
          <FiMapPin className="text-brand-600" /> <span className="flex-1">{loc ? `Location: ${loc.label}` : 'Set your location'}</span> <span className="font-semibold text-brand-700">Change</span>
        </button>
        {user.role === 'customer' && (
          <>
            <Input
              label="Nearby product radius (km)"
              type="number"
              inputMode="numeric"
              min="1"
              max="100"
              step="1"
              hint="Nearby lists use this distance. Search by area, city or PIN to browse another place."
              error={profile.errors.nearbyRadiusKm}
              {...profile.bind('nearbyRadiusKm')}
            />
            <label className="flex items-start gap-3 text-sm text-gray-700">
              <input
                type="checkbox"
                className="mt-1 accent-brand-600"
                checked={profile.values.emailDealAlerts}
                onChange={(event) => profile.set('emailDealAlerts', event.target.checked)}
              />
              <span>Email me when a favorite shop lists a new product.</span>
            </label>
          </>
        )}
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Save changes'}</button>
      </form>

      <form onSubmit={changePw} className="card space-y-4 p-4">
        <h2 className="font-bold">Change password</h2>
        <Input label="Current password" type="password" autoComplete="current-password" error={pw.errors.currentPassword} {...pw.bind('currentPassword')} />
        <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" error={pw.errors.newPassword} {...pw.bind('newPassword')} />
        <button className="btn-secondary w-full">Update password</button>
      </form>

      <button className="btn-secondary w-full text-red-600" onClick={out}><FiLogOut /> Log out</button>
    </div>
  );
}
