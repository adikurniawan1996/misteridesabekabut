import * as THREE from 'three';
import { createContactShadowMesh } from '../../core/textures';

export type ColonialTableVariant = 'desk' | 'dining' | 'parlor';

export interface ColonialTableOptions {
  /** Table width along local X (meters). Default: 1.45 */
  width?: number;
  /** Table depth along local Z (meters). Default: 0.78 */
  depth?: number;
  /** Total height from floor Y=0 to tabletop surface (meters). Default: 0.78 */
  height?: number;
  /** Architectural style: 'desk' (with drawers), 'dining' (long sturdy), or 'parlor' (low shelf). */
  variant?: ColonialTableVariant;
  /** Add subtle weathered logbook / scattered papers on top of the table. Default: false */
  addProps?: boolean;
  /** Attach a soft ground contact shadow under the table. Default: true */
  contactShadow?: boolean;
}

interface TableMatCache {
  woodTop: THREE.MeshStandardMaterial;
  woodTrim: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  paper: THREE.MeshStandardMaterial;
  bookCover: THREE.MeshStandardMaterial;
}

let cachedMats: TableMatCache | null = null;

function ensureTableMaterials(T: typeof THREE): TableMatCache {
  if (cachedMats) return cachedMats;

  const mkWoodTex = (baseR: number, baseG: number, baseB: number) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(0, 0, 256, 256);
      // Plank seams
      ctx.fillStyle = 'rgba(14, 10, 8, 0.42)';
      for (let py = 0; py < 256; py += 64) {
        ctx.fillRect(0, py, 256, 2);
      }
      // Fine weathered teak wood grain streaks
      for (let i = 0; i < 95; i++) {
        const y = (i * 19) % 256;
        const h = 1 + (i % 3);
        const delta = ((i * 37) % 24) - 12;
        ctx.fillStyle = `rgba(${Math.max(10, baseR + delta)},${Math.max(8, baseG + delta)},${Math.max(6, baseB + delta)},0.38)`;
        ctx.fillRect(0, y, 256, h);
      }
      // Subtle age stains & edge wear
      for (let s = 0; s < 14; s++) {
        const sx = (s * 61) % 230;
        const sy = (s * 43) % 230;
        ctx.fillStyle = s % 2 === 0 ? 'rgba(18, 14, 10, 0.24)' : 'rgba(92, 76, 56, 0.14)';
        ctx.beginPath();
        ctx.arc(sx, sy, 10 + (s % 14), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  };

  const topTex = mkWoodTex(68, 48, 34);
  const trimTex = mkWoodTex(48, 34, 24);

  cachedMats = {
    woodTop: new T.MeshStandardMaterial({
      map: topTex,
      roughness: 0.90,
      metalness: 0.03,
      envMapIntensity: 0.025
    }),
    woodTrim: new T.MeshStandardMaterial({
      map: trimTex,
      roughness: 0.93,
      metalness: 0.03,
      envMapIntensity: 0.02
    }),
    brass: new T.MeshStandardMaterial({
      color: 0x7c6434,
      roughness: 0.56,
      metalness: 0.65,
      envMapIntensity: 0.06
    }),
    paper: new T.MeshStandardMaterial({
      color: 0x8f8772,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.02
    }),
    bookCover: new T.MeshStandardMaterial({
      color: 0x2d221d,
      roughness: 0.90,
      metalness: 0.04,
      envMapIntensity: 0.02
    })
  };
  return cachedMats;
}

/**
 * Reusable weathered Dutch colonial wooden table / desk asset.
 * Origin is at the floor center (y = 0); tabletop surface sits at y = height.
 * Front drawer faces point toward local +Z.
 */
export function createColonialTable(
  T: typeof THREE,
  options: ColonialTableOptions = {}
): THREE.Group {
  const mats = ensureTableMaterials(T);
  const w = options.width ?? 1.45;
  const d = options.depth ?? 0.78;
  const h = options.height ?? 0.78;
  const variant: ColonialTableVariant = options.variant ?? 'desk';

  const g = new T.Group();
  g.name = `ColonialTable_${variant}`;

  const topT = 0.055;
  const apronH = variant === 'desk' ? 0.16 : 0.11;
  const legS = Math.min(0.075, Math.max(0.05, Math.min(w, d) * 0.08));
  const insetX = Math.max(0.05, legS * 1.15);
  const insetZ = Math.max(0.05, legS * 1.15);
  const innerW = Math.max(0.2, w - insetX * 2);
  const innerD = Math.max(0.2, d - insetZ * 2);
  const legH = Math.max(0.25, h - topT);

  // 1. Weathered teak tabletop with slight overhang
  const top = new T.Mesh(new T.BoxGeometry(w, topT, d), mats.woodTop);
  top.position.y = h - topT * 0.5;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // 2. Under-top apron frame
  const apronY = h - topT - apronH * 0.5;
  const apron = new T.Mesh(new T.BoxGeometry(innerW, apronH, innerD), mats.woodTrim);
  apron.position.y = apronY;
  apron.castShadow = true;
  apron.receiveShadow = true;
  g.add(apron);

  // 3. Four legs with dark bottom cuffs
  const lxOff = w * 0.5 - insetX;
  const lzOff = d * 0.5 - insetZ;
  const legGeo = new T.BoxGeometry(legS, legH, legS);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new T.Mesh(legGeo, mats.woodTrim);
      leg.position.set(sx * lxOff, legH * 0.5, sz * lzOff);
      leg.castShadow = true;
      leg.receiveShadow = true;
      g.add(leg);
    }
  }

  // 4. Lower stretcher rails (left, right, and rear brace — keeps front legroom open!)
  const railY = Math.min(0.20, legH * 0.28);
  const railT = legS * 0.58;
  for (const sx of [-1, 1]) {
    const sideRail = new T.Mesh(new T.BoxGeometry(railT, railT, innerD), mats.woodTrim);
    sideRail.position.set(sx * lxOff, railY, 0);
    g.add(sideRail);
  }
  const backRail = new T.Mesh(new T.BoxGeometry(innerW, railT, railT), mats.woodTrim);
  backRail.position.set(0, railY, -lzOff);
  g.add(backRail);

  // 5. Variant-specific architectural details
  if (variant === 'desk') {
    // Front drawer faces (+Z) with aged brass pulls
    const drawerCount = w >= 1.25 ? 2 : 1;
    const dw = (innerW - 0.08 * (drawerCount + 1)) / drawerCount;
    const dh = apronH * 0.72;
    for (let i = 0; i < drawerCount; i++) {
      const dx = -innerW * 0.5 + 0.08 + dw * 0.5 + i * (dw + 0.08);
      const face = new T.Mesh(new T.BoxGeometry(dw, dh, 0.025), mats.woodTop);
      face.position.set(dx, apronY, innerD * 0.5 + 0.012);
      g.add(face);
      const pull = new T.Mesh(new T.BoxGeometry(Math.min(0.11, dw * 0.25), 0.024, 0.03), mats.brass);
      pull.position.set(dx, apronY, innerD * 0.5 + 0.032);
      g.add(pull);
    }
  } else if (variant === 'parlor') {
    // Lower wooden shelf between all four legs
    const shelf = new T.Mesh(new T.BoxGeometry(innerW - 0.02, 0.035, innerD - 0.02), mats.woodTop);
    shelf.position.y = railY + 0.02;
    shelf.receiveShadow = true;
    g.add(shelf);
  } else if (variant === 'dining') {
    // Center longitudinal tie beam for long dining/teacher tables
    const centerBar = new T.Mesh(new T.BoxGeometry(innerW, railT, railT * 1.2), mats.woodTrim);
    centerBar.position.set(0, railY, 0);
    g.add(centerBar);
  }

  // 6. Optional weathered logbook & papers on tabletop
  if (options.addProps) {
    const book = new T.Mesh(new T.BoxGeometry(0.24, 0.032, 0.30), mats.bookCover);
    book.position.set(-w * 0.22, h + 0.016, 0.04);
    book.rotation.y = 0.18;
    g.add(book);

    const sheet1 = new T.Mesh(new T.BoxGeometry(0.22, 0.008, 0.28), mats.paper);
    sheet1.position.set(w * 0.18, h + 0.004, -0.02);
    sheet1.rotation.y = -0.26;
    g.add(sheet1);

    const sheet2 = new T.Mesh(new T.BoxGeometry(0.20, 0.008, 0.26), mats.paper);
    sheet2.position.set(w * 0.22, h + 0.012, 0.05);
    sheet2.rotation.y = 0.14;
    g.add(sheet2);
  }

  // 7. Soft ground contact shadow under the table
  if (options.contactShadow !== false) {
    const ao = createContactShadowMesh(w + 0.24, d + 0.24, 0.56, 0.012);
    g.add(ao);
  }

  return g;
}
