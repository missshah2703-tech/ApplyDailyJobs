import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// API base URL
// In dev it falls back to localhost, in production
// set VITE_API_BASE_URL to your deployed backend URL.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

// Central WhatsApp support chat URL (wa.me link)
// Uses VITE_WHATSAPP_NUMBER from .env, falls back to placeholder.
const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "971XXXXXXXX";
export const WHATSAPP_SUPPORT_URL = `https://wa.me/${WHATSAPP_NUMBER}`;

