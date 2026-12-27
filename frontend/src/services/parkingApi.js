import axios from "axios";

const TOKEN_KEY = "wheelslot_token";
const USER_KEY = "wheelslot_user";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/parking-system",
  headers: { "Content-Type": "application/json" },
  timeout: 10000
});

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setStoredSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

api.interceptors.request.use(config => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthAttempt = url.includes("/auth/login") || url.includes("/auth/register");
    if (status === 401 && !isAuthAttempt && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

function messageFrom(error) {
  if (error.response?.data) {
    const data = error.response.data;
    if (typeof data === "string") return data;
    return data.message || data.error || "The request could not be completed.";
  }
  if (error.code === "ECONNABORTED") return "The server took too long to respond.";
  if (!error.response) return "Cannot reach the backend server on port 8080.";
  return error.message || "Something went wrong.";
}

async function call(promise) {
  try {
    return (await promise).data;
  } catch (error) {
    const err = new Error(messageFrom(error));
    err.status = error.response?.status;
    throw err;
  }
}

export const parkingApi = {
  // Auth
  register: payload => call(api.post("/auth/register", payload)),
  login: payload => call(api.post("/auth/login", payload)),
  me: () => call(api.get("/auth/me")),
  changePassword: payload => call(api.post("/auth/change-password", payload)),

  // Admin Users
  getUsers: () => call(api.get("/admin/users")),
  updateUserRole: (id, role) => call(api.patch(`/admin/users/${id}/role`, { role })),
  updateUserStatus: (id, active) => call(api.patch(`/admin/users/${id}/status`, { active })),

  // Facilities
  getParkingLots: () => call(api.get("/parking-lots")),
  getParkingLot: id => call(api.get(`/parking-lots/${id}`)),
  createParkingLot: payload => call(api.post("/parking-lots", payload)),
  updateParkingLot: (id, payload) => call(api.put(`/parking-lots/${id}`, payload)),
  updateParkingLotStatus: (id, active) => call(api.patch(`/parking-lots/${id}/status`, { active })),
  getLotSpaces: id => call(api.get(`/parking-lots/${id}/spaces`)),
  getLotVacancy: id => call(api.get(`/parking-lots/${id}/vacancy`)),
  configureLotParking: (id, payload) => call(api.post(`/parking-lots/${id}/spaces/configure`, payload)),

  // Spaces & Reservations
  getVacancy: () => call(api.get("/parking-spaces/vacancy")),
  getSpaces: () => call(api.get("/parking-spaces")),
  updateSlotReservation: (id, payload) => call(api.patch(`/parking-spaces/${id}/reservation`, payload)),
  configureParking: payload => call(api.post("/parking-spaces/configure", payload)),

  // Vehicles
  getVehicles: () => call(api.get("/vehicles")),
  registerVehicle: payload => call(api.post("/vehicles", payload)),
  deleteVehicle: plate => call(api.delete(`/vehicles/${encodeURIComponent(plate)}`)),

  // Allocation & Sessions (History)
  parkVehicle: payload => call(api.post("/park", payload)),
  unparkVehicle: payload => call(api.post("/unpark", payload)),
  getSessions: () => call(api.get("/sessions"))
};
