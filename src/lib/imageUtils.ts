/**
 * Client-side image compression & resizing so user-uploaded beer logos/photos
 * stay compact (~15-35 KB) and persist reliably in localStorage & JSON backups.
 */
export function compressImageFileToDataUrl(file: File, maxSize = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Bitte wähle eine gültige Bilddatei (PNG, JPG, WebP oder SVG).'));
      return;
    }

    // Keep tiny SVGs crisp as-is
    if (file.type === 'image/svg+xml' && file.size < 45_000) {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('SVG konnte nicht gelesen werden.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Bilddatei konnte nicht gelesen werden.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Bild konnte nicht verarbeitet werden.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas wird nicht unterstützt.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const webp = canvas.toDataURL('image/webp', 0.82);
          resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.84));
        } catch {
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface BeerLogoPreset {
  id: string;
  label: string;
  dataUrl: string;
}

export const BEER_LOGO_PRESETS: BeerLogoPreset[] = [
  {
    id: 'neipa-haze',
    label: 'Hazy NEIPA',
    dataUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#ea580c"/></linearGradient></defs><rect width="120" height="120" rx="24" fill="#1f1610"/><circle cx="60" cy="60" r="46" fill="url(#g)" opacity="0.92"/><circle cx="44" cy="48" r="14" fill="#fef3c7" opacity="0.45"/><circle cx="72" cy="42" r="10" fill="#fef3c7" opacity="0.35"/><path d="M26 74 Q45 58 60 72 T94 70 L94 94 L26 94 Z" fill="#1f1610" opacity="0.25"/><text x="60" y="72" font-family="system-ui,sans-serif" font-weight="900" font-size="22" fill="#1c1208" text-anchor="middle">NEIPA</text></svg>`
    ),
  },
  {
    id: 'hop-cone',
    label: 'Hopfen Craft',
    dataUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#0f1f17"/><circle cx="60" cy="60" r="46" fill="#166534" opacity="0.4"/><path d="M60 22 C76 32 84 48 80 68 C76 82 68 92 60 98 C52 92 44 82 40 68 C36 48 44 32 60 22Z" fill="#4ade80"/><path d="M60 32 L74 52 L60 66 L46 52 Z" fill="#15803d" opacity="0.55"/><path d="M60 52 L74 72 L60 88 L46 72 Z" fill="#166534" opacity="0.55"/></svg>`
    ),
  },
  {
    id: 'bavaria-lager',
    label: 'Helles / Pils',
    dataUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#17202b"/><circle cx="60" cy="60" r="46" fill="#38bdf8" opacity="0.2"/><path d="M38 36 h44 v50 a14 14 0 0 1 -14 14 h-16 a14 14 0 0 1 -14 -14 z" fill="#facc15"/><path d="M34 38 c0-9 8-14 16-12 c5-8 16-8 20 0 c8-2 16 3 16 12 z" fill="#fffbeb"/><rect x="46" y="48" width="6" height="36" rx="3" fill="#fef08a" opacity="0.6"/></svg>`
    ),
  },
  {
    id: 'wheat-gold',
    label: 'Weißbier',
    dataUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#241b12"/><circle cx="60" cy="60" r="46" fill="#f59e0b" opacity="0.25"/><path d="M44 26 h32 l-6 70 h-20 z" fill="#f59e0b"/><path d="M40 28 c0-8 9-12 20-12 s20 4 20 12 z" fill="#fef3c7"/><circle cx="56" cy="56" r="4" fill="#fef3c7" opacity="0.7"/><circle cx="64" cy="70" r="3" fill="#fef3c7" opacity="0.6"/></svg>`
    ),
  },
  {
    id: 'dark-stout',
    label: 'Stout / Bock',
    dataUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#120d0b"/><circle cx="60" cy="60" r="46" fill="#78350f" opacity="0.45"/><path d="M36 40 h48 v42 a16 16 0 0 1 -16 16 h-16 a16 16 0 0 1 -16 -16 z" fill="#1c110b" stroke="#b45309" stroke-width="3"/><path d="M36 40 h48 v12 h-48 z" fill="#e7d3b7"/><text x="60" y="78" font-family="system-ui,sans-serif" font-weight="800" font-size="14" fill="#f59e0b" text-anchor="middle">DARK</text></svg>`
    ),
  },
  {
    id: 'belgian-crown',
    label: 'Belgisch / Spezial',
    dataUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#231424"/><circle cx="60" cy="60" r="46" fill="#c084fc" opacity="0.2"/><path d="M32 76 L40 42 L60 58 L80 42 L88 76 Z" fill="#fbbf24"/><rect x="32" y="78" width="56" height="10" rx="4" fill="#d97706"/></svg>`
    ),
  },
  {
    id: 'smoothie-sour',
    label: 'Smoothie Sour',
    dataUrl: svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f43f5e"/><stop offset="55%" stop-color="#ec4899"/><stop offset="100%" stop-color="#fbbf24"/></linearGradient></defs><rect width="120" height="120" rx="24" fill="#1f0f1a"/><circle cx="60" cy="60" r="46" fill="url(#sg)" opacity="0.95"/><circle cx="42" cy="44" r="13" fill="#fde047" opacity="0.5"/><circle cx="76" cy="48" r="11" fill="#fbcfe8" opacity="0.45"/><path d="M24 72 Q44 58 60 72 T96 70 L96 98 L24 98 Z" fill="#1f0f1a" opacity="0.25"/><text x="60" y="72" font-family="system-ui,sans-serif" font-weight="900" font-size="19" fill="#ffffff" text-anchor="middle">SOUR</text></svg>`
    ),
  },
];
