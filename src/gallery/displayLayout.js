import { galleryCapacities } from '../zones.js';

export const hallWidth = 14;
export const wingOuterX = 15.4;
export const dividerInset = 4;
export const wingInset = 1.5;
export const dividerThickness = .3;
export const outerWallThickness = .5;

export function galleryLength(galleryIndex, slots) {
  return 26.5 + Math.ceil(Math.max(0, slots - galleryCapacities[galleryIndex]) / 2) * 4.3;
}

// Slot numbers follow the plan from the entrance toward the back.
export function displayPosition(index, galleryIndex) {
  if (galleryIndex === 0 || index < 8 || index >= 20) {
    const extraStart = galleryIndex === 0 ? 8 : 20;
    const left = index < 4 || (index >= extraStart && (index - extraStart) % 2 === 0);
    const row = index < 8 ? index % 4 : 4 + Math.floor((index - extraStart) / 2);
    return { x: left ? -6.08 : 6.08, rotation: left ? Math.PI / 2 : -Math.PI / 2,
      wallX: left ? -6.85 : 6.85,
      offset: (galleryIndex === 0 ? 10 : 6.8) + row * 4.3, side: left ? -1 : 1, kind: 'main' };
  }
  if (index < 11 || (index >= 14 && index < 17)) {
    const left = index < 11;
    const row = left ? index - 8 : index - 14;
    return { x: left ? -7.8 : 7.8, rotation: left ? -Math.PI / 2 : Math.PI / 2,
      wallX: left ? -7.15 : 7.15, offset: 8.5 + row * 4.75, side: left ? -1 : 1, kind: 'dividerBack' };
  }
  const left = index < 14;
  const row = left ? index - 11 : index - 17;
  return { x: left ? -(wingOuterX - .92) : wingOuterX - .92, rotation: left ? Math.PI / 2 : -Math.PI / 2,
    wallX: left ? -(wingOuterX - .25) : wingOuterX - .25, offset: 8.5 + row * 4.75, side: left ? -1 : 1, kind: 'outer' };
}
