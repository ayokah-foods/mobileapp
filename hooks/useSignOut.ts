"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { logout } from "@/services/auth";
import { clearAuthSession } from "@/services/authSession";
import { serviceChatEnabled } from "@/services/serviceChat";
import {
  PUSH_TOKEN_KEY,
  resumeChatAccountBindings,
  suspendChatAccountBindings,
  withChatDeviceLock,
} from "@/services/serviceChatNotifications";

export function useSignOut() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    suspendChatAccountBindings();
    let serverLogoutFailed = false;
    let deviceClearFailed = false;
    try {
      await withChatDeviceLock(async ({ unbindAccount }) => {
        const token = window.localStorage.getItem(PUSH_TOKEN_KEY);
        if (token) await unbindAccount(token);
        try {
          await logout();
        } catch (error) {
          if (serviceChatEnabled) throw error;
          serverLogoutFailed = true;
          console.error(
            "Could not clear the server authentication cookies.",
            error,
          );
        }
        try {
          await clearAuthSession();
        } catch (error) {
          console.error("Could not clear the session from this device.", error);
          deviceClearFailed = true;
        }
      });
    } catch (error) {
      resumeChatAccountBindings();
      console.error("Could not complete sign-out.", error);
      toast.error(
        "Could not complete sign-out. Check your connection and try again.",
      );
      setSigningOut(false);
      return;
    }
    if (deviceClearFailed) {
      toast.error("Could not fully clear sign-in data from this device.");
    } else if (serverLogoutFailed) {
      toast.error(
        "Signed out on this device, but the server could not confirm logout.",
      );
    } else {
      toast.success("You’re signed out.");
    }
    router.replace("/login");
  };

  return { signOut, signingOut };
}
