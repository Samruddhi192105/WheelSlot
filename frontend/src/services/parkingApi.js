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
  async getParkingLots() {
    try { return (await api.get("/parking-lots")).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async getParkingLot(id) {
    try { return (await api.get(`/parking-lots/${id}`)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async createParkingLot(payload) {
    try { return (await api.post("/parking-lots", payload)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async updateParkingLot(id, payload) {
    try { return (await api.put(`/parking-lots/${id}`, payload)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async updateParkingLotStatus(id, active) {
    try { return (await api.patch(`/parking-lots/${id}/status`, { active })).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async getLotSpaces(id) {
    try { return (await api.get(`/parking-lots/${id}/spaces`)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async getLotVacancy(id) {
    try { return (await api.get(`/parking-lots/${id}/vacancy`)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
  async configureLotParking(id, payload) {
    try { return (await api.post(`/parking-lots/${id}/spaces/configure`, payload)).data; }
    catch (error) { throw new Error(messageFrom(error)); }
  },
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