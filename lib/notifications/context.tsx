"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type { AppNotification } from "./types";

const STORAGE_KEY = "limenilla:notifications";

const SEED: AppNotification[] = [
  {
    id: "notif-seed-1",
    type: "warning",
    title: "Low Inventory Alert",
    message: "Flour stock is below the minimum threshold (2 kg remaining).",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    href: "/inventory",
  },
  {
    id: "notif-seed-2",
    type: "success",
    title: "Employee Added",
    message: "Nour Ibrahim was successfully added to the team.",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    href: "/employees",
  },
  {
    id: "notif-seed-3",
    type: "error",
    title: "Out of Stock",
    message: "Rose water is completely out of stock. Reorder immediately.",
    read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    href: "/inventory",
  },
  {
    id: "notif-seed-4",
    type: "info",
    title: "Recipe Updated",
    message: '"Kunafa Classic" recipe instructions have been updated.',
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    href: "/recipes",
  },
  {
    id: "notif-seed-5",
    type: "success",
    title: "New Sweet Added",
    message: '"Baklava Royale" has been added to the sweets catalog.',
    read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    href: "/sweets",
  },
];

// ─── Context shape ────────────────────────────────────────────────────────────

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  addNotification: (n: Omit<AppNotification, "id" | "read" | "created_at">) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

// ─── Storage helpers ──────────────────────────────────────────────────────────

function load(): AppNotification[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppNotification[];
  } catch {
    return null;
  }
}

function persist(data: AppNotification[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage unavailable
  }
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = load();
    if (stored !== null) {
      setNotifications(stored);
    } else {
      setNotifications(SEED);
      persist(SEED);
    }
  }, []);

  function update(next: AppNotification[]) {
    setNotifications(next);
    persist(next);
  }

  const addNotification = useCallback(
    (n: Omit<AppNotification, "id" | "read" | "created_at">) => {
      const notification: AppNotification = {
        ...n,
        id: crypto.randomUUID(),
        read: false,
        created_at: new Date().toISOString(),
      };
      setNotifications((prev) => {
        const next = [notification, ...prev];
        persist(next);
        return next;
      });
    },
    []
  );

  const markRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      persist(next);
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      persist(next);
      return next;
    });
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      persist(next);
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    update([]);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        // Suppress hydration: return empty arrays until client-mounted
        notifications: mounted ? notifications : [],
        unreadCount: mounted ? unreadCount : 0,
        addNotification,
        markRead,
        markAllRead,
        removeNotification,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationProvider");
  return ctx;
}

/** Convenience hook — returns `addNotification` directly for use in CRUD handlers. */
export function useNotify() {
  const { addNotification } = useNotifications();
  return addNotification;
}
