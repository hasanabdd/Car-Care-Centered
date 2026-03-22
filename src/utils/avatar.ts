// src/utils/avatar.ts

const BRAND_COLORS = ['0284c7', '0f172a', '0d9488'];

/**
 * Generates a deterministic integer from a string using a simple hash.
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

/**
 * Generates a deterministic DiceBear URL for a given center name,
 * rotating through the official brand palette.
 */
export function getDiceBearUrl(centerName: string): string {
  const safeName = centerName || 'Auto Center';
  const colorIndex = hashString(safeName) % BRAND_COLORS.length;
  const bgColor = BRAND_COLORS[colorIndex];
  
  // URL encode the name to handle spaces, Arabic characters, etc.
  const encodedName = encodeURIComponent(safeName);

  return `https://ui-avatars.com/api/?name=${encodedName}&background=${bgColor}&color=ffffff&size=400&font-size=0.4&bold=true`;
}
