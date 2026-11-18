import label from "../../assets/label.png";
import passenger from "../../assets/passenger.png";
function Passenger() {
  return (
    <div className="flex justify-center mt-10">
      <div className="flex flex-col w-140 h-130 shadow-2xl p-4 gap-5">
        <div className="flex flex-col items-center ">
          <div className="relative w-24 h-24">
            <div className="w-full h-full rounded-full overflow-hidden bg-gray-200">
              <img
                className="rounded-full w-full border-2 border-gray-300 "
                src={passenger}
                alt=""
              />
            </div>
            <input type="file" className="hidden" id="avatar-upload" />
            <label
              className="absolute b-0 r-0 cursor-pointer -mt-10 ml-12"
              htmlFor="avatar-upload"
            >
              <img
                className="rounded-full w-10 h-10 p-1"
                src={label}
                alt="label"
              />
            </label>
          </div>
          <h2 className="font-bold text-2xl mt-2">Личный кабинет</h2>
          <p className="text-1.5xs ">Управление персональными данными</p>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-xs">Фамилия</p>
            <input
              className="w-full h-12 rounded-md bg-gray-200 p-2 "
              type="text"
              name=""
              id=""
              placeholder="Введите свою фамилию"
            />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs">Имя</p>
            <input
              className="w-full h-12 rounded-md bg-gray-200 p-2"
              type="text"
              name=""
              id=""
              placeholder="Введите свое имя"
            />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs">Отчество</p>
            <input
              className="w-full h-12 rounded-md bg-gray-200 p-2"
              type="text"
              name=""
              id=""
              placeholder="Введите свое отчество"
            />
          </div>
          <button
            className="w-full h-10 text-white bg-primary-hover hover:bg-primary-after rounded-2xl mt-2"
            type="submit"
          >
            Сохранить изменения
          </button>
        </div>
      </div>
    </div>
  );
}
export default Passenger;
