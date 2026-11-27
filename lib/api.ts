import axios from "axios";

const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://appi.ayokah.co.uk/v2";

export const apiClient = axios.create({
  baseURL: RAW_API_URL.replace(/\/+$/, ""),
  timeout: 15000,
  headers: {
    Accept: "*/*",
  },
});
