const {execFile} = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs/promises");
const os = require("node:os");
module.exports = (app, db, auth, roles) => {
  require("./reports")(app,db,auth);
  const staff = roles("EMPLOYEE","ADMIN"), admin=roles("ADMIN");
  app.get("/api/airport-search",auth,async(req,res)=>{
    const q=req.query.q;
    if(typeof q!=="string" || !q.trim() || q.length>100) return res.status(400).json({error:"Введите город, страну или код (до 100 символов)"});
    res.json(await db.$queryRaw`SELECT "airportCode","cityName","countryName",ts_rank(document, term) AS rank
      FROM "Airport", plainto_tsquery('russian', ${q}) term WHERE document @@ term
      ORDER BY rank DESC, "airportCode" LIMIT 100`);
  });
  app.post("/api/airports/import",auth,staff,async(req,res)=>{
    const rows=req.body;
    if(!Array.isArray(rows)||!rows.length||rows.length>500) return res.status(400).json({error:"Ожидается JSON-массив из 1–500 аэропортов"});
    const errors=[], valid=[], seen=new Set();
    rows.forEach((row,i)=>{
      const field = name => typeof row?.[name] === "string" ? row[name].trim() : "";
      const airportCode=field("airportCode").toUpperCase();
      const cityName=field("cityName"), countryName=field("countryName");
      const reasons=[];
      if(!/^[A-Z]{3}$/.test(airportCode || "")) reasons.push("Некорректный код IATA");
      if(seen.has(airportCode)) reasons.push("Код повторяется в файле");
      if(!cityName || cityName.length>120) reasons.push("Проверьте город");
      if(!countryName || countryName.length>120) reasons.push("Проверьте страну");
      seen.add(airportCode);
      if(reasons.length) errors.push({row:i+1,reasons});
      else valid.push({airportCode,cityName,countryName});
    });
    if(errors.length) return res.status(400).json({imported:0,errors});
    let current=0;
    try {
      await db.$transaction(async tx=>{
        for(const row of valid) {
          current++;
          await tx.airport.upsert({where:{airportCode:row.airportCode},create:row,update:{cityName:row.cityName,countryName:row.countryName}});
        }
      },{timeout:30000});
      res.json({imported:valid.length,errors:[]});
    } catch {
      res.status(409).json({imported:0,errors:[{row:current,reasons:["Транзакция отменена при записи в базу"]}]});
    }
  });
  const logFile=path.join(process.env.BACKUP_STATE || path.join(os.homedir(),".local/state/aero-backup"),"backup.log");
  app.get("/api/backups",auth,admin,async(req,res)=>{
    try {res.json({log:(await fs.readFile(logFile,"utf8")).trim().split("\n").slice(-30)});}
    catch(e){if(e.code==="ENOENT") return res.json({log:[]});throw e;}
  });
  app.post("/api/backups",auth,admin,(req,res)=>{
    execFile(path.join(__dirname,"backup/run.sh"),{timeout:900000},err=>{
      res.status(err?503:200).json(err?{error:"Копирование не завершено. Проверьте журнал."}:{message:"Копия передана"});
    });
  });
};
