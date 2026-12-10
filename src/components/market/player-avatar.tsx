import { useQuery } from "@tanstack/react-query";

import { BlookArt } from "@/components/market/blook-art";
import { profilePictureDataQuery } from "@/lib/profile-pictures";
import { cn } from "@/lib/utils";

export function PlayerAvatar({
  imagePath,
  hue,
  feature,
  alt,
  className,
}: {
  imagePath?: string | null | undefined;
  hue: number;
  feature: string;
  alt: string;
  className?: string | undefined;
}) {
  const { data: imageDataUrl } = useQuery({
    ...profilePictureDataQuery(imagePath ?? ""),
    enabled: !!imagePath,
  });

  if (imagePath && imageDataUrl) {
    return <img src={imageDataUrl} alt={alt} className={cn("h-full w-full rounded-[inherit] object-cover", className)} />;
  }
  return <BlookArt hue={hue} feature={feature} {...(className ? { className } : {})} />;
}
