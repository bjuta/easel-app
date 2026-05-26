import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

export function SafeMediaPreview({ src, alt, className }: { src?: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className={`bg-soft-grey/40 flex items-center justify-center ${className || ''}`}><ImageIcon className="w-6 h-6 text-metadata-grey" /><span className='sr-only'>{alt}</span></div>;
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
}
