export function guidanceCategory(category, t) {
  const labels = {
    general: ["General", "Pangkalahatan"],
    disease: ["Disease", "Sakit ng halaman"],
    pest: ["Pest", "Peste"],
    plant_health: ["Plant health", "Kalusugan ng halaman"],
    maintenance: ["Plantation maintenance", "Pangangalaga ng taniman"],
    harvest: ["Harvest", "Ani"],
  };
  return labels[category] ? t(...labels[category]) : category;
}
