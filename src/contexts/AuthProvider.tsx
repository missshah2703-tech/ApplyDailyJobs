import { ReactNode, useEffect, useState } from "react";
import { AuthContext, type AuthContextType, type User } from "./AuthContext";
import { API_BASE_URL } from "@/lib/utils";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("smartjob_user");
    const savedToken = localStorage.getItem("smartjob_token");

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("smartjob_user");
      }
    }

    if (savedToken) {
      setToken(savedToken);
    } else {
      // No token means nothing to validate with the backend.
      setLoading(false);
    }
  }, []);

  const logout = () => {
    setUser(null);
    localStorage.removeItem("smartjob_user");
    setToken(null);
    localStorage.removeItem("smartjob_token");
  };

  const login = (userData: User, newToken?: string) => {
    setUser(userData);
    localStorage.setItem("smartjob_user", JSON.stringify(userData));

    if (newToken) {
      setToken(newToken);
      localStorage.setItem("smartjob_token", newToken);
    }
  };

  const updateUser = (userData: Partial<User> | null) => {
    if (userData === null) {
      logout();
      return;
    }

    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem("smartjob_user", JSON.stringify(updatedUser));
    }
  };

  // On initial load (and whenever a new token is set), validate it
  // against the backend. If the underlying user has been deleted or
  // blocked, this will fail and we immediately log the user out.
  useEffect(() => {
    if (!token) return;

    const validateToken = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/users/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          // Any 401/403 or other failure should clear stale auth state.
          logout();
          return;
        }

        const data = await res.json();
        if (data?.user) {
          const serverUser: User = {
            id: data.user.id,
            email: data.user.email,
            firstName: data.user.first_name || "",
            lastName: data.user.last_name || "",
            googleId: (user as User | null)?.googleId || "",
            role: data.user.role,
          };
          setUser(serverUser);
          localStorage.setItem("smartjob_user", JSON.stringify(serverUser));
        }
      } catch (err) {
        console.error("Failed to validate auth token", err);
        logout();
      } finally {
        setLoading(false);
      }
    };

    validateToken();
  }, [token]);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    token,
    login,
    logout,
    updateUser,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
