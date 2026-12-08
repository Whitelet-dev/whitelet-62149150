import { Award } from "lucide-react";

import { BADGE_ART } from "@/lib/badge-art";
import { cn } from "@/lib/utils";

export function BadgeArt({ artKey, name, locked = false, className }: { artKey: string; name: string; locked?: boolean; className?: string }) {
  const src = BADGE_ART[artKey];
  if (src) return <img src={src} alt={name} className={cn("h-full w-full object-contain", locked && "opacity-45 grayscale", className)} />;
  return <Award aria-label={name} className={cn("h-full w-full text-logo-grey", locked && "opacity-45", className)} />;
}
