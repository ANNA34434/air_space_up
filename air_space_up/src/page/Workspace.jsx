import {useContext,useEffect,useState} from "react";
import {Navigate} from "react-router-dom";
import {AuthContext} from "../context/AuthContext";

async function request(url, options) {
  const res=await fetch(url,options);
  const value=await res.json().catch(()=>({}));
  if(!res.ok) throw Error(value.error || value.errors?.map(e=>`Строка ${e.row} — ${e.reasons.join(", ")}`).join("\n") || "Запрос отклонён");
  return value;
}
function post(body) {
  return {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)};
}
function Table({headers,rows}) {
  return <table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={i}>{headers.map(h=><td key={h}>{row[h] ?? "—"}</td>)}</tr>)}</tbody></table>;
}
export default function Workspace(){
  const {user,setUser}=useContext(AuthContext);
  const [reports,setReports]=useState([]),[id,setId]=useState("");
  const today=new Date().toISOString().slice(0,10);
  const [from,setFrom]=useState(today.slice(0,4)+"-01-01"),[to,setTo]=useState(today);
  const [result,setResult]=useState(null),[airports,setAirports]=useState(null),[log,setLog]=useState([]);
  const [message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  useEffect(()=>{
    let live=true;
    if(user) request("/api/reports").then(items=>{if(live){setReports(items);setId(items[0]?.id || "");}}).catch(e=>{if(live)setMessage(e.message);});
    return ()=>{live=false};
  },[user]);
  useEffect(()=>{
    if(user?.role !== "ADMIN") return;
    let live=true;
    const refresh=()=>request("/api/backups").then(r=>{if(live)setLog(r.log);})
      .catch(e=>{if(live)setMessage(e.message);});
    refresh();
    const timer=setInterval(refresh,60000);
    return ()=>{live=false;clearInterval(timer);};
  },[user]);
  if(!user) return <Navigate to="/login" replace/>;
  const url="/api/reports/"+id+"?"+new URLSearchParams({from,to});
  async function run(fn){
    setMessage("");setBusy(true);
    try { await fn(); } catch(e){setMessage(e.message);} finally {setBusy(false);}
  }
  function submit(fn){return e=>{e.preventDefault();const form=e.currentTarget;run(()=>fn(new FormData(form),form));};}
  async function logs(){setLog((await request("/api/backups")).log);}
  return <main className="course-tools"><h1>Сервисы авиапоиска</h1>
    <p role="status" style={{whiteSpace:"pre-line"}}>{message}</p>
    <fieldset disabled={busy}>
    <section><h2>Отчёты</h2><form onSubmit={submit(async()=>setResult(await request(url)))}>
      <label>Отчёт <select value={id} onChange={e=>{setId(e.target.value);setResult(null);}}>{reports.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
      <label>С <input required type="date" value={from} onChange={e=>{setFrom(e.target.value);setResult(null);}}/></label>
      <label>По <input required type="date" min={from} value={to} onChange={e=>{setTo(e.target.value);setResult(null);}}/></label>
      <button disabled={!id}>Показать</button></form>
      {result && <><p>{result.meta.title} · Найдено строк: {result.rows.length}</p><p><a href={url+"&format=csv"}>Скачать CSV</a> · <a href={url+"&format=json"}>Скачать JSON</a></p><Table {...result}/></>}</section>
    <section><h2>Поиск аэропортов</h2><form onSubmit={submit(async data=>setAirports(await request("/api/airport-search?"+new URLSearchParams({q:data.get("q")}))))}>
      <label>Город, страна или код <input required name="q" maxLength={100}/></label><button>Найти</button></form>
      {airports && <><p>Найдено: {airports.length}</p><ul>{airports.map(a=><li key={a.airportCode}>{a.airportCode} · {a.cityName}, {a.countryName}</li>)}</ul></>}</section>
    {["ADMIN","EMPLOYEE"].includes(user.role) && <section><h2>Импорт аэропортов</h2>
      <form onSubmit={submit(async data=>{const file=data.get("file");const rows=JSON.parse(await file.text());const r=await request("/api/airports/import",post(rows));setMessage("Загружено записей: "+r.imported);})}>
      <label>Файл JSON <input required name="file" type="file" accept=".json,application/json"/></label><button>Загрузить</button></form></section>}
    {user.role==="ADMIN" && <section><h2>Резервные копии</h2>{log.at(-1)?.includes("ОШИБКА") && <p role="alert">Последнее копирование завершилось с ошибкой. Подробности в журнале.</p>}
      <button onClick={()=>run(async()=>{try{setMessage((await request("/api/backups",post({}))).message);}finally{await logs();}})}>Создать копию</button>{" "}
      <button onClick={()=>run(logs)}>Показать журнал</button><pre>{log.join("\n")}</pre></section>}
    <section><h2>Смена пароля</h2><form onSubmit={submit(async data=>{await request("/api/auth/change-password",post(Object.fromEntries(data)));setUser(null);})}>
      <label>Текущий пароль <input type="password" autoComplete="current-password" name="oldPassword" required/></label>
      <label>Новый пароль <input type="password" autoComplete="new-password" name="newPassword" minLength={6} required/></label><button>Сохранить и войти заново</button></form></section>
    </fieldset></main>;
}
