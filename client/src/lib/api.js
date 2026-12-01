import { httpApi } from './http.js'
import { mockApi } from './mock.js'

export const isMock = import.meta.env.VITE_USE_MOCK === 'true'
export const api = isMock ? mockApi : httpApi
