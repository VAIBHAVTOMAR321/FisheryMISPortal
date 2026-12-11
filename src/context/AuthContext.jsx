import React, { createContext, useState, useEffect, useCallback } from 'react';

export const AuthContext = createContext(null);

const REFRESH_TOKEN_API = 'https://mahadevaaya.com/fisheriesmisportal/fisheriesmisportal_backend/api/refresh-token/';
const LOGOUT_API = 'https://mahadevaaya.com/fisheriesmisportal/fisheriesmisportal_backend/api/logout/';
const CSRF_TOKEN = 'Qlov9t6OyUVgmD6P4Wwi23KU9cNegAXi';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    const storedRefreshToken = localStorage.getItem('refreshToken');

    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setToken(storedToken);
      setRefreshToken(storedRefreshToken);
      setIsAuthenticated(true);
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (userData, tokenData, refreshTokenData) => {
    setUser(userData);
    setToken(tokenData);
    setRefreshToken(refreshTokenData);
    setIsAuthenticated(true);

    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', tokenData);
    if (refreshTokenData) {
      localStorage.setItem('refreshToken', refreshTokenData);
    }

    // Persist auth data in cookies as well.
    const cookieBase = 'path=/; SameSite=Lax';
    document.cookie = `token=${encodeURIComponent(tokenData || '')}; ${cookieBase}`;
    if (refreshTokenData) {
      document.cookie = `refreshToken=${encodeURIComponent(refreshTokenData)}; ${cookieBase}`;
    }
    document.cookie = `user=${encodeURIComponent(JSON.stringify(userData || {}))}; ${cookieBase}`;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch(LOGOUT_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': CSRF_TOKEN,
        },
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      setUser(null);
      setToken(null);
      setRefreshToken(null);
      setIsAuthenticated(false);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = 'refreshToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = 'user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    }
  }, []);

  const refreshAccessToken = useCallback(async () => {
    if (!refreshToken) return null;

    try {
      const response = await fetch(REFRESH_TOKEN_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': CSRF_TOKEN,
        },
        body: JSON.stringify({ refresh: refreshToken }),
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        const newAccessToken = data.access || data.token;
        const newRefreshToken = data.refresh || refreshToken;

        if (newAccessToken) {
          setToken(newAccessToken);
          localStorage.setItem('token', newAccessToken);
        }
        if (newRefreshToken) {
          setRefreshToken(newRefreshToken);
          localStorage.setItem('refreshToken', newRefreshToken);
        }
        return newAccessToken;
      } else {
        await logout();
        return null;
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      await logout();
      return null;
    }
  }, [refreshToken, logout]);

  const getAuthHeaders = useCallback(() => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    'X-CSRFToken': CSRF_TOKEN,
  }), [token]);

  const value = {
    user,
    token,
    refreshToken,
    loading,
    isAuthenticated,
    login,
    logout,
    refreshAccessToken,
    getAuthHeaders,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};