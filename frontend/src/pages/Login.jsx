import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { Input } from '../components/Form.jsx';
import { Spinner } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useForm from '../hooks/useForm.js';
import { getErrorMessage, fieldErrors } from '../utils/errors.js';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState('customer');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const { values, errors, setErrors, bind } = useForm({ email: '', password: '' });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(values.email)) errs.email = 'Enter a valid email address';
    if (!values.password) errs.password = 'Password is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const user = await login({ ...values, role });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      const from = location.state?.from?.pathname;
      navigate(user.role === 'shopkeeper' ? '/shop/dashboard' : from || '/', { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="text-xl font-bold">Log in</h1>
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 text-sm font-semibold" role="tablist">
        {[['customer', 'Customer'], ['shopkeeper', 'Shopkeeper']].map(([r, label]) => (
          <button key={r} type="button" role="tab" aria-selected={role === r} onClick={() => setRole(r)} className={`rounded-lg py-2 ${role === r ? 'bg-white text-brand-700 shadow' : 'text-gray-500'}`}>{label}</button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <Input label="Email" type="email" autoComplete="email" error={errors.email} {...bind('email')} />
        <div className="relative">
          <Input label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" error={errors.password} {...bind('password')} />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-[38px] text-gray-500" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <FiEyeOff /> : <FiEye />}
          </button>
        </div>
        <div className="-mt-2 text-right">
          <Link to={`/forgot-password?role=${role}`} className="text-sm font-semibold text-brand-700">Forgot password?</Link>
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Log in'}</button>
      </form>
      <p className="mt-5 text-center text-sm text-gray-600">
        New to SaveNear? <Link to={`/register/${role}`} className="font-semibold text-brand-700">Create a {role} account</Link>
      </p>
      <p className="mt-3 text-center text-xs text-gray-500">
        SaveNear staff? <Link to="/admin/login" className="font-semibold text-brand-700">Admin sign in</Link>
      </p>
    </>
  );
}
