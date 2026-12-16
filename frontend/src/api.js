
import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach login token to requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Authentication
export const registerUser = async (userData) => {
  const response = await API.post("/auth/register", userData);
  return response.data;
};

export const loginUser = async (loginData) => {
  const response = await API.post("/auth/login", loginData);

  localStorage.setItem(
    "access_token",
    response.data.access_token
  );

  localStorage.setItem(
    "current_user",
    JSON.stringify(response.data.user)
  );

  return response.data;
};

export const logoutUser = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("current_user");
};

export const getMyProfile = async () => {
  const response = await API.get("/auth/me");
  return response.data;
};

// Categories
export const getCategories = async () => {
  const response = await API.get("/suggestions/categories");
  return response.data;
};

// Suggestions
export const createSuggestion = async (suggestionData) => {
  const response = await API.post("/suggestions/", suggestionData);
  return response.data;
};

export const getSuggestions = async () => {
  const response = await API.get("/suggestions/");
  return response.data;
};

export const getMySuggestions = async () => {
  const response = await API.get("/suggestions/my");
  return response.data;
};

// Voting
export const voteSuggestion = async (suggestionId) => {
  const response = await API.post(
    `/suggestions/${suggestionId}/vote`
  );
  return response.data;
};

export const getAdminDashboard = async () => {
  const response = await API.get("/admin/dashboard");
  return response.data;
};

export const getAdminSuggestions = async () => {
  const response = await API.get("/admin/suggestions");
  return response.data;
};

export const updateSuggestionStatus = async (suggestionId, status) => {
  const response = await API.put(
    `/admin/suggestions/${suggestionId}/status`,
    { status }
  );
  return response.data;
};

export default API;
