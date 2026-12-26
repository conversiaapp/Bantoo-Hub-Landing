import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function QrCode({ value, size = 160 }: { value: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: "#0f172a", light: "#ffffff" } })
      .then(setSrc)
      .catch(() => setSrc(null));
  }, [value, size]);
  return src ? <img src={src} alt={`QR ${value}`} width={size} height={size} className="rounded-md" /> : <div className="skeleton" style={{ width: size, height: size }} />;
}
