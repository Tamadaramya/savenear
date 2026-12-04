import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Input, Select, TextArea } from '../components/Form.jsx';
import LocationPicker from '../components/LocationPicker.jsx';
import { Spinner } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useForm from '../hooks/useForm.js';
import { getErrorMessage, fieldErrors } from '../utils/errors.js';
import { INDIAN_STATES } from '../utils/constants.js';

const blank = { name: '', shopName: '', shopDescription: '', email: '', phone: '', password: '', confirmPassword: '', address: '', city: '', state: '', pincode: '', latitude: '', longitude: '' };

export default function Register() {
  const { role } = useParams();
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const { values, errors, setErrors, set, setValues, bind } = useForm(blank);
  const isShop = role === 'shopkeeper';

  if (role !== 'customer' && role !== 'shopkeeper') return <Navigate to="/register/customer" replace />;

  const validate = () => {
    const e = {};
    if (values.name.trim().length < 2) e.name = isShop ? 'Owner name is required' : 'Full name is required';
    if (isShop && values.shopName.trim().length < 2) e.shopName = 'Shop name is required';
    if (!/^\S+@\S+\.\S+$/.test(values.email)) e.email = 'Enter a valid email address';
    if (!/^[6-9]\d{9}$/.test(values.phone)) e.phone = 'Enter a valid 10-digit mobile number';
    if (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) e.password = 'Use 8+ characters with a letter and a number';
    if (values.confirmPassword !== values.password) e.confirmPassword = 'Passwords do not match';
    if (isShop && values.address.trim().length < 5) e.address = 'Shop address is required';
    if (!values.city.trim()) e.city = 'City is required';
    if (!values.state) e.state = 'State is required';
    if (!/^\d{6}$/.test(values.pincode)) e.pincode = 'Enter a valid 6-digit PIN code';
    const lat = Number(values.latitude);
    const lng = Number(values.longitude);
    const hasLoc = values.latitude !== '' && values.longitude !== '';
    if ((isShop || hasLoc) && (!hasLoc || Math.abs(lat) > 90 || Math.abs(lng) > 180)) e.location = 'Set a valid location (latitude and longitude)';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error('Please fix the highlighted fields');
    setBusy(true);
    try {
      const user = await register({ ...values, role });
      toast.success('Account created. Welcome to SaveNear!');
      navigate(user.role === 'shopkeeper' ? '/shop/dashboard' : '/', { replace: true });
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

  const fillAddress = (a) =>
    setValues((v) => ({ ...v, city: v.city || a.city || '', state: v.state || a.state || '', pincode: v.pincode || a.pincode || '' }));

  return (
    <>
      <h1 className="text-xl font-bold">Create your account</h1>
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 text-sm font-semibold">
        <Link to="/register/customer" className={`rounded-lg py-2 text-center ${!isShop ? 'bg-white text-brand-700 shadow' : 'text-gray-500'}`}>I want to buy</Link>
        <Link to="/register/shopkeeper" className={`rounded-lg py-2 text-center ${isShop ? 'bg-white text-brand-700 shadow' : 'text-gray-500'}`}>I own a shop</Link>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <Input label={isShop ? 'Owner name' : 'Full name'} required autoComplete="name" error={errors.name} {...bind('name')} />
        {isShop && <Input label="Shop name" required error={errors.shopName} {...bind('shopName')} />}
        {isShop && <TextArea label="About your shop" hint="Optional" maxLength={500} {...bind('shopDescription')} />}
        <Input label="Email address" type="email" required autoComplete="email" error={errors.email} {...bind('email')} />
        <Input label="Mobile number" type="tel" inputMode="numeric" maxLength={10} required autoComplete="tel" error={errors.phone} {...bind('phone')} />
        <Input label="Password" type="password" required autoComplete="new-password" hint="At least 8 characters, with a letter and a number" error={errors.password} {...bind('password')} />
        <Input label="Confirm password" type="password" required autoComplete="new-password" error={errors.confirmPassword} {...bind('confirmPassword')} />
        {isShop && <TextArea label="Shop address" required error={errors.address} {...bind('address')} />}
        <div className="grid grid-cols-2 gap-3">
          <Input label="City" required autoComplete="address-level2" error={errors.city} {...bind('city')} />
          <Input label="PIN code" inputMode="numeric" maxLength={6} required autoComplete="postal-code" error={errors.pincode} {...bind('pincode')} />
        </div>
        <Select label="State" required error={errors.state} {...bind('state')}>
          <option value="">Select state</option>
          {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <LocationPicker
          label={isShop ? 'Shop location' : 'Your location'}
          latitude={values.latitude}
          longitude={values.longitude}
          error={errors.location}
          onChange={({ latitude, longitude }) => { set('latitude', latitude); set('longitude', longitude); }}
          onAddress={fillAddress}
        />
        {!isShop && <p className="-mt-2 text-xs text-gray-500">Optional - you can also allow location access later.</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Create account'}</button>
      </form>
      <p className="mt-5 text-center text-sm text-gray-600">Already registered? <Link to="/login" className="font-semibold text-brand-700">Log in</Link></p>
    </>
  );
}
