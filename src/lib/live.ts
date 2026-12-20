/** Live data: the doctor's queue stream (server-sent events) and the staff day list. */
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import EventSource from "react-native-sse";
import { ApiError, endpoints, type DayView, type QueueEntry } from "./api";

/** Subscribes to a doctor's public queue stream. Calls onUpdate with the queue each time it changes. */
export function useQueueStream(doctorId: string | null | undefined, onUpdate: (q: QueueEntry[]) => void) {
  // The stream only reports "open" once the first update arrives, so it counts as live until it errors.
  const [errored, setErrored] = useState(false);
  const cb = useRef(onUpdate);
  useEffect(() => {
    cb.current = onUpdate;
  });

  useEffect(() => {
    if (!doctorId) return;
    const es = new EventSource<"queue.update">(endpoints.queue(doctorId), { pollingInterval: 5000, timeout: 0 });
    const handle = (ev: { data: string | null }) => {
      setErrored(false);
      if (!ev.data) return;
      try {
        const q = JSON.parse(ev.data) as QueueEntry[];
        if (Array.isArray(q)) cb.current(q);
      } catch {
        /* keep-alive or non-JSON line */
      }
    };
    es.addEventListener("open", () => setErrored(false));
    es.addEventListener("error", () => setErrored(true));
    es.addEventListener("message", handle);
    es.addEventListener("queue.update", handle);
    return () => {
      es.removeAllEventListeners();
      es.close();
    };
  }, [doctorId]);

  return !!doctorId && !errored;
}

/** One doctor's day for the staff screens: refreshes on queue changes, every 30 s, and when the app returns. */
export function useDay(date: string, doctorId?: string, enabled = true) {
  const [data, setData] = useState<DayView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!enabled) return;
    const n = ++seq.current;
    try {
      const d = await endpoints.staff.day(date, doctorId);
      if (n === seq.current) {
        setData(d);
        setError(null);
      }
    } catch (e) {
      if (n === seq.current) setError(e instanceof ApiError ? e.message : "Could not load the list.");
    }
  }, [date, doctorId, enabled]);

  useEffect(() => {
    void Promise.resolve().then(() => {
      setData(null);
      return load();
    });
    const t = setInterval(load, 30_000);
    const sub = AppState.addEventListener("change", (s) => s === "active" && void load());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [load]);

  const live = useQueueStream(data?.doctor.id, () => void load());

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { data, error, live, refreshing, refresh, reload: load };
}
