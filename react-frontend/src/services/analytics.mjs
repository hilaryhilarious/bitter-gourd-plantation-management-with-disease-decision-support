// Analytics are derived from complete, permission-filtered Laravel collections.
export const CLASSES = ["Downy Mildew", "Healthy Leaf", "Fusarium Wilt", "Mosaic Virus"];
export const a = r => r?.attributes || r || {};
export const id = r => String(r?.id ?? r?.plantation_id ?? "");
export function dateKey(value) {
  if (!value) return "";
  // Date-only fields stay date-only. ISO timestamps follow the viewer's local date.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(String(value).replace(" ", "T"));
  if (!Number.isFinite(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
export function inRange(value, from, to) {
  const d = dateKey(value);
  return !!d && (!from || d >= from) && (!to || d <= to);
}
export function aggregate(data, { from = "", to = "", plantation = "", now = new Date() } = {}) {
  const selected = data.plantations.filter(p => !plantation || id(p) === plantation);
  const ids = new Set(selected.map(id));
  const names = Object.fromEntries(selected.map(p => [id(p), a(p).plantationName || `Plantation ${id(p)}`]));
  const available = k => !data.errors[k];
  const select = (kind, field) => data[kind].filter(r => ids.has(r._plantation) && inRange(a(r)[field], from, to));
  const classifications = select("classifications", "classifiedAt");
  const observations = select("observations", "observedAt");
  const activities = select("activities", "scheduledAt");
  const harvests = select("harvests", "harvestDate");
  const dist = CLASSES.map((name, i) => ({ name, value: classifications.filter(r => {
    const v = a(r); return v.outputIndex != null ? Number(v.outputIndex) === i : (v.displayName === name || v.modelLabel === ["Downey mildew","Fresh leaf","Fusarium wilt","Mosaic virus"][i]);
  }).length }));
  const classifiedCount = dist.reduce((n, r) => n + r.value, 0);
  if (classifiedCount < classifications.length) dist.push({name:"Unmapped saved label", value:classifications.length-classifiedCount});
  // Integer grams prevent accumulated floating-point drift for DECIMAL(...,3) kg.
  const grams = harvests.reduce((n, r) => n + Math.round(Number(a(r).quantityKg || 0) * 1000), 0);
  const buckets = new Map();
  for (const r of harvests) {
    const month = dateKey(a(r).harvestDate).slice(0,7);
    buckets.set(month, (buckets.get(month) || 0) + Math.round(Number(a(r).quantityKg || 0)*1000));
  }
  const series = [...buckets].sort(([x],[y]) => x.localeCompare(y)).map(([month,g]) => ({month,value:g/1000}));
  const statuses = ["planned","completed","cancelled"].map(name => ({name,value:activities.filter(r => a(r).status === name).length}));
  const count = name => statuses.find(r => r.name === name)?.value || 0;
  const pending = classifications.filter(r => a(r).reviewStatus === "pending");
  const high = observations.filter(r => a(r).severity === "high");
  const overdue = activities.filter(r => a(r).status === "planned" && new Date(String(a(r).scheduledAt).replace(" ","T")).getTime() < now.getTime());
  const recent = [
    ...classifications.map(r => ({r,kind:"classifications",type:"Leaf analysis",date:a(r).classifiedAt,detail:a(r).displayName || a(r).modelLabel || "Saved analysis"})),
    ...observations.map(r => ({r,kind:"observations",type:"Manual observation",date:a(r).observedAt,detail:`${a(r).severity || "Unspecified"} severity`})),
    ...activities.map(r => ({r,kind:"activities",type:"Farm activity",date:a(r).scheduledAt,detail:a(r).status})),
    ...harvests.map(r => ({r,kind:"harvests",type:"Harvest",date:a(r).harvestDate,detail:`${Number(a(r).quantityKg).toFixed(3)} kg`})),
  ].sort((x,y) => new Date(String(y.date).replace(" ","T")) - new Date(String(x.date).replace(" ","T")));
  return { selected, names, classifications, observations, activities, harvests, dist, series, statuses, pending, high, overdue, recent,
    active:selected.filter(r => a(r).status === "active").length,
    kg:available("harvests") ? grams/1000 : null,
    completion:available("activities") && activities.length ? count("completed")/activities.length*100 : null,
    available };
}
export function csvText(rows) {
  return '\uFEFF' + rows.map(row => row.map(v => {
    let s=String(v ?? "");
    // Spreadsheet formula injection protection for record-derived text.
    if (/^[=+@\-\t\r]/.test(s)) s="'"+s;
    return `"${s.replaceAll('"','""')}"`;
  }).join(",")).join("\r\n");
}
