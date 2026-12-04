import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FiLogOut, FiBox, FiClock } from 'react-icons/fi';
import PageHeader from '../../components/PageHeader.jsx';
import ImageUpload from '../../components/ImageUpload.jsx';
import LocationPicker from '../../components/LocationPicker.jsx';
import { Input, Select, TextArea } from '../../components/Form.jsx';
import { Spinner } from '../../components/Feedback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useForm from '../../hooks/useForm.js';
import { shopApi } from '../../services/endpoints.js';
import { getErrorMessage, fieldErrors } from '../../utils/errors.js';
import { INDIAN_STATES } from '../../utils/constants.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const defaultHours = (hours = []) => WEEKDAYS.map((_, day) => (
  hours.find((entry) => entry.day === day) || { day, closed: true, open: '09:00', close: '18:00' }
));

export default function ShopProfile() {
  const { shop, setShop, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [hoursBusy, setHoursBusy] = useState(false);
  const [openingHours, setOpeningHours] = useState(() => defaultHours(shop.openingHours));
  const [hoursConfigured, setHoursConfigured] = useState(Boolean(shop.openingHours?.length));
  const [hoursDirty, setHoursDirty] = useState(false);
  const [lng0, lat0] = shop.location.coordinates;
  const { values, errors, setErrors, set, setValues, bind } = useForm({
    name: shop.name, description: shop.description || '', address: shop.address, city: shop.city, state: shop.state,
    pincode: shop.pincode, phone: shop.phone, latitude: String(lat0), longitude: String(lng0),
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (values.name.trim().length < 2) errs.name = 'Shop name is required';
    if (values.address.trim().length < 5) errs.address = 'Shop address is required';
    if (!values.city.trim()) errs.city = 'City is required';
    if (!values.state) errs.state = 'State is required';
    if (!/^\d{6}$/.test(values.pincode)) errs.pincode = 'Enter a valid 6-digit PIN code';
    if (!/^[6-9]\d{9}$/.test(values.phone)) errs.phone = 'Enter a valid 10-digit contact number';
    const lat = Number(values.latitude);
    const lng = Number(values.longitude);
    if (values.latitude === '' || values.longitude === '' || Math.abs(lat) > 90 || Math.abs(lng) > 180) errs.location = 'Set a valid location';
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error('Please fix the highlighted fields');

    const form = new FormData();
    Object.entries(values).forEach(([k, v]) => form.append(k, String(v).trim()));
    if (image) form.append('image', image);

    setBusy(true);
    try {
      const d = await shopApi.update(shop._id, form);
      setShop(d.shop);
      setImage(null);
      toast.success('Shop profile updated');
    } catch (err) {
      const fe = fieldErrors(err);
      if (fe.latitude || fe.longitude) fe.location = fe.latitude || fe.longitude;
      setErrors(fe);
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const saveHours = async (e) => {
    e.preventDefault();
    setHoursBusy(true);
    try {
      const form = new FormData();
      form.append('openingHours', JSON.stringify(openingHours));
      const d = await shopApi.update(shop._id, form);
      setShop(d.shop);
      setHoursConfigured(true);
      setHoursDirty(false);
      toast.success('Weekly opening hours saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setHoursBusy(false);
    }
  };

  const updateDay = (day, updates) => {
    setHoursDirty(true);
    setOpeningHours((current) => current.map((entry) => (
      entry.day === day ? { ...entry, ...updates } : entry
    )));
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader title="My shop" subtitle="Details customers see" />
      <Link to="/shop/products" className="card flex items-center gap-3 p-4 font-semibold"><FiBox className="text-brand-600" /> View all products listed under your shop <span className="ml-auto text-gray-400">→</span></Link>
      <form onSubmit={submit} className="card space-y-4 p-4" noValidate>
        <ImageUpload label="Shop image" value={shop.image} onChange={setImage} onError={toast.error} />
        <Input label="Shop name" required error={errors.name} {...bind('name')} />
        <TextArea label="About your shop" maxLength={500} error={errors.description} {...bind('description')} />
        <Input label="Contact number" required type="tel" inputMode="numeric" maxLength={10} error={errors.phone} {...bind('phone')} />
        <TextArea label="Shop address" required error={errors.address} {...bind('address')} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="City" required error={errors.city} {...bind('city')} />
          <Input label="PIN code" required inputMode="numeric" maxLength={6} error={errors.pincode} {...bind('pincode')} />
        </div>
        <Select label="State" required error={errors.state} {...bind('state')}>
          <option value="">Select state</option>
          {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <LocationPicker
          label="Shop location"
          latitude={values.latitude}
          longitude={values.longitude}
          error={errors.location}
          onChange={({ latitude, longitude }) => { set('latitude', latitude); set('longitude', longitude); }}
          onAddress={(a) => setValues((v) => ({ ...v, city: a.city || v.city, state: a.state || v.state, pincode: a.pincode || v.pincode }))}
        />
        <p className="text-xs text-gray-500">Changing the location updates all of your listed products.</p>
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Save shop profile'}</button>
      </form>
      <form onSubmit={saveHours} className="card space-y-4 p-4">
        <div>
          <h2 className="flex items-center gap-2 font-bold"><FiClock className="text-brand-600" /> Weekly opening hours</h2>
          <p className="mt-1 text-sm text-gray-500">Enter the hours customers should use when planning pickup. Times are shown in IST.</p>
        </div>
        <div className="divide-y divide-gray-100">
          {openingHours.map((entry) => (
            <div key={entry.day} className="grid gap-2 py-3 sm:grid-cols-[7rem_6rem_1fr_1fr] sm:items-center">
              <span className="text-sm font-medium">{WEEKDAYS[entry.day]}</span>
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input type="checkbox" checked={entry.closed} onChange={(e) => updateDay(entry.day, { closed: e.target.checked })} />
                Closed
              </label>
              <Input label="Opens" type="time" value={entry.open} disabled={entry.closed} onChange={(e) => updateDay(entry.day, { open: e.target.value })} />
              <Input label="Closes" type="time" value={entry.close} disabled={entry.closed} onChange={(e) => updateDay(entry.day, { close: e.target.value })} />
            </div>
          ))}
        </div>
        <button className="btn-primary w-full" disabled={hoursBusy || (!hoursConfigured && !hoursDirty)}>{hoursBusy ? <Spinner /> : 'Save weekly hours'}</button>
      </form>
      <button className="btn-secondary w-full text-red-600" onClick={() => { logout(); navigate('/login'); }}><FiLogOut /> Log out</button>
    </div>
  );
}
