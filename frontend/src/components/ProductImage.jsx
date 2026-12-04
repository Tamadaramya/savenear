import { useState } from 'react';
import { CATEGORY_EMOJI } from '../utils/constants.js';

export default function ProductImage({ src, alt, category, className = 'aspect-[4/3]' }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`w-full object-cover ${className}`} />;
  }
  return (
    <div className={`flex w-full items-center justify-center bg-gradient-to-br from-brand-100 to-brand-50 text-5xl ${className}`} role="img" aria-label={alt}>
      {CATEGORY_EMOJI[category] || '🛒'}
    </div>
  );
}
