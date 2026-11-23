import { createContext, useContext, useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

const PlantationScope = createContext("");
const recordPath = /^\/(?:records|classifications|observations|activities|harvests|advisor|planting-batches)(?:\/|$)/;
const clean = value => /^\d+$/.test(value || "") ? value : "";

export function PlantationScopeProvider({ accountId, children }) {
  const key = accountId == null ? null : "gourdian.plantation." + accountId;
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const explicit = recordPath.test(location.pathname) && params.has("plantation")
    ? clean(params.get("plantation"))
    : null;
  const [saved, setSaved] = useState(() => {
    try {
      return key ? clean(sessionStorage.getItem(key)) : "";
    } catch {
      return "";
    }
  });

  useEffect(() => {
    if (explicit === null) return;
    setSaved(explicit);
    try {
      if (key) sessionStorage.setItem(key, explicit);
    } catch {
      // The in-memory selection still works.
    }
  }, [explicit, key]);

  return <PlantationScope.Provider value={explicit ?? saved}>{children}</PlantationScope.Provider>;
}

export function usePlantationSearchParams() {
  const [params, setParams] = useSearchParams();
  const saved = useContext(PlantationScope);
  const plantation = params.has("plantation") ? clean(params.get("plantation")) : saved;
  return [params, setParams, plantation];
}
