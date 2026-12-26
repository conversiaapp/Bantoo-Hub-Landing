import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { countdown } from "@/lib/format";
import { notify } from "@/lib/toast";
import { Button, Modal } from "./ui";

/**
 * Global session UI:
 *  - "Sesi hampir berakhir" dialog with a live countdown (idle users only —
 *    active users are refreshed silently by AuthProvider).
 *  - When the session ends while on a protected page, go to /login and keep
 *    the current location in ?redirect= so the user lands back here.
 */
export default function SessionWatcher() {
  const { expiringIn, refresh, logout, status, endReason } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const previous = useRef(status);

  useEffect(() => {
    const was = previous.current;
    previous.current = status;
    if (was === "authenticated" && status === "guest" && endReason) {
      const protectedArea = /^\/(admin|account)/.test(location.pathname);
      if (protectedArea) {
        navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
      }
    }
  }, [status, endReason, location, navigate]);

  return (
    <Modal
      open={expiringIn !== null}
      onClose={() => undefined}
      title="Sesi hampir berakhir"
      width="max-w-sm"
      footer={
        <>
          <Button variant="ghost" onClick={() => void logout()}>
            Keluar
          </Button>
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await refresh();
                notify.success("Sesi diperpanjang.");
              } catch (error) {
                notify.error(error);
              } finally {
                setBusy(false);
              }
            }}
          >
            Tetap masuk
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="rounded-full bg-warn/10 p-3 text-warn">
          <Clock size={28} />
        </div>
        <p className="text-sm text-body">Demi keamanan, sesi Anda akan berakhir otomatis dalam</p>
        <p className="font-mono text-3xl font-bold text-ink">{countdown(expiringIn ?? 0)}</p>
      </div>
    </Modal>
  );
}
