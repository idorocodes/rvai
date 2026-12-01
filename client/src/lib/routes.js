// Every server route the frontend calls. See API.md for request and response shapes.
export const ROUTES = {
  health: '/api/health',
  prompts: '/api/prompts',
  speakers: '/api/speakers',
  me: '/api/me',
  myClip: (id) => `/api/me/clips/${encodeURIComponent(id)}`,
  clips: '/api/clips',
  check: '/api/check',
  adminLogin: '/api/admin/login',
  adminStats: '/api/admin/stats',
  adminClips: '/api/admin/clips',
  adminClip: (id) => `/api/admin/clips/${encodeURIComponent(id)}`,
  adminClipAudio: (id) => `/api/admin/clips/${encodeURIComponent(id)}/audio`,
  adminAiClips: '/api/admin/clips/ai',
  adminExport: '/api/admin/export.csv',
}
