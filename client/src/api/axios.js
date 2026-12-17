import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");

    const destination = new URL(config.url, new URL(config.baseURL, window.location.origin));
    if (token && destination.origin === new URL(api.defaults.baseURL, window.location.origin).origin) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

export default api;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = sessionStorage.getItem("token");
    if (
      token &&
      error.response?.status === 401 &&
      error.config?.headers?.Authorization === "Bearer " + token &&
      error.config.url !== "/auth/login"
    ) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      window.dispatchEvent(new Event("devmatch:expired"));
    }
    return Promise.reject(error);
  },
);
