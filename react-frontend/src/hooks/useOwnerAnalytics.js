import { useEffect, useState } from "react";
import { api, attrs, entity, message } from "../services/api";
export default function useOwnerAnalytics({ from = "", to = "", plantation = "" } = {}) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ loading: true, data: null, error: "", loadedAt: null });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, data: null, error: "", loadedAt: null });
    api.get("owner-analytics", {
      signal: controller.signal,
      params: {
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Manila",
        ...(from ? { from } : {}), ...(to ? { to } : {}), ...(plantation ? { plantation } : {}),
      },
    }).then(response => {
      if (!controller.signal.aborted) setState({ loading: false, data: attrs(entity(response)), error: "", loadedAt: new Date() });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ loading: false, data: null, error: message(error), loadedAt: null });
    });
    return () => controller.abort();
  }, [from, to, plantation, revision]);
  return { ...state, reload: () => setRevision(value => value + 1) };
}
