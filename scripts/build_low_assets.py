#!/usr/bin/env python3
"""
Generate low-poly, low-overdraw GLB assets in public/assets/models-low/
from public/assets/models/ for mobile and low-FPS devices.
"""

import json
import math
import os
import struct
from collections import defaultdict

SRC_ROOT = "public/assets/models"
DST_ROOT = "public/assets/models-low"

COMP_SIZE = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
TYPE_COUNT = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}


def read_glb(path):
    with open(path, "rb") as f:
        magic, version, total_len = struct.unpack("<III", f.read(12))
        if magic != 0x46546C67 or version != 2:
            raise ValueError(f"Unsupported GLB: {path}")
        gltf = None
        bin_data = b""
        while f.tell() < total_len:
            chunk_len, chunk_type = struct.unpack("<II", f.read(8))
            chunk_bytes = f.read(chunk_len)
            if chunk_type == 0x4E4F534A:  # JSON
                gltf = json.loads(chunk_bytes.decode("utf-8"))
            elif chunk_type == 0x004E4942:  # BIN
                bin_data = chunk_bytes
    return gltf, bin_data


def write_glb(path, gltf, bin_data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "
    bin_padded = bytes(bin_data)
    while len(bin_padded) % 4 != 0:
        bin_padded += b"\x00"
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_padded)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_padded), 0x004E4942))
        f.write(bin_padded)


def read_accessor(gltf, bin_data, acc_idx):
    acc = gltf["accessors"][acc_idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    base_off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    count = acc["count"]
    ctype = acc["componentType"]
    atype = acc["type"]
    n_comp = TYPE_COUNT[atype]
    c_size = COMP_SIZE[ctype]
    stride = bv.get("byteStride") or (n_comp * c_size)
    fmt_char = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}[ctype]
    fmt = "<" + (fmt_char * n_comp)
    norm = acc.get("normalized", False)
    scale = 1.0
    if norm and ctype != 5126:
        scale = {5120: 1 / 127.0, 5121: 1 / 255.0, 5122: 1 / 32767.0, 5123: 1 / 65535.0}.get(ctype, 1.0)
    out = []
    for i in range(count):
        off = base_off + i * stride
        vals = struct.unpack_from(fmt, bin_data, off)
        if norm and scale != 1.0:
            vals = tuple(max(-1.0, v * scale) for v in vals)
        out.append(vals[0] if n_comp == 1 else vals)
    return out


def filter_top_branch_tubes(pos, norm, uv, col, indices, keep_tubes):
    vert_count = len(pos)
    parent = list(range(vert_count))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    tri_count = len(indices) // 3
    for t in range(tri_count):
        ia, ib, ic = indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]
        union(ia, ib)
        union(ib, ic)

    comp_area = defaultdict(float)
    for t in range(tri_count):
        ia, ib, ic = indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]
        ax, ay, az = pos[ia]
        bx, by, bz = pos[ib]
        cx, cy, cz = pos[ic]
        abx, aby, abz = bx - ax, by - ay, bz - az
        acx, acy, acz = cx - ax, cy - ay, cz - az
        rx = aby * acz - abz * acy
        ry = abz * acx - abx * acz
        rz = abx * acy - aby * acx
        comp_area[find(ia)] += 0.5 * math.sqrt(rx * rx + ry * ry + rz * rz)

    ranked = sorted(comp_area.items(), key=lambda kv: kv[1], reverse=True)
    allowed = {k for k, _ in ranked[:keep_tubes]}

    kept_idx = []
    for t in range(tri_count):
        ia, ib, ic = indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]
        if find(ia) in allowed:
            kept_idx.extend((ia, ib, ic))

    return compact_indexed_mesh(pos, norm, uv, col, kept_idx)


