import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const profilePicturePath = z.string().max(200).regex(
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f-]+\.(?:png|jpg|webp|gif)$/,
  "Choose a valid profile picture.",
);
const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

/** Returns private image data without issuing a bearer signed URL. */
export const getProfilePictureDataUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((path: string) => profilePicturePath.parse(path))
  .handler(async ({ data: path, context }) => {
    const { data: bans, error: banError } = await context.supabase.rpc("my_ban_status");
    if (banError || bans.length > 0) throw new Error("That profile picture isn't available.");
    let allowed = path.startsWith(`${context.userId}/`);

    if (!allowed) {
      const { data: message, error } = await context.supabase
        .from("chat_messages")
        .select("id")
        .eq("avatar_image_path", path)
        .limit(1)
        .maybeSingle();
      if (error) throw new Error("Couldn't verify that profile picture.");
      allowed = !!message;
    }

    if (!allowed) throw new Error("That profile picture isn't available.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: file, error } = await supabaseAdmin.storage.from("profile-pictures").download(path);
    if (error) throw new Error("Couldn't load that profile picture.");
    if (!allowedTypes.has(file.type) || file.size < 1 || file.size > 2 * 1024 * 1024) {
      throw new Error("That profile picture isn't supported.");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return `data:${file.type};base64,${btoa(binary)}`;
  });
