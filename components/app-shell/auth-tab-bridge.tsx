"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  AUTH_ACK_STORAGE_KEY,
  AUTH_RETURN_STORAGE_KEY,
  AUTH_TAB_CHANNEL,
  parseAuthTabMessage,
  type AuthReturnMessage,
} from "@/lib/auth/tab-return";

/**
 * Escucha en cualquier pestaña de Konda el aviso de que otra pestaña acaba de
 * completar el acceso. La pestaña existente toma el foco, navega al destino y
 * confirma el acuse para que la pestaña nueva pueda intentar cerrarse.
 */
export function AuthTabBridge() {
  const pathname = usePathname();
  const router = useRouter();
  const handled = useRef(new Set<string>());

  useEffect(() => {
    if (pathname === "/auth/return") {
      return;
    }

    function handle(message: AuthReturnMessage, acknowledge: () => void) {
      if (handled.current.has(message.id)) {
        return;
      }

      handled.current.add(message.id);
      acknowledge();
      window.focus();
      router.replace(message.next);
    }

    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(AUTH_TAB_CHANNEL)
        : null;

    function onMessage(event: MessageEvent) {
      const message = parseAuthTabMessage(event.data);

      if (message?.type !== "auth-return") {
        return;
      }

      handle(message, () => {
        channel?.postMessage({ type: "auth-ack", id: message.id });
      });
    }

    channel?.addEventListener("message", onMessage);

    function onStorage(event: StorageEvent) {
      if (event.key !== AUTH_RETURN_STORAGE_KEY || !event.newValue) {
        return;
      }

      const message = parseAuthTabMessage(event.newValue);

      if (message?.type !== "auth-return") {
        return;
      }

      handle(message, () => {
        try {
          window.localStorage.setItem(
            AUTH_ACK_STORAGE_KEY,
            JSON.stringify({ type: "auth-ack", id: message.id }),
          );
        } catch {
          // Sin localStorage, BroadcastChannel sigue siendo el camino principal.
        }
      });
    }

    window.addEventListener("storage", onStorage);

    return () => {
      channel?.removeEventListener("message", onMessage);
      channel?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, [pathname, router]);

  return null;
}
