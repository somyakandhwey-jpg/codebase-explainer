import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const userData = await api.get("/me");
      setUser(userData);
    } catch (err) {
      console.error("Failed to fetch user profiles with stored token", err);
      // Clean up invalid session
      localStorage.removeItem("token");
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token, fetchCurrentUser]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await api.postForm("/login", { username: email, password });
      localStorage.setItem("token", data.access_token);
      setToken(data.access_token);
      
      // Fetch user profile immediately
      const userData = await api.get("/me");
      setUser(userData);
      return userData;
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const signup = async (email, password) => {
    setLoading(true);
    try {
      const data = await api.post("/signup", { email, password });
      localStorage.setItem("token", data.access_token);
      setToken(data.access_token);

      // Fetch user profile immediately
      const userData = await api.get("/me");
      setUser(userData);
      return userData;
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    loading,
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