def decimate_leaf_quads(pos, norm, uv, col, indices, stride, quad_scale):
    out_pos, out_norm, out_uv, out_col, out_idx = [], [], [], [], []
    cursor = 0
    total = len(indices)
    q_idx = 0
    t = 0
    while t + 5 < total:
        if q_idx % stride == 0:
            raw = indices[t : t + 6]
            local_map = {}
            uniq = []
            for vid in raw:
                if vid not in local_map:
                    local_map[vid] = len(uniq)
                    uniq.append(vid)
            cx = sum(pos[v][0] for v in uniq) / len(uniq)
            cy = sum(pos[v][1] for v in uniq) / len(uniq)
            cz = sum(pos[v][2] for v in uniq) / len(uniq)
            for v in uniq:
                px, py, pz = pos[v]
                out_pos.append((
                    cx + (px - cx) * quad_scale,
                    cy + (py - cy) * quad_scale,
                    cz + (pz - cz) * quad_scale,
                ))
                out_norm.append(norm[v] if norm else (0.0, 1.0, 0.0))
                if uv:
                    out_uv.append(uv[v])
                if col:
                    out_col.append(col[v])
            for vid in raw:
                out_idx.append(cursor + local_map[vid])
            cursor += len(uniq)
        t += 6
        q_idx += 1
    return out_pos, (out_norm if norm else None), (out_uv if uv else None), (out_col if col else None), out_idx


def compact_indexed_mesh(pos, norm, uv, col, indices):
    vmap = {}
    out_pos, out_norm, out_uv, out_col, out_idx = [], [], [], [], []
    for vid in indices:
        if vid not in vmap:
            vmap[vid] = len(out_pos)
            out_pos.append(pos[vid])
            if norm:
                out_norm.append(norm[vid])
            if uv:
                out_uv.append(uv[vid])
            if col:
                out_col.append(col[vid])
        out_idx.append(vmap[vid])
    return out_pos, (out_norm if norm else None), (out_uv if uv else None), (out_col if col else None), out_idx


