import axios from 'axios';

// In production the frontend and /api both live on the same Azure Static
// Web App, so a relative base URL works both locally (via `swa start` / vite
// proxy) and once deployed.
const client = axios.create({ baseURL: '/api' });

export const getHealth = () => client.get('/health').then((r) => r.data);

export const getLeagues = () => client.get('/leagues').then((r) => r.data);

export const getLeagueSettings = (leagueKey) =>
  client.get(`/leagues/${encodeURIComponent(leagueKey)}/settings`).then((r) => r.data);

export const getDraftResults = (leagueKey) =>
  client.get(`/leagues/${encodeURIComponent(leagueKey)}/draft-results`).then((r) => r.data);

export const getPlayers = (params = {}) => client.get('/players', { params }).then((r) => r.data);

export const getRankings = (params = {}) => client.get('/rankings', { params }).then((r) => r.data);

export const postRecommendations = (body) => client.post('/recommendations', body).then((r) => r.data);

export const createMockDraft = (state) => client.post('/mockdrafts', state).then((r) => r.data);
export const getMockDraft = (id) => client.get(`/mockdrafts/${id}`).then((r) => r.data);
export const saveMockDraft = (id, state) => client.put(`/mockdrafts/${id}`, state).then((r) => r.data);
export const deleteMockDraft = (id) => client.delete(`/mockdrafts/${id}`);

export default client;
