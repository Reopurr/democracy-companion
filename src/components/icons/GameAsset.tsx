import { useState, type ReactNode } from 'react';

const missingAssetCache = new Set<string>();

interface GameAssetProps {
  id: string;
  alt?: string;
  className?: string;
  fallbackSvg: ReactNode;
}

export function GameAsset({ id, alt = '', className = '', fallbackSvg }: GameAssetProps) {
  const [failed, setFailed] = useState(() => missingAssetCache.has(id));

  if (failed || !id) {
    return <span className={`inline-flex items-center justify-center ${className}`}>{fallbackSvg}</span>;
  }

  return (
    <img
      src={`${import.meta.env.BASE_URL}assets/items/${id}.webp`}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`object-contain ${className}`}
      onError={() => {
        missingAssetCache.add(id);
        setFailed(true);
      }}
    />
  );
}
