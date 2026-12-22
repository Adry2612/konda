"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import {
  AUTH_ACK_STORAGE_KEY,
  AUTH_RETURN_STORAGE_KEY,
  AUTH_TAB_CHANNEL,
  createAuthReturnMessage,
  isAuthAckMessage,
  parseAuthTabMessage,
} from "@/lib/auth/tab-return";

const ACK_TIMEOUT_MS = 400;
const CLOSE_GRACE_MS = 150;

export function AuthReturnClient({ next }: { next: string }) {
  const t = useTranslations("auth");
  const router = useRouter();

  useEffect(() => {
    const message = createAuthReturnMessage(next);
    let finished = false;
    let channel: BroadcastChannel | null = null;
    let ackTimer: number | null = null;

    function navigate() {
      router.replace(message.next);
    }

    function finish(hasAck: boolean) {
      if (finished) {
        return;
      }

      finished = true;

      if (ackTimer) {
        window.clearTimeout(ackTimer);
      }

      if (!hasAck) {
        navigate();
        return;
      }

      window.close();
      window.setTimeout(() => {
        if (!window.closed) {
          navigate();
        }
      }, CLOSE_GRACE_MS);
    }

    function onMessage(event: MessageEvent) {
      if (isAuthAckMessage(event.data) && event.data.id === message.id) {
        finish(true);
      }
    }

    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(AUTH_TAB_CHANNEL);
      channel.addEventListener("message", onMessage);
      channel.postMessage(message);
    }

    let storageListener: ((event: StorageEvent) => void) | null = null;

    try {
      window.localStorage.setItem(
        AUTH_RETURN_STORAGE_KEY,
        JSON.stringify(message),
      );
      storageListener = (event) => {
        if (event.key !== AUTH_ACK_STORAGE_KEY || !event.newValue) {
          return;
        }

        const ack = parseAuthTabMessage(event.newValue);

        if (ack?.type === "auth-ack" && ack.id === message.id) {
          finish(true);
        }
      };
      window.addEventListener("storage", storageListener);
    } catch {
      // Sin localStorage se sigue usando BroadcastChannel o la navegación directa.
    }

    ackTimer = window.setTimeout(() => finish(false), ACK_TIMEOUT_MS);

    return () => {
      if (ackTimer) {
        window.clearTimeout(ackTimer);
      }

      channel?.removeEventListener("message", onMessage);
      channel?.close();

      if (storageListener) {
        window.removeEventListener("storage", storageListener);
      }

      try {
        window.localStorage.removeItem(AUTH_RETURN_STORAGE_KEY);
      } catch {
        // Nada que limpiar.
      }
    };
  }, [next, router]);

  return (
    <p
      className="font-mono text-xs uppercase tracking-[0.18em] text-ink-muted"
      role="status"
    >
      {t("returning")}
    </p>
  );
}
