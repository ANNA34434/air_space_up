import registration from "../assets/registration.jpg";
import "react-datepicker/dist/react-datepicker.css";
import { useAuth } from "../hooks/useAuth";
import { AuthContext } from "../context/AuthContext";
import { useContext, useState } from "react";

function Login() {
  const {
    isLogin,
    setIsLogin,
    toggleLoginBtn,
    handleRegister,
    setInfPass,
    setEmail,
    setPassword,
  } = useAuth();
  const { setIsAuth } = useContext(AuthContext);

  // Добавлено: отдельные поля и ошибка для формы входа
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // Добавлено: вход через бэкенд с cookie (credentials: "include") и очисткой при закрытии сессии
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");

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
        setLoginError(data.error || "Ошибка входа");
        return;
      }

      sessionStorage.setItem(
        "user",
        JSON.stringify(data.user || { email: loginEmail, role: data.role })
      );
      setIsAuth(true);
      toggleLoginBtn("/");
    } catch {
      setLoginError("Ошибка соединения с сервером");
    }
  };

  return (
    <div className="flex h-full w-full">
      <div className="flex h-full w-full items-center justify-center gap-4 bg-surface p-7">
        {!isLogin ? (
          <div className="flex flex-col items-center h-120 w-100 bg-white p-4 rounded-lg gap-2 shadow-2xl">
            <h3 className="text-2xl font-semibold px-2 text-primary">
              С возвращением!
            </h3>
            <p className="text-center text-sm">Войдите в свою учетную запись</p>
            <div className="flex flex-col color-color-surface h-100 w-100 gap-2 px-5 py-3">
              <p className="text-sm">Email или имя пользователя</p>
              <input
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="h-13 w-92 bg-surface-dim rounded-2xl border-color-surface px-2"
                type="email"
                placeholder="Введите ваш email"
              />
              <p className="text-sm">Пароль</p>
              <input
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="h-13 w-92 bg-surface-dim rounded-2xl border-color-surface px-2"
                type="password"
                placeholder="Введите ваш пароль"
              />
              {loginError && (
                <p className="text-xs text-red-500">{loginError}</p>
              )}
              <button
                onClick={handleLoginSubmit}
                type="button"
                className="h-13 w-92 bg-primary text-white text-lg rounded-2xl border-color-surface my-3 hover:bg-primary-hover transition-colors"
              >
                Войти
              </button>
            </div>
            <p>
              Нет аккаунта?{" "}
              <a
                onClick={(e) => {
                  e.preventDefault();
                  setIsLogin(true);
                }}
                className="text-primary hover:underline"
                href="#"
              >
                Регистрация
              </a>
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center h-120 w-100 bg-white p-4 rounded-lg gap-2 shadow-2xl">
            <h3 className="text-2xl font-semibold px-2 text-primary">
              Добро пожаловать!
            </h3>
            <p className="text-center text-sm">Создайте свою учетную запись</p>
            <div className="flex flex-col color-color-surface h-100 w-100 gap-2 px-5 py-3">
              <div className="flex flex-col gap-1">
                <p className="text-sm">Email или имя пользователя</p>
                <input
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-13 w-92 bg-surface-dim rounded-2xl border-color-surface px-2"
                  type="email"
                  placeholder="Введите ваш email"
                />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm">Пароль</p>
                <input
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-13 w-92 bg-surface-dim rounded-2xl border-color-surface px-2"
                  type="password"
                  placeholder="Придумайте пароль"
                />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm">ФИО</p>
                <input
                  onChange={(e) => setInfPass(e.target.value)}
                  className="h-13 w-92 bg-surface-dim rounded-2xl border-color-surface px-2"
                  type="text"
                  placeholder="Введите ФИО"
                />
              </div>
              <button
                onClick={async (e) => {
                  const ok = await handleRegister(e);
                  if (ok) {
                    setIsAuth(true);
                    toggleLoginBtn("/");
                  }
                }}
                type="button"
                className="h-13 w-92 bg-primary text-white text-lg rounded-2xl border-color-surface my-3 hover:bg-primary-hover transition-colors"
              >
                Зарегистрироваться
              </button>
            </div>
            <p>
              Уже есть аккаунт?{" "}
              <a
                onClick={(e) => {
                  e.preventDefault();
                  setIsLogin(false);
                }}
                className="text-primary hover:underline"
                href="#"
              >
                Войти
              </a>
            </p>
          </div>
        )}
        <div className="relative flex flex-col justify-end w-80 h-110 rounded-lg overflow-hidden shadow-2xl m-4 after:content-[''] after:absolute after:inset-0 after:bg-gradient-to-t after:from-black/90 after:via-black/30 after:to-transparent rotate-2">
          <img
            className="absolute inset-0 w-full h-full object-cover  "
            src={registration}
            alt="Login"
          />
          <div className="relative z-10 p-5">
            <p className="text-lg text-white font-bold leading-tight mb-2">
              Открывайте новые горизонты
            </p>
            <p className="text-sm text-gray-200 leading-tight">
              Забронируй свой отдых уже сегодня.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
export default Login;