import React, { useState } from 'react';
import { getCardImageSrcSet } from '../../shared/cardImages.js';

export default function CardImage({ src, fallbackSrc, sizes, loading = 'lazy', ...props }) {
  const [failedVariant, setFailedVariant] = useState(null);
  const [failedOriginal, setFailedOriginal] = useState(null);
  const source = (failedOriginal === src ? fallbackSrc : src) || fallbackSrc;
  const srcSet = failedVariant === source ? undefined : getCardImageSrcSet(source, import.meta.env.PROD);

  return (
    <img
      {...props}
      src={source}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      loading={loading}
      decoding="async"
      onError={() => {
        if (srcSet) setFailedVariant(source);
        else if (source === src && fallbackSrc && fallbackSrc !== src) setFailedOriginal(src);
      }}
    />
  );
}
