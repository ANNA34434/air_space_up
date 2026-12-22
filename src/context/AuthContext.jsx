import { createContext, useState } from "react";

export const AuthContext = createContext();

const getStoredUser = () => {
  try {
    const raw = sessionStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getStoredUser);
  const [isAuth, setIsAuth] = useState(() => Boolean(getStoredUser()));

  const updateUser = (nextUser) => {
    setUser(nextUser);
    setIsAuth(Boolean(nextUser));
    if (nextUser) {
      sessionStorage.setItem("user", JSON.stringify(nextUser));
    } else {
      sessionStorage.removeItem("user");
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser: updateUser, isAuth, setIsAuth }}>
      {children}
    </AuthContext.Provider>
  );
};