"use client";
import { useState } from "react";

// Hlavní fotka produktu s náhledy dalších fotek (products.gallery)
export default function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  return (
    <div className="w-full flex flex-col gap-3 lg:absolute lg:inset-6 lg:w-[calc(100%-3rem)] lg:h-[calc(100%-3rem)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={images[i]} alt={alt} className="w-full aspect-[4/3] object-contain lg:aspect-auto lg:flex-1 lg:min-h-0" />
      <div className="flex gap-2 justify-center flex-wrap">
        {images.map((src, n) => (
          <button key={src} type="button" onClick={() => setI(n)} aria-label={`Fotka ${n + 1} z ${images.length}`} aria-pressed={n === i}
            className={`w-16 h-16 rounded-xl border-2 bg-white p-1 ${n === i ? "border-orange" : "border-[#ECEAE5] hover:border-ink"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="w-full h-full object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}
