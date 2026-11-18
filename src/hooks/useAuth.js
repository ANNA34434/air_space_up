import { useState } from "react";
import { useNavigate } from "react-router-dom";

export const useAuth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const toggleLoginBtn = useNavigate();
  const [infPas, setInfPass] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleRegister = () => {
    const nameParts = infPas.split(" ");
    const userData = {
      lastName: nameParts[0] || "",
      firstName: nameParts[1] || "",
      patronymic: nameParts[2] || "",
      email: email,
      password: password,
    };
    console.log(userData);
  };

  const LoginBtn = (e) => {
    e.preventDefault();
    toggleLoginBtn("/");
  };

  return {
    isLogin,
    setIsLogin,
    toggleLoginBtn,
    LoginBtn,
    handleRegister,
    setInfPass,
    setEmail,
    setPassword,
  };
};
