import { useEffect, useState } from "react";
import API from "./api";

export function usePlayground() {
  const [enabled, setEnabled] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    API.get("/health", { signal: controller.signal, timeout: 10000 })
      .then(({ data }) => setEnabled(data.playground === true))
      .catch(() => {
        if (!controller.signal.aborted) setEnabled(false);
      });
    return () => controller.abort();
  }, []);
  return enabled;
}
