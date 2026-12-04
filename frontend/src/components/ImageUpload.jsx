import { useEffect, useRef, useState } from 'react';
import { FiCamera } from 'react-icons/fi';

export default function ImageUpload({ value, onChange, label = 'Photo', onError, round }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(value || '');
  useEffect(() => { setPreview(value || ''); }, [value]);

  const pick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpe?g|png|webp|gif)$/.test(file.type)) return onError?.('Only JPG, PNG, WEBP or GIF images are allowed');
    if (file.size > 5 * 1024 * 1024) return onError?.('Image must be 5 MB or smaller');
    setPreview(URL.createObjectURL(file));
    onChange(file);
    return undefined;
  };

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`relative flex h-44 w-full items-center justify-center overflow-hidden border-2 border-dashed border-gray-300 bg-gray-50 text-gray-500 hover:border-brand-400 ${round ? 'rounded-2xl' : 'rounded-2xl'}`}
      >
        {preview ? (
          <>
            <img src={preview} alt="Preview" className="h-full w-full object-cover" />
            <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white"><FiCamera /> Change</span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-1 text-sm"><FiCamera className="text-2xl" /> Tap to add a photo</span>
        )}
      </button>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  );
}
