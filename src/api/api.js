import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "https://edutech-backend-qmxf.onrender.com/api",
});

// attach token automatically
API.interceptors.request.use((req) => {
  const data = JSON.parse(localStorage.getItem("edulearn_user"));

  if (data?.token) {
    req.headers.Authorization = data.token;
  }

  return req;
});

export default API;