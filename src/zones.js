export const zones = ["第一展間－食器","第二展間－酒器","第三展間－茶器"];
export const galleryCapacities = [8, 20, 20];
const legacy = ["第一展區－起源與脈絡","第二展區－工藝與技法","第三展區－當代對話"];
export function displayZone(zone) {
  const index = legacy.indexOf(zone);
  return index < 0 ? zone : zones[index];
}
