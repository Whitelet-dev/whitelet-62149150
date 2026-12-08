import { describe, expect, it } from "vitest";

import { MAX_PROFILE_PICTURE_BYTES, newProfilePicturePath, profilePictureError } from "@/lib/profile-pictures";

describe("profile picture uploads", () => {
  it("accepts PNG, JPEG, WebP and GIF images up to 2 MB", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp", "image/gif"]) {
      expect(profilePictureError({ type, size: MAX_PROFILE_PICTURE_BYTES })).toBeNull();
    }
  });

  it("rejects unsupported files, empty images and images over 2 MB", () => {
    expect(profilePictureError({ type: "image/svg+xml", size: 100 })).not.toBeNull();
    expect(profilePictureError({ type: "image/png", size: 0 })).not.toBeNull();
    expect(profilePictureError({ type: "image/png", size: MAX_PROFILE_PICTURE_BYTES + 1 })).not.toBeNull();
  });

  it("stores each upload in the signed-in player's own folder", () => {
    expect(newProfilePicturePath("player-id", "image/png", "image-id")).toBe("player-id/image-id.png");
    expect(newProfilePicturePath("player-id", "image/jpeg", "image-id")).toBe("player-id/image-id.jpg");
  });
});
