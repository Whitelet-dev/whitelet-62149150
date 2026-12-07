import { describe, expect, it } from "vitest";
import { canSendChat, chatMessageError } from "@/lib/chat";

describe("chat sending", () => {
  it("allows players to post a message with emoji", () => {
    expect(canSendChat(false, "Hello everyone! 😀 🐱 🎉")).toBe(true);
  });
  it("does not allow muted players to send messages", () => {
    expect(canSendChat(true, "Hello everyone!")).toBe(false);
  });
  it("rejects empty and whitespace-only messages", () => {
    expect(chatMessageError("")).not.toBeNull();
    expect(chatMessageError(" \n\t ")).not.toBeNull();
  });
  it("accepts 1,000 Unicode characters, not 1,001", () => {
    expect(chatMessageError("😀".repeat(1000))).toBeNull();
    expect(chatMessageError("😀".repeat(1001))).not.toBeNull();
  });
});