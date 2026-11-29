import Image from "next/image";
import { cn } from "@/lib/utils";

export function PracticumMark({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/meeting-point-mark.webp"
      alt=""
      width={192}
      height={192}
      unoptimized
      loading="eager"
      className={cn("h-auto w-9 shrink-0", className)}
    />
  );
}

export function PracticumLogo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <Image
      src={inverse ? "/brand/meeting-point-inverse.webp" : "/brand/meeting-point.webp"}
      alt="PracticumOS"
      width={750}
      height={157}
      unoptimized
      loading="eager"
      className={cn("h-auto w-44 shrink-0 sm:w-48", className)}
    />
  );
}
