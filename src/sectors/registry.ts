import type { SectorBuilder, SectorKey } from '../types/sector';

export const SECTOR_LOADERS: Record<SectorKey, () => Promise<{ buildSector: SectorBuilder }>> = {
  pasar: () => import('./sector-pasar-teh'),
  kebun_teh: () => import('./sector-kebun-teh'),
  gardu: () => import('./sector-gardu'),
  kuburan: () => import('./sector-kuburan'),
  pabrik: () => import('./sector-pabrik'),
  menara: () => import('./sector-menara'),
  sekolah: () => import('./sector-sekolah')
};
