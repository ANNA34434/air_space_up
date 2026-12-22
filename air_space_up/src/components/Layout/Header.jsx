import { NavLink } from "react-router-dom";
import logo2 from "../../assets/logo2.png";
import iconP from "../../assets/iconP.png";
import { Link } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";
import { useState } from "react";


// overflow-hidden
function Header() {
  const { isAuth, setUser } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <header className="position sticky top-0 h-16 w-full font-serif bg-surface-container border-outline shadow-md  ">
      {/* overflow-hidden */}
      <div className="flex justify-start items-center  w-full h-16">
        <img
          className="h-25 w-auto object-contain py-2 ml-3"
          src={logo2}
          alt="logo"
        />

        <nav className="flex items-center gap-6 h-16 w-full">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `relative pb-1 transition-colors
     after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-0.5 after:bg-primary after:transition-all 
     ${
       isActive
         ? "text-primary font-semibold after:w-full"
         : "text-text-secondary hover:text-primary after:w-0 hover:after:w-full"
     }`
            }
          >
            Главная
          </NavLink>

          {isAuth ? (
            <div
              // to={"/login"}
              tabIndex={-1}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                  setIsOpen(false);
                }
              }}
              className="flex ml-auto gap-2 right-6 relative pb-1 text-text-secondary hover:text-primary transition-colors
             after:content-[''] after:absolute after:left-0 after:bottom-0
             after:h-0.5 after:w-0 after:bg-primary after:transition-all
             hover:after:w-full"
            >
              <button onClick={() => setIsOpen(!isOpen)}>
                <img className="h-6 w-6" src={iconP} alt="icon" />
              </button>
              {isOpen && (
                <div className="absolute h-50 w-40 bg-white rounded-lg -right-1 mt-10 z-20 shadow-lg p-4">
                  <ul className="flex flex-col h-full">
                    <li>
                      <Link to={"/passenger"}>Личный кабинет</Link>
                    </li>
                    <li>
                      <Link to="/workspace">Сервисы</Link>
                    </li>
                    <li className="mt-auto bg-primary text-white rounded-2xl  hover:bg-primary-hover">
                      <button
                        className="h-10 w-30 "
                        onClick={async () => {
                          try {
                            const res = await fetch("/api/auth/logout", { method: "POST" });
                            if (res.ok || [401,403].includes(res.status)) setUser(null);
                            else alert("Выход не выполнен");
                          } catch { alert("Ошибка связи с сервером"); }
                        }}
                      >
                        Выйти
                      </button>
                    </li>
                  </ul>
                </div>
              )}
              {/* <span className="px-2"></span> */}
            </div>
          ) : (
            <NavLink
              to={"/login"}
              className="flex ml-auto gap-2 right-6 relative pb-1 text-text-secondary hover:text-primary transition-colors
             after:content-[''] after:absolute after:left-0 after:bottom-0
             after:h-0.5 after:w-0 after:bg-primary after:transition-all
             hover:after:w-full"
            >
              <span className="px-2">Войти</span>
              <img className="h-6 w-6" src={iconP} alt="icon" />
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
export default Header;
