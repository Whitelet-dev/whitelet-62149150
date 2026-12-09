import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const PROFILE_PICTURE_BUCKET = "profile-pictures";
export const MAX_PROFILE_PICTURE_BYTES = 2 * 1024 * 1024;
export const PROFILE_PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;

const extensions: Record<(typeof PROFILE_PICTURE_TYPES)[number], string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function profilePictureError(file: { type: string; size: number }) {
  if (!PROFILE_PICTURE_TYPES.includes(file.type as (typeof PROFILE_PICTURE_TYPES)[number])) {
    return "Choose a PNG, JPEG, WebP, or GIF image.";
  }
  if (file.size < 1) return "That image is empty. Choose another one.";
  if (file.size > MAX_PROFILE_PICTURE_BYTES) return "Profile pictures must be 2 MB or smaller.";
  return null;
}

export function profilePictureExtension(type: string) {
  const extension = extensions[type as (typeof PROFILE_PICTURE_TYPES)[number]];
  if (!extension) throw new Error("Unsupported profile picture type.");
  return extension;
}

export function newProfilePicturePath(userId: string, type: string, id: string = crypto.randomUUID()) {
  return `${userId}/${id}.${profilePictureExtension(type)}`;
}

/** Private uploads are readable by signed-in players through a one-hour signed URL. */
export const profilePictureUrlQuery = (path: string) => queryOptions({
  queryKey: ["profile-picture-url", path],
  queryFn: async () => {
    const { data, error } = await supabase.storage.from(PROFILE_PICTURE_BUCKET).createSignedUrl(path, 60 * 60);
    if (error) throw error;
    return data.signedUrl;
  },
  staleTime: 50 * 60_000,
  gcTime: 60 * 60_000,
});
