import { useState, useEffect } from 'react'
import axios from 'axios'
import { AuthContext } from './auth-context.js'

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const config = { withCredentials: true }
                let response

                try {
                    response = await axios.get(
                        'http://localhost:3000/api/auth/get-me',
                        config
                    )
                } catch (error) {
                    if (error.response?.status !== 401) throw error

                    await axios.get(
                        'http://localhost:3000/api/auth/refresh-token',
                        config
                    )
                    response = await axios.get(
                        'http://localhost:3000/api/auth/get-me',
                        config
                    )
                }

                setUser(response.data.user)
            } catch (error) {
                if (error.response?.status !== 401) {
                    console.error('Could not restore the signed-in user:', error.message)
                }
                setUser(null)
            } finally {
                setLoading(false)
            }
        }

        checkAuth()
    }, [])

    return (
        <AuthContext.Provider value={{ user, setUser, loading }}>
            {children}
        </AuthContext.Provider>
    )
}