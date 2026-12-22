const { Prisma } = require("@prisma/client");
const { sql } = Prisma;

const reports = {
  flights: {
    title: "Расписание рейсов", headers: ["Рейс", "Перевозчик", "Город вылета", "Назначение", "Вылет"],
    query: (a,b) => sql`SELECT f."flightNum" AS "Рейс", l."airlineName" AS "Перевозчик", p."cityName" AS "Город вылета", f."destinationCode" AS "Назначение", f."departureDate" AS "Вылет"
      FROM "Flight" f LEFT JOIN "Airline" l ON l.id=f."airlineId" LEFT JOIN "Airport" p ON p.id=f."airportId"
      WHERE f."departureDate" >= ${a} AND f."departureDate" < ${b} ORDER BY f."departureDate", f.id`
  },
  prices: {
    title: "Диапазон цен по направлениям", headers: ["Откуда","Куда","Минимум","Максимум"],
    query: (a,b) => sql`SELECT "exitCode" AS "Откуда","destinationCode" AS "Куда",min(price) AS "Минимум",max(price) AS "Максимум"
      FROM "SearchPrice" WHERE "departureDate" >= ${a} AND "departureDate" < ${b}
      GROUP BY 1,2 ORDER BY 1,2`
  },
  demand: {
    title: "Повторно запрошенные направления", headers: ["Откуда","Куда","Запросы"],
    query: (a,b) => sql`SELECT "exitCode" AS "Откуда","destinationCode" AS "Куда",count(*)::int AS "Запросы"
      FROM "SearchHistory" WHERE "searchDate" >= ${a} AND "searchDate" < ${b}
      GROUP BY 1,2 HAVING count(*) >= 2 ORDER BY 3 DESC,1,2`
  },
  airlines: {
    title: "Количество рейсов перевозчиков", headers: ["Код","Рейсы"],
    query: (a,b) => sql`SELECT "airlineCode" AS "Код",count(*)::int AS "Рейсы" FROM "Flight"
      WHERE "departureDate" >= ${a} AND "departureDate" < ${b} GROUP BY 1 ORDER BY 2 DESC,1`
  },
  history: {
    title: "Моя история поиска", headers: ["Дата","Откуда","Куда"],
    query: (a,b,id) => sql`SELECT "searchDate" AS "Дата","exitCode" AS "Откуда","destinationCode" AS "Куда" FROM "SearchHistory"
      WHERE "userId"=${id} AND "searchDate" >= ${a} AND "searchDate" < ${b} ORDER BY "searchDate" DESC,id DESC`
  }
};

function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(value);
  return Number.isFinite(+d) && d.toISOString().startsWith(value) ? d : null;
}
function csvCell(value) {
  let text = value instanceof Date ? value.toISOString() : String(value ?? "");
  if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"','""') + '"';
}

module.exports = (app, db, auth) => {
  const allowed = (key,user) => key === "history" || ["ADMIN","EMPLOYEE"].includes(user.role);
  app.get("/api/reports", auth, (req,res) => res.json(Object.entries(reports)
    .filter(([key]) => allowed(key,req.user)).map(([id,{title}]) => ({id,title}))));
  app.get("/api/reports/:id", auth, async (req,res) => {
    const key=req.params.id;
    if (!Object.hasOwn(reports,key)) return res.sendStatus(404);
    if (!allowed(key,req.user)) return res.sendStatus(403);
    const {from,to,format="preview"}=req.query;
    const a=date(from), b=date(to);
    if (!a || !b || a>b || !["preview","json","csv"].includes(format))
      return res.status(400).json({error:"Проверьте формат и границы периода"});
    b.setUTCDate(b.getUTCDate()+1);
    const {title,headers,query}=reports[key];
    const rows=await db.$queryRaw(query(a,b,req.user.userId));
    const meta={title,from,to,generatedAt:new Date().toISOString(),user:req.user.email};
    if (format==="csv") {
      const lines=[["Отчёт",title],["С",from],["По",to],["Время UTC",meta.generatedAt],["Пользователь",meta.user],[],headers,...rows.map(row=>headers.map(h=>row[h]))];
      return res.attachment(key+".csv").type("text/csv; charset=utf-8").send("\uFEFF"+lines.map(line=>line.map(csvCell).join(",")).join("\r\n"));
    }
    if (format==="json") res.attachment(key+".json");
    res.json({meta,headers,rows});
  });
};
