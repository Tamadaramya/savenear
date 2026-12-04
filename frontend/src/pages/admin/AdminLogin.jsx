import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../../components/Form.jsx';
import { Spinner } from '../../components/Feedback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { adminApi } from '../../services/endpoints.js';
import { getErrorMessage } from '../../utils/errors.js';

export default function AdminLogin() {
  const { acceptSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: '', password: '', otp: '' });
  const [step, setStep] = useState('credentials');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (step === 'credentials') {
      if (!/^\S+@\S+\.\S+$/.test(values.email)) return setError('Enter a valid email address');
      if (!values.password) return setError('Password is required');
      setBusy(true);
      try {
        await adminApi.requestOtp({ email: values.email, password: values.password });
        setStep('otp');
        setValues((current) => ({ ...current, password: '', otp: '' }));
        toast.info('A sign-in code has been sent to your admin email.');
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!/^\d{6}$/.test(values.otp)) return setError('Enter the six-digit code from your email');
    setBusy(true);
    try {
      const session = await adminApi.verifyOtp({ email: values.email, otp: values.otp });
      acceptSession(session);
      toast.success('Admin sign in successful.');
      navigate('/admin/shops', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="text-xl font-bold">Admin sign in</h1>
      <p className="mt-1 text-sm text-gray-600">
        {step === 'credentials' ? 'Use your private admin account.' : `Enter the code sent to ${values.email}.`}
      </p>
      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        <Input
          label="Admin email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={change('email')}
          disabled={step === 'otp'}
        />
        {step === 'credentials' ? (
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={change('password')}
          />
        ) : (
          <Input
            label="Email verification code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={values.otp}
            onChange={change('otp')}
          />
        )}
        {error && <p className="text-sm font-medium text-red-600" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? <Spinner /> : step === 'credentials' ? 'Send sign-in code' : 'Verify and sign in'}
        </button>
      </form>
      {step === 'otp' && (
        <button
          type="button"
          className="mt-3 w-full text-sm font-semibold text-brand-700"
          onClick={() => { setStep('credentials'); setValues((current) => ({ ...current, otp: '' })); setError(''); }}
        >
          Use another email or return to password
        </button>
      )}
      <p className="mt-5 text-center text-sm text-gray-600">
        <Link to="/login" className="font-semibold text-brand-700">Back to customer/shopkeeper login</Link>
      </p>
    </>
  );
}
