import { toast } from "react-toastify";

import { apiError } from "./api";

export const notify = {
  success: (message: string) => toast.success(message),
  info: (message: string) => toast.info(message),
  error: (error: unknown, fallback?: string) => toast.error(typeof error === "string" ? error : apiError(error, fallback).message),
};
