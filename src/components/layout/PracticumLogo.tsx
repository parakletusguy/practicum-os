import Image from "next/image";
import { cn } from "@/lib/utils";

export function PracticumMark({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <Image
      src={inverse ? "/brand/cap-inverse.webp" : "/brand/cap.webp"}
      alt=""
      width={38}
      height={29}
      unoptimized
      loading="eager"
      className={cn("h-auto w-9 shrink-0", className)}
    />
  );
}

export function PracticumLogo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5", inverse ? "text-paper" : "text-navy-900", className)}>
      <PracticumMark inverse={inverse} />
      <span className="text-xl font-extrabold tracking-[-0.05em] sm:text-[1.35rem]">Practicum<span className={inverse ? "text-emerald-300" : "text-brand-700"}>OS</span></span>
    </span>
  );
}
