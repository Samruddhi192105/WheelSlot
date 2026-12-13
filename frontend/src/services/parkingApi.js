import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/parking-system",
  headers: { "Content-Type": "application/json" },
  timeout: 10000
});

function messageFrom(error) {
  if (error.response?.data) {
    const data = error.response.data;
    if (typeof data === "string") return data;
    return data.message || data.error || "The request could not be completed.";
  }
  if (error.code === "ECONNABORTED") return "The server took too long to respond.";
  if (!error.response) return "Cannot connect to the backend. Check that Spring Boot is running on port 8080.";
  return error.message || "Something went wrong.";
}

export const parkingApi = {
  async getVacancy() {
    try { return (await api.get("/parking-spaces/vacancy")).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async getSpaces() {
    try { return (await api.get("/parking-spaces")).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async getVehicles() {
    try { return (await api.get("/vehicles")).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async parkVehicle(payload) {
    try { return (await api.post("/park", payload)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async unparkVehicle(payload) {
    try { return (await api.post("/unpark", payload)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async configureParking(payload) {
    try { return (await api.post("/parking-spaces/configure", payload)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  }
};