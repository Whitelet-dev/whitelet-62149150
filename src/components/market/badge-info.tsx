import { useState } from "react";

import { BadgeArt } from "@/components/market/badge-art";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Badge } from "@/lib/badges";
import { cn } from "@/lib/utils";

export function BadgeInfo({ badge, className }: { badge: Badge; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className={cn("inline-block size-6 shrink-0 rounded-sm p-0 focus-visible:outline-2 focus-visible:outline-ring", className)}
          aria-label={`${badge.name} badge: ${badge.how_to_get}`}
          onClick={(event) => { event.preventDefault(); setOpen(true); }}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
        >
          <BadgeArt artKey={badge.art_key} name={badge.name} />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" className="w-64" onOpenAutoFocus={(event) => event.preventDefault()} onCloseAutoFocus={(event) => event.preventDefault()} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
        <div className="flex items-center gap-3">
          <span className="size-12 shrink-0"><BadgeArt artKey={badge.art_key} name={badge.name} /></span>
          <div>
            <p className="font-display text-lg">{badge.name}</p>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">{badge.how_to_get}</p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
