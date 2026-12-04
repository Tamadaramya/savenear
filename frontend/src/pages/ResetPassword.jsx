import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Input, Select } from '../components/Form.jsx';
import { Spinner } from '../components/Feedback.jsx';
import useForm from '../hooks/useForm.js';
import { authApi } from '../services/endpoints.js';
import { getErrorMessage, fieldErrors } from '../utils/errors.js';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'shopkeeper' ? 'shopkeeper' : 'customer';
  const { values, errors, setErrors, bind } = useForm({ email: '', otp: '', password: '', confirmPassword: '', role: initialRole });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [complete, setComplete] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(values.email)) validationErrors.email = 'Enter a valid email address';
    if (!/^\d{6}$/.test(values.otp)) validationErrors.otp = 'Enter the six-digit code from your email';
    if (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
      validationErrors.password = 'Use at least 8 characters with a letter and a number';
    }
    if (values.confirmPassword !== values.password) validationErrors.confirmPassword = 'Passwords do not match';
    setErrors(validationErrors);
    setMessage('');
    if (Object.keys(validationErrors).length) return;

    setBusy(true);
    try {
      const result = await authApi.resetPassword({ email: values.email, role: values.role, otp: values.otp, password: values.password });
      setComplete(true);
      setMessage(result.message);
    } catch (error) {
      setErrors(fieldErrors(error));
      setMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-xl font-bold">Set a new password</h1>
      {complete ? (
        <div className="mt-4 space-y-4">
          <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800" role="status">{message}</p>
          <Link to="/login" className="btn-primary w-full">Go to login</Link>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm text-gray-600">Enter the email and six-digit code we sent, then choose a new password.</p>
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            <Input label="Account email" type="email" autoComplete="email" error={errors.email} {...bind('email')} />
            <Select label="Account type" error={errors.role} {...bind('role')}>
              <option value="customer">Customer</option>
              <option value="shopkeeper">Shopkeeper</option>
            </Select>
            <Input label="Six-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} error={errors.otp} {...bind('otp')} />
            <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" error={errors.password} {...bind('password')} />
            <Input label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword} {...bind('confirmPassword')} />
            {message && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{message}</p>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Reset password'}</button>
          </form>
          <p className="mt-5 text-center text-sm text-gray-600"><Link to="/forgot-password" className="font-semibold text-brand-700">Request a new reset code</Link></p>
        </>
      )}
    </div>
  );
}
