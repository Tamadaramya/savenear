import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader.jsx';
import ImageUpload from '../../components/ImageUpload.jsx';
import { Input, Select, TextArea } from '../../components/Form.jsx';
import { ErrorState, FullPageSpinner, Spinner } from '../../components/Feedback.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useForm from '../../hooks/useForm.js';
import { productApi } from '../../services/endpoints.js';
import { getErrorMessage, fieldErrors } from '../../utils/errors.js';
import { CATEGORIES } from '../../utils/constants.js';
import { discountPct, todayInput, toInputDate } from '../../utils/format.js';

const blank = { name: '', description: '', category: '', brand: '', originalPrice: '', discountedPrice: '', quantity: '', expiryDate: '', manufacturingDate: '' };

export default function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { values, errors, setErrors, setValues, bind } = useForm(blank);
  const [image, setImage] = useState(null);
  const [existingImage, setExistingImage] = useState('');
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    productApi.get(id)
      .then(({ product: p }) => {
        setValues({
          name: p.name, description: p.description || '', category: p.category, brand: p.brand || '',
          originalPrice: String(p.originalPrice), discountedPrice: String(p.discountedPrice), quantity: String(p.quantity),
          expiryDate: toInputDate(p.expiryDate), manufacturingDate: toInputDate(p.manufacturingDate),
        });
        setExistingImage(p.image);
      })
      .catch((e) => setLoadError(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [id, editing, setValues]);

  const orig = Number(values.originalPrice);
  const disc = Number(values.discountedPrice);
  const pct = discountPct(orig, disc);

  const validate = () => {
    const e = {};
    if (values.name.trim().length < 2) e.name = 'Product name is required';
    if (!values.category) e.category = 'Choose a category';
    if (!(orig > 0)) e.originalPrice = 'Enter a price greater than zero';
    if (!(disc > 0)) e.discountedPrice = 'Enter a price greater than zero';
    else if (orig > 0 && disc >= orig) e.discountedPrice = 'Discounted price must be less than original price';
    const qty = Number(values.quantity);
    if (!Number.isInteger(qty) || qty < (editing ? 0 : 1)) e.quantity = editing ? 'Quantity must be 0 or more' : 'Quantity must be at least 1';
    if (!values.expiryDate) e.expiryDate = 'Expiry date is required';
    else if (!editing && values.expiryDate < todayInput()) e.expiryDate = 'Expired products cannot be listed as offers';
    if (values.manufacturingDate && values.expiryDate && values.manufacturingDate > values.expiryDate) e.manufacturingDate = 'Must be before the expiry date';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error('Please fix the highlighted fields');

    const form = new FormData();
    Object.entries(values).forEach(([k, v]) => { if (v !== '' || editing) form.append(k, v.toString().trim()); });
    if (image) form.append('image', image);

    setBusy(true);
    try {
      if (editing) await productApi.update(id, form);
      else await productApi.create(form);
      toast.success(editing ? 'Product updated' : 'Product listed');
      navigate('/shop/products');
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  if (loading) return <FullPageSpinner />;
  if (loadError) return <><PageHeader title="Edit product" back="/shop/products" /><ErrorState message={loadError} /></>;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={editing ? 'Edit product' : 'Add product'} back="/shop/products" />
      <form onSubmit={submit} className="card space-y-4 p-4" noValidate>
        <ImageUpload label="Product image" value={existingImage} onChange={setImage} onError={toast.error} />
        <Input label="Product name" required error={errors.name} {...bind('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Category" required error={errors.category} {...bind('category')}>
            <option value="">Select category</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
          <Input label="Brand" hint="Optional" error={errors.brand} {...bind('brand')} />
        </div>
        <TextArea label="Description" maxLength={1000} error={errors.description} {...bind('description')} />

        <div className="grid grid-cols-2 gap-4">
          <Input label="Original price (Rs)" required type="number" inputMode="decimal" min="0" step="0.01" error={errors.originalPrice} {...bind('originalPrice')} />
          <Input label="Selling price (Rs)" required type="number" inputMode="decimal" min="0" step="0.01" error={errors.discountedPrice} {...bind('discountedPrice')} />
        </div>
        <div className={`rounded-xl p-3 text-center text-sm font-semibold ${pct > 0 ? 'bg-brand-50 text-brand-800' : 'bg-gray-50 text-gray-500'}`}>
          {pct > 0 ? `Customers see ${pct}% OFF` : 'Discount percentage is calculated automatically'}
        </div>

        <Input label="Available quantity" required type="number" inputMode="numeric" min={editing ? 0 : 1} step="1" error={errors.quantity} {...bind('quantity')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Expiry date" required type="date" min={editing ? undefined : todayInput()} error={errors.expiryDate} {...bind('expiryDate')} />
          <Input label="Manufacturing date" type="date" max={todayInput()} hint="Optional" error={errors.manufacturingDate} {...bind('manufacturingDate')} />
        </div>
        <p className="text-xs text-gray-500">The product is listed at your registered shop location. Update it from the My shop tab.</p>
        <div className="flex gap-3">
          <button type="button" className="btn-secondary flex-1" onClick={() => navigate('/shop/products')}>Cancel</button>
          <button className="btn-primary flex-1" disabled={busy}>{busy ? <Spinner /> : editing ? 'Save changes' : 'List product'}</button>
        </div>
      </form>
    </div>
  );
}
