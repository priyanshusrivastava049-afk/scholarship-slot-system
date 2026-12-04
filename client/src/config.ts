const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? "http://localhost:5000"
    : "https://scholarship-slot-system-backend.onrender.com");

export default API_URL;