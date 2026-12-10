import axios from 'axios'

const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api' })

// The production frontend and Django API are separate Vercel projects. If the
// API base URL was omitted, `/api` points back to the static frontend and Vercel
// responds with the SPA HTML. Turn that confusing failure into a useful error.
api.interceptors.response.use(
  response => response,
  error => {
    const contentType = error.response?.headers?.['content-type'] || ''
    if (contentType.includes('text/html')) {
      error.message = 'The API URL is not configured. Set VITE_API_BASE_URL to the Django API URL ending in /api, then redeploy the frontend.'
    }
    return Promise.reject(error)
  }
)

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('access')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  r => r,
  async err => {
    const orig = err.config
    if (err.response?.status === 401 && !orig._retry) {
      orig._retry = true
      const refresh = localStorage.getItem('refresh')
      if (refresh) {
        try {
          const { data } = await api.post('/auth/token/refresh/', { refresh })
          localStorage.setItem('access', data.access)
          orig.headers.Authorization = `Bearer ${data.access}`
          return api(orig)
        } catch {
          localStorage.clear()
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(err)
  }
)

export default api
