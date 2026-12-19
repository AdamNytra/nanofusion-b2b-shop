import Illustration from "@/components/Illustration";

// Skutečná fotka, pokud je nahraná; jinak ilustrace.
export default function Pic({ src, kind, alt, className }: { src: string | null | undefined; kind: string; alt: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`object-cover ${className ?? ""}`} />;
  }
  return <Illustration kind={kind} className={className} label={`Ilustrační obrázek: ${alt}`} />;
}
