import { API_BASE_URL } from "./constants";

export const apiEndPoints = Object.freeze({
  ME: `${API_BASE_URL}/auth/v1/me`,
  GET_USER: `${API_BASE_URL}/auth/user`,
  SESSION_LOGIN: `${API_BASE_URL}/auth/v2/login`,
  SESSION_REFRESH: `${API_BASE_URL}/auth/v2/refresh`,
  SESSION_LOGOUT: `${API_BASE_URL}/auth/v2/logout`,
  REGISTER: `${API_BASE_URL}/auth/v1/register`,
  GET_USER_NOTES: `${API_BASE_URL}/notes/`,
  GET_NOTE: `${API_BASE_URL}/notes/`,
  CREATE_NOTE: `${API_BASE_URL}/notes/`,
  UPDATE_NOTE: `${API_BASE_URL}/notes/`,
  PIN_NOTE: `${API_BASE_URL}/notes/`,
  DELETE_NOTE: `${API_BASE_URL}/notes/`,
  CREATE_TASK: `${API_BASE_URL}/notes/`,
  UPDATE_TASK: `${API_BASE_URL}/notes/`,
});
