/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Laravel API, e.g. http://127.0.0.1:8010/api */
  readonly VITE_HUB_API_BASE_URL?: string;
  /** Admin/staff dashboard login (bantoo-hub-frontend), e.g. http://localhost:5181/login */
  readonly VITE_HUB_DASHBOARD_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
