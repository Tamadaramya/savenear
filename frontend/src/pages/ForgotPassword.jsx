import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Input, Select } from '../components/Form.jsx';
import { Spinner } from '../components/Feedback.jsx';
import useForm from '../hooks/useForm.js';
import { authApi } from '../services/endpoints.js';
import { getErrorMessage, fieldErrors } from '../utils/errors.js';

export default function ForgotPassword() {
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState(searchParams.get('role') === 'shopkeeper' ? 'shopkeeper' : 'customer');
  const { values, errors, setErrors, bind } = useForm({ email: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(values.email)) validationErrors.email = 'Enter a valid email address';
    setErrors(validationErrors);
    setMessage('');
    if (Object.keys(validationErrors).length) return;

    setBusy(true);
    try {
      const result = await authApi.forgotPassword({ ...values, role });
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
      <h1 className="text-xl font-bold">Forgot password?</h1>
      <p className="mt-2 text-sm text-gray-600">Enter your account email and we’ll send a six-digit reset code if an account exists.</p>
      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        <Input label="Email" type="email" autoComplete="email" error={errors.email} {...bind('email')} />
        <Select label="Account type" value={role} onChange={(event) => setRole(event.target.value)}>
          <option value="customer">Customer</option>
          <option value="shopkeeper">Shopkeeper</option>
        </Select>
        {message && <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800" role="status">{message}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Send reset code'}</button>
      </form>
      {message && (
        <p className="mt-4 text-center text-sm text-gray-600">
          Have the code? <Link to={`/reset-password?role=${role}`} className="font-semibold text-brand-700">Enter it to reset your password</Link>
        </p>
      )}
      <p className="mt-5 text-center text-sm text-gray-600"><Link to="/login" className="font-semibold text-brand-700">Back to login</Link></p>
    </div>
  );
}
