import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { currentBusiness, setCurrentBusiness, storedBusinessId, subscribeBusiness } from "@/lib/business";
import type { BusinessMembership } from "@/lib/types";

/** Businesses the signed-in participant is registered with, and the selected one. */
interface BusinessValue {
  status: "idle" | "loading" | "ready";
  memberships: BusinessMembership[];
  current: BusinessMembership | null;
  select: (businessId: number) => void;
  reload: () => Promise<BusinessMembership[]>;
}

const BusinessContext = createContext<BusinessValue | null>(null);

export function BusinessProvider({ children }: { children: ReactNode }) {
  const { status: authStatus, user } = useAuth();
  const [memberships, setMemberships] = useState<BusinessMembership[]>([]);
  const [status, setStatus] = useState<BusinessValue["status"]>("idle");
  const [current, setCurrent] = useState<BusinessMembership | null>(() => currentBusiness());

  useEffect(() => subscribeBusiness(setCurrent), []);

  const reload = useCallback(async () => {
    setStatus("loading");
    try {
      const { data } = await api.get<{ data: BusinessMembership[] }>("/me/businesses");
      const list = data.data;
      setMemberships(list);
      const wanted = currentBusiness()?.business.id ?? storedBusinessId();
      setCurrentBusiness(list.find((m) => m.business.id === wanted) ?? (list.length === 1 ? list[0] : null));
      return list;
    } finally {
      setStatus("ready");
    }
  }, []);

  useEffect(() => {
    if (authStatus === "authenticated" && user) void reload().catch(() => undefined);
    if (authStatus === "guest") {
      setMemberships([]);
      setStatus("idle");
    }
  }, [authStatus, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = useCallback(
    (businessId: number) => setCurrentBusiness(memberships.find((m) => m.business.id === businessId) ?? null),
    [memberships],
  );

  const value = useMemo<BusinessValue>(() => ({ status, memberships, current, select, reload }), [status, memberships, current, select, reload]);

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness(): BusinessValue {
  const value = useContext(BusinessContext);
  if (!value) throw new Error("useBusiness must be used inside <BusinessProvider>");
  return value;
}
