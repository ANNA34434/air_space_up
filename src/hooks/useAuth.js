import { useState } from "react";
import { useNavigate } from "react-router-dom";

const getInitialUser = () => {
  try {
    const raw = sessionStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const useAuth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const toggleLoginBtn = useNavigate();
  const [user, setUser] = useState(getInitialUser);
  const [infPas, setInfPass] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || "Неверный email или пароль");
        return;
      }

      const loggedUser = data.user || { email: loginEmail, role: data.role };
      sessionStorage.setItem("user", JSON.stringify(loggedUser));
      setUser(loggedUser);
      setIsLogin(true);
      toggleLoginBtn("/");
    } catch (error) {
      setErrorMsg("Ошибка сети при входе");
    }
  };

  const handleRegister = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const nameParts = infPas.trim().split(/\s+/);
    const userData = {
      lastName: nameParts[0] || "",
      firstName: nameParts[1] || "",
      patronymic: nameParts[2] || "",
      email,
      password,
    };

    try {
      const response = await fetch("http://localhost:5000/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      });

      const rawText = await response.text();
      console.log("Статус ответа:", response.status);

      try {
        const data = JSON.parse(rawText);
        console.log("Ответ /api/users:", data);
      } catch {
        console.log("Сервер вернул не JSON:", rawText);
      }
    } catch (error) {
      console.error("Ошибка сети при отправке данных пользователя:", error);
    }
  };

  const LoginBtn = (e) => {
    e.preventDefault();
    toggleLoginBtn("/");
  };

  return {
    user,
    isLogin,
    setIsLogin,
    toggleLoginBtn,
    LoginBtn,
    handleRegister,
    setInfPass,
    setEmail,
    setPassword,
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    errorMsg,
    handleLogin,
  };
};