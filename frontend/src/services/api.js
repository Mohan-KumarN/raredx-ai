import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log("API Error:", error.response?.status, error.config?.url);
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
};

export const nlpAPI = {
  extractFromText: (text) => api.post("/nlp/extract", { clinical_text: text }),
  extractFromForm: (data) => api.post("/nlp/extract-from-form", data),
  searchHPO: (symptom) => api.get(`/nlp/hpo/search/${symptom}`),
};

export const agentsAPI = {
  analyze: (features, caseId) => api.post("/agents/analyze", {
    patient_features: features, case_id: caseId,
  }),
  status: () => api.get("/agents/status"),
};

export const healthAPI = {
  check: () => api.get("/health"),
};

export default api;
