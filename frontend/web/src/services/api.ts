import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000",

  // Cookies de session Laravel
  withCredentials: true,

  // Envoie automatiquement X-XSRF-TOKEN
  // à partir du cookie XSRF-TOKEN
  withXSRFToken: true,

  // Configuration explicite Laravel
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",

  headers: {
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  const language = localStorage.getItem("collecta-language") === "fr" ? "fr" : "mg";
  config.headers["X-App-Language"] = language;

  return config;
});

export default api;