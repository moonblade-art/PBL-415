// src/hooks/useDeviceStatus.ts
// Hook React untuk membaca status online/offline semua perangkat
// dari tabel `devices` via Supabase Realtime + interval lokal.
//
// Cara kerja:
//  1. Fetch awal data devices dari Supabase
//  2. Subscribe Realtime: setiap UPDATE pada tabel devices → update state
//  3. Interval 5 detik: recalculate isOnline tanpa fetch ulang ke server
//     (perlu ini karena "30 detik berlalu" berubah seiring waktu meski
//      last_seen_at di DB tidak berubah)

import { useEffect, useState, useRef } from "react";
import { supabase } from "../supabaseClient";

// ── Konfigurasi ──────────────────────────────────────────────────────────────
// Device dianggap OFFLINE jika last_seen_at sudah lebih dari nilai ini.
// Harus lebih besar dari HEARTBEAT_INTERVAL di Arduino (10 detik).
const OFFLINE_THRESHOLD_MS = 30_000; // 30 detik

// Recalculate status setiap N milidetik (tanpa fetch ke server)
const RECALC_INTERVAL_MS = 5_000; // 5 detik

// ── Types ────────────────────────────────────────────────────────────────────
export type DeviceStatus = {
  device_id: string;
  label: string | null;
  last_seen_at: string | null;
  isOnline: boolean;
  /** Berapa detik sejak heartbeat terakhir. null jika belum pernah. */
  secondsAgo: number | null;
};

type RawDevice = {
  device_id: string;
  label: string | null;
  last_seen_at: string | null;
};

// ── Helper ───────────────────────────────────────────────────────────────────
function calcStatus(last_seen_at: string | null): Pick<DeviceStatus, "isOnline" | "secondsAgo"> {
  if (!last_seen_at) return { isOnline: false, secondsAgo: null };
  const diffMs = Date.now() - new Date(last_seen_at).getTime();
  return {
    isOnline: diffMs < OFFLINE_THRESHOLD_MS,
    secondsAgo: Math.floor(diffMs / 1000),
  };
}

// ── Hook ─────────────────────────────────────────────────────────────────────
export function useDeviceStatus(): DeviceStatus[] {
  const [devices, setDevices] = useState<DeviceStatus[]>([]);

  // Simpan data mentah di ref agar interval bisa recalculate tanpa re-fetch
  const rawRef = useRef<RawDevice[]>([]);

  const recalculate = () => {
    setDevices(
      rawRef.current.map((d) => ({
        ...d,
        ...calcStatus(d.last_seen_at),
      }))
    );
  };

  useEffect(() => {
    // ── 1. Fetch awal ──────────────────────────────────────────────────────
    const fetchDevices = async () => {
      const { data, error } = await supabase
        .from("devices")
        .select("device_id, label, last_seen_at")
        .order("device_id");

      if (error) {
        console.error("[useDeviceStatus] fetch error:", error);
        return;
      }

      rawRef.current = data ?? [];
      recalculate();
    };

    fetchDevices();

    // ── 2. Realtime subscription ───────────────────────────────────────────
    // Setiap kali ESP32 mengirim heartbeat → Edge Function → UPDATE devices
    // → Supabase Realtime → hook ini menerima event → update state langsung
    const channel = supabase
      .channel("device-heartbeat-status")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "devices" },
        (payload) => {
          const updated = payload.new as RawDevice;
          rawRef.current = rawRef.current.map((d) =>
            d.device_id === updated.device_id
              ? { ...d, last_seen_at: updated.last_seen_at }
              : d
          );
          recalculate();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "devices" },
        (payload) => {
          // Device baru terdaftar
          rawRef.current = [...rawRef.current, payload.new as RawDevice];
          recalculate();
        }
      )
      .subscribe();

    // ── 3. Interval lokal: recalculate setiap 5 detik ─────────────────────
    // Tanpa ini, status tidak akan berubah ke OFFLINE karena tidak ada event
    // DB yang ter-trigger — device hanya berhenti mengirim, DB tidak berubah.
    const timer = setInterval(recalculate, RECALC_INTERVAL_MS);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
    };
  }, []);

  return devices;
}