def spatial_cluster_decimate(pos, norm, uv, col, indices, grid_res):
    if not pos or not indices or len(indices) < 60:
        return pos, norm, uv, col, indices

    xs = [p[0] for p in pos]
    ys = [p[1] for p in pos]
    zs = [p[2] for p in pos]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    min_z, max_z = min(zs), max(zs)
    span = max(max_x - min_x, max_y - min_y, max_z - min_z, 1e-5)
    cell = span / float(grid_res)

    clusters = {}
    vert_to_cluster = [0] * len(pos)
    for i, (px, py, pz) in enumerate(pos):
        gx = int(math.floor((px - min_x) / cell))
        gy = int(math.floor((py - min_y) / cell))
        gz = int(math.floor((pz - min_z) / cell))
        key = (gx, gy, gz)
        cid = clusters.get(key)
        if cid is None:
            cid = len(clusters)
            clusters[key] = cid
        vert_to_cluster[i] = cid

    c_count = len(clusters)
    sum_p = [[0.0, 0.0, 0.0] for _ in range(c_count)]
    sum_n = [[0.0, 0.0, 0.0] for _ in range(c_count)]
    sum_uv = [[0.0, 0.0] for _ in range(c_count)]
    sum_c = [[0.0, 0.0, 0.0, 0.0] for _ in range(c_count)]
    counts = [0] * c_count

    for i, cid in enumerate(vert_to_cluster):
        counts[cid] += 1
        sum_p[cid][0] += pos[i][0]
        sum_p[cid][1] += pos[i][1]
        sum_p[cid][2] += pos[i][2]
        if norm:
            sum_n[cid][0] += norm[i][0]
            sum_n[cid][1] += norm[i][1]
            sum_n[cid][2] += norm[i][2]
        if uv:
            sum_uv[cid][0] += uv[i][0]
            sum_uv[cid][1] += uv[i][1]
        if col:
            for k in range(len(col[i])):
                sum_c[cid][k] += col[i][k]

    c_pos, c_norm, c_uv, c_col = [], ([] if norm else None), ([] if uv else None), ([] if col else None)
    for cid in range(c_count):
        n = max(1, counts[cid])
        c_pos.append((sum_p[cid][0] / n, sum_p[cid][1] / n, sum_p[cid][2] / n))
        if norm:
            nx, ny, nz = sum_n[cid]
            mag = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            c_norm.append((nx / mag, ny / mag, nz / mag))
        if uv:
            c_uv.append((sum_uv[cid][0] / n, sum_uv[cid][1] / n))
        if col:
            clen = len(col[0])
            c_col.append(tuple(sum_c[cid][k] / n for k in range(clen)))

    new_idx = []
    seen_tris = set()
    for t in range(len(indices) // 3):
        a = vert_to_cluster[indices[t * 3]]
        b = vert_to_cluster[indices[t * 3 + 1]]
        c = vert_to_cluster[indices[t * 3 + 2]]
        if a == b or b == c or a == c:
            continue
        sig = tuple(sorted((a, b, c)))
        if sig in seen_tris:
            continue
        seen_tris.add(sig)
        new_idx.extend((a, b, c))

    if len(new_idx) < 12:
        return pos, norm, uv, col, indices
    return compact_indexed_mesh(c_pos, c_norm, c_uv, c_col, new_idx)


def pack_glb_model(src_path, dst_path, category):
    gltf, bin_data = read_glb(src_path)
    fname = os.path.basename(src_path)

    # Extract embedded image bytes so we preserve textures cleanly and drop old mesh buffers
    saved_images = []
    for im in gltf.get("images", []):
        if "bufferView" in im:
            bv = gltf["bufferViews"][im["bufferView"]]
            off = bv.get("byteOffset", 0)
            ln = bv["byteLength"]
            saved_images.append((im, bin_data[off : off + ln]))
        else:
            saved_images.append((im, None))

    new_bin = bytearray()
    new_bvs = []
    new_accs = []

    def append_bytes(raw_bytes, target=None):
        while len(new_bin) % 4 != 0:
            new_bin.append(0)
        off = len(new_bin)
        new_bin.extend(raw_bytes)
        bv_obj = {"buffer": 0, "byteOffset": off, "byteLength": len(raw_bytes)}
        if target is not None:
            bv_obj["target"] = target
        new_bvs.append(bv_obj)
        return len(new_bvs) - 1

    # Re-pack saved images first
    for im, img_bytes in saved_images:
        if img_bytes is not None:
            im["bufferView"] = append_bytes(img_bytes)

    def add_vec_acc(data, atype):
        n_comp = TYPE_COUNT[atype]
        raw = bytearray(len(data) * n_comp * 4)
        mins = [float("inf")] * n_comp
        maxs = [float("-inf")] * n_comp
        fmt = "<" + ("f" * n_comp)
        for i, row in enumerate(data):
            struct.pack_into(fmt, raw, i * n_comp * 4, *row)
            for k in range(n_comp):
                if row[k] < mins[k]:
                    mins[k] = row[k]
                if row[k] > maxs[k]:
                    maxs[k] = row[k]
        bv_i = append_bytes(bytes(raw), 34962)
        acc = {
            "bufferView": bv_i,
            "byteOffset": 0,
            "componentType": 5126,
            "count": len(data),
            "type": atype,
        }
        if atype == "VEC3":
            acc["min"] = mins
            acc["max"] = maxs
        new_accs.append(acc)
        return len(new_accs) - 1

    def add_idx_acc(indices):
        max_i = max(indices) if indices else 0
        use_u16 = max_i <= 65535
        fmt = "<H" if use_u16 else "<I"
        ctype = 5123 if use_u16 else 5125
        csize = 2 if use_u16 else 4
        raw = bytearray(len(indices) * csize)
        for i, v in enumerate(indices):
            struct.pack_into(fmt, raw, i * csize, v)
        bv_i = append_bytes(bytes(raw), 34963)
        new_accs.append({
            "bufferView": bv_i,
            "byteOffset": 0,
            "componentType": ctype,
            "count": len(indices),
            "type": "SCALAR",
        })
        return len(new_accs) - 1

    orig_tris = 0
    new_tris = 0

    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            attrs = prim.get("attributes", {})
            if "POSITION" not in attrs or "indices" not in prim:
                continue
            pos = read_accessor(gltf, bin_data, attrs["POSITION"])
            norm = read_accessor(gltf, bin_data, attrs["NORMAL"]) if "NORMAL" in attrs else None
            uv = read_accessor(gltf, bin_data, attrs["TEXCOORD_0"]) if "TEXCOORD_0" in attrs else None
            col = read_accessor(gltf, bin_data, attrs["COLOR_0"]) if "COLOR_0" in attrs else None
            indices = read_accessor(gltf, bin_data, prim["indices"])
            orig_tris += len(indices) // 3

            mat_idx = prim.get("material")
            mat_name = ""
            if mat_idx is not None and mat_idx < len(gltf.get("materials", [])):
                mat_name = (gltf["materials"][mat_idx].get("name") or "").lower()

            if category == "trees":
                is_leaf = ("leaf" in mat_name or "leaves" in mat_name or "foliage" in mat_name)
                if is_leaf:
                    if fname.startswith("pine"):
                        stride, qscale = 2, 1.20
                    elif fname.startswith("tree"):
                        stride, qscale = 2, 1.24
                    else:
                        stride, qscale = 2, 1.16
                    p2, n2, u2, c2, i2 = decimate_leaf_quads(pos, norm, uv, col, indices, stride, qscale)
                else:
                    tubes = 10 if fname.startswith("pine") else (14 if fname.startswith("tree") else 10)
                    p2, n2, u2, c2, i2 = filter_top_branch_tubes(pos, norm, uv, col, indices, tubes)
            elif category == "vehicles":
                tri_n = len(indices) // 3
                if tri_n > 650:
                    p2, n2, u2, c2, i2 = spatial_cluster_decimate(pos, norm, uv, col, indices, 34)
                else:
                    p2, n2, u2, c2, i2 = pos, norm, uv, col, indices
            else:
                tri_n = len(indices) // 3
                if fname == "lantern.glb":
                    res = 38 if tri_n > 15000 else 44
                    p2, n2, u2, c2, i2 = spatial_cluster_decimate(pos, norm, uv, col, indices, res)
                else:
                    p2, n2, u2, c2, i2 = pos, norm, uv, col, indices

            new_attrs = {"POSITION": add_vec_acc(p2, "VEC3")}
            if n2:
                new_attrs["NORMAL"] = add_vec_acc(n2, "VEC3")
            if u2:
                new_attrs["TEXCOORD_0"] = add_vec_acc(u2, "VEC2")
            if c2:
                c_atype = "VEC4" if len(c2[0]) == 4 else "VEC3"
                new_attrs["COLOR_0"] = add_vec_acc(c2, c_atype)
            prim["attributes"] = new_attrs
            prim["indices"] = add_idx_acc(i2)
            new_tris += len(i2) // 3

    gltf["bufferViews"] = new_bvs
    gltf["accessors"] = new_accs
    gltf["buffers"] = [{"byteLength": len(new_bin)}]
    write_glb(dst_path, gltf, new_bin)
    src_kb = os.path.getsize(src_path) / 1024.0
    dst_kb = os.path.getsize(dst_path) / 1024.0
    print(f"{fname:26s} | {src_kb:7.1f} KB -> {dst_kb:6.1f} KB | tris: {orig_tris:6d} -> {new_tris:5d}")


def main():
    os.makedirs(DST_ROOT, exist_ok=True)
    print("=== trees ===")
    src_dir = os.path.join(SRC_ROOT, "trees")
    dst_dir = os.path.join(DST_ROOT, "trees")
    for fn in sorted(os.listdir(src_dir)):
        if fn.endswith(".glb"):
            pack_glb_model(os.path.join(src_dir, fn), os.path.join(dst_dir, fn), "trees")
    print("=== items (untextured high-poly lantern only) ===")
    pack_glb_model(os.path.join(SRC_ROOT, "items", "lantern.glb"), os.path.join(DST_ROOT, "items", "lantern.glb"), "items")


if __name__ == "__main__":
    main()
