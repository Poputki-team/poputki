import { useState } from 'react';
import { initials } from '../lib/format';

type AvatarProps = {
  firstName: string;
  lastName: string;
  src?: string | null;
  size?: number;
  className?: string;
};

function hue(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 360;
  }
  return hash;
}

export function Avatar({ firstName, lastName, src, size = 44, className }: AvatarProps) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const letters = initials(firstName, lastName);
  const color = hue(`${firstName}${lastName}`);
  const style = {
    width: size,
    height: size,
    fontSize: Math.round(size * 0.38),
    background: `linear-gradient(135deg, hsl(${color} 62% 45%), hsl(${(color + 40) % 360} 70% 38%))`,
  };

  if (src && src !== brokenSrc) {
    return (
      <img
        className={`avatar ${className ?? ''}`}
        src={src}
        alt={`${firstName} ${lastName}`}
        width={size}
        height={size}
        loading="lazy"
        onError={() => setBrokenSrc(src)}
      />
    );
  }

  return (
    <span
      className={`avatar avatar-initials ${className ?? ''}`}
      style={style}
      aria-hidden="true"
      title={`${firstName} ${lastName}`}
    >
      {letters}
    </span>
  );
}
