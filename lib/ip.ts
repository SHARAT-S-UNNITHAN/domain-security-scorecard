export function isPublicIp(address: string): boolean {
  const value = address.trim().toLowerCase();
  if (!value) return false;

  if (value.includes(":")) {
    if (value === "::1" || value === "::") return false;
    if (value.startsWith("fe80") || value.startsWith("fc") || value.startsWith("fd")) {
      return false;
    }
    if (value.startsWith("ff")) return false;
    if (value.startsWith("::ffff:")) {
      return isPublicIp(value.slice(7));
    }
    return true;
  }

  const parts = value.split(".");
  if (parts.length !== 4) return false;
  const octets = parts.map(Number);
  if (octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }

  const [a, b] = octets as [number, number, number, number];
  if (a === 0 || a === 10 || a === 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a >= 224) return false;

  return true;
}
