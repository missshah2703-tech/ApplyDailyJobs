import { createContext, useContext } from "react";

export interface User {
  id?: number;
  email: string;
  firstName: string;
  lastName: string;
  picture?: string;
  googleId: string;
   role?: string;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
  login: (userData: User, token?: string) => void;
  logout: () => void;
  updateUser: (userData: Partial<User> | null) => void;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
