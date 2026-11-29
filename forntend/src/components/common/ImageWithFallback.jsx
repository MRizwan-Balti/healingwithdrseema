import { useState } from 'react';

// Shows the image, or the fallback node if the file is missing, so the layout never breaks.
export default function ImageWithFallback({ src, alt, fallback, ...rest }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return fallback;
  return <img src={src} alt={alt} onError={() => setFailed(true)} loading="lazy" {...rest} />;
}
