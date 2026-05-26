import client from './client'

// auth
const resolveLogin = (body) => client.post(`/auth/resolve`, body)
const login = (body) => client.post(`/auth/login`, body)

// permissions
const getAllPermissions = (type) => client.get(`/auth/permissions/${type}`)

export default {
    resolveLogin,
    login,
    getAllPermissions
}
