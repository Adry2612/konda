export const AUTH_TAB_CHANNEL = "konda-auth";
export const AUTH_RETURN_STORAGE_KEY = "konda-auth-return";
export const AUTH_ACK_STORAGE_KEY = "konda-auth-ack";

export type AuthReturnMessage = {
  type: "auth-return";
  id: string;
  next: string;
};

export type AuthAckMessage = {
  type: "auth-ack";
  id: string;
};

export type AuthTabMessage = AuthReturnMessage | AuthAckMessage;

/** Solo se aceptan rutas internas; cualquier otra cosa vuelve a la biblioteca. */
export function safeAuthNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }

  return value;
}

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createAuthReturnMessage(next: string): AuthReturnMessage {
  return {
    type: "auth-return",
    id: createId(),
    next: safeAuthNextPath(next),
  };
}

export function isAuthReturnMessage(
  value: unknown,
): value is AuthReturnMessage {
  if (!value || typeof value !== "object") {
    return false;
  }

  const message = value as Record<string, unknown>;

  return (
    message.type === "auth-return" &&
    typeof message.id === "string" &&
    typeof message.next === "string"
  );
}

export function isAuthAckMessage(value: unknown): value is AuthAckMessage {
  if (!value || typeof value !== "object") {
    return false;
  }

  const message = value as Record<string, unknown>;

  return message.type === "auth-ack" && typeof message.id === "string";
}

export function parseAuthTabMessage(value: unknown): AuthTabMessage | null {
  if (typeof value === "string") {
    try {
      return parseAuthTabMessage(JSON.parse(value));
    } catch {
      return null;
    }
  }

  if (isAuthReturnMessage(value) || isAuthAckMessage(value)) {
    return value;
  }

  return null;
}
