// Bố cục đồ thị kiểu lực đẩy–kéo (Fruchterman–Reingold), tự viết, không phụ thuộc thư viện.
// Hai nút đẩy nhau, nút có liên kết kéo nhau lại; nhiệt độ giảm dần để bố cục ổn định.
// Kết quả xác định (không dùng số ngẫu nhiên) nên cùng dữ liệu luôn ra cùng bố cục.

export interface Point {
  x: number;
  y: number;
}

export interface LayoutOptions {
  width?: number;
  height?: number;
  iterations?: number;
  /**
   * Nút đã có chỗ (QD-59: vị trí đã lưu trên Bản đồ): đứng yên, chỉ xếp các nút còn lại quanh chúng. Nút mới có hàng xóm
   * đã có chỗ thì bắt đầu cạnh hàng xóm; không có thì bắt đầu ở mép vùng các nút cũ (chỗ trống). Nút mới chỉ đi trong vùng
   * bao các nút cũ nới thêm một khoảng, nên không bay ra xa.
   */
  fixed?: Map<string, Point>;
}

/** Góc vàng (radian): rải các điểm quanh vòng tròn đều mà không cần số ngẫu nhiên. */
const GOLDEN = 2.399963229728653;

export function forceLayout(
  ids: string[],
  edges: { from: string; to: string }[],
  opts: LayoutOptions = {},
): Map<string, Point> {
  const optsW = opts.width ?? 1000;
  const optsH = opts.height ?? 700;
  const iterations = opts.iterations ?? (ids.length > 250 ? 150 : 260);
  const n = ids.length;
  const out = new Map<string, Point>();
  if (n === 0) return out;
  const fixedMap = opts.fixed;
  const fixedIds = fixedMap ? ids.filter((id) => fixedMap.has(id)) : [];
  const incremental = fixedIds.length > 0;
  if (incremental && fixedIds.length === n) {
    for (const id of ids) out.set(id, { ...fixedMap!.get(id)! });
    return out;
  }
  if (!incremental && n === 1) {
    out.set(ids[0], { x: optsW / 2, y: optsH / 2 });
    return out;
  }

  const index = new Map(ids.map((id, i) => [id, i]));
  const px = new Float64Array(n);
  const py = new Float64Array(n);
  const isFixed = new Uint8Array(n);

  const links: [number, number][] = [];
  for (const e of edges) {
    const a = index.get(e.from);
    const b = index.get(e.to);
    if (a !== undefined && b !== undefined && a !== b) links.push([a, b]);
  }

  const baseW = opts.width ?? 1000;
  const baseH = opts.height ?? 700;
  // Đảm bảo không gian ảo luôn đủ rộng cho các khối thẻ 224×108px không bị chèn ép
  const minArea = Math.max(baseW * baseH, n * 310 * 190);
  const scale = Math.max(1, Math.sqrt(minArea / Math.max(1, baseW * baseH)));
  const width = Math.round(baseW * scale);
  const height = Math.round(baseH * scale);
  const pad = 130;
  const area = width * height;
  const k = Math.max(270, Math.sqrt(area / n) * 0.85);
  const reach = k * 3;

  // Vùng giữ nút và tâm hút: cả khung khi xếp từ đầu; vùng bao các nút cũ (nới thêm) khi chỉ xếp nút mới
  let minX = pad;
  let minY = pad;
  let maxX = width - pad;
  let maxY = height - pad;
  let cx = width / 2;
  let cy = height / 2;

  if (!incremental) {
    // Khởi tạo trên vòng tròn, lệch nhẹ theo chỉ số để tránh trùng điểm
    for (let i = 0; i < n; i++) {
      const angle = (2 * Math.PI * i) / n;
      const r = Math.min(width, height) * 0.35 * (0.6 + 0.4 * ((i * 7) % 10) / 10);
      px[i] = width / 2 + r * Math.cos(angle);
      py[i] = height / 2 + r * Math.sin(angle);
    }
  } else {
    let a = Infinity;
    let b = Infinity;
    let c = -Infinity;
    let d = -Infinity;
    const placed = new Uint8Array(n);
    for (const id of fixedIds) {
      const i = index.get(id)!;
      const p = fixedMap!.get(id)!;
      px[i] = p.x;
      py[i] = p.y;
      isFixed[i] = 1;
      placed[i] = 1;
      a = Math.min(a, p.x);
      b = Math.min(b, p.y);
      c = Math.max(c, p.x);
      d = Math.max(d, p.y);
    }
    const margin = Math.max(280, 0.3 * Math.max(c - a, d - b));
    minX = a - margin;
    minY = b - margin;
    maxX = c + margin;
    maxY = d + margin;
    cx = (a + c) / 2;
    cy = (b + d) / 2;
    const ring = Math.max(c - a, d - b) / 2 + margin * 0.6;
    let onRing = 0;
    for (let i = 0; i < n; i++) {
      if (placed[i]) continue;
      // Cạnh các hàng xóm đã có chỗ; chưa nối với ai thì ra mép vùng các nút cũ
      let sx = 0;
      let sy = 0;
      let cnt = 0;
      for (const [u, v] of links) {
        const o = u === i ? v : v === i ? u : -1;
        if (o >= 0 && placed[o]) {
          sx += px[o];
          sy += py[o];
          cnt++;
        }
      }
      if (cnt > 0) {
        px[i] = sx / cnt + Math.cos(GOLDEN * i) * k * 0.6;
        py[i] = sy / cnt + Math.sin(GOLDEN * i) * k * 0.6;
      } else {
        px[i] = cx + Math.cos(GOLDEN * onRing) * ring;
        py[i] = cy + Math.sin(GOLDEN * onRing) * ring;
        onRing++;
      }
      placed[i] = 1;
    }
  }

  let temp = incremental ? Math.max(k, 40) : width / 8;
  const cool = temp / (iterations + 1);
  const dx = new Float64Array(n);
  const dy = new Float64Array(n);

  for (let it = 0; it < iterations; it++) {
    dx.fill(0);
    dy.fill(0);

    // Lực đẩy giữa mọi cặp nút
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let vx = px[i] - px[j];
        let vy = py[i] - py[j];
        let d2 = vx * vx + vy * vy;
        if (d2 < 0.01) {
          vx = (i - j) * 0.1;
          vy = 0.1;
          d2 = vx * vx + vy * vy;
        }
        const d = Math.sqrt(d2);
        if (d > reach) continue; // lực đẩy chỉ có tầm gần: các cụm rời nhau không bị đẩy ra tận biên
        const f = (k * k) / d; // lực đẩy
        const fx = (vx / d) * f;
        const fy = (vy / d) * f;
        dx[i] += fx;
        dy[i] += fy;
        dx[j] -= fx;
        dy[j] -= fy;
      }
    }

    // Lực kéo dọc theo liên kết
    for (const [a, b] of links) {
      const vx = px[a] - px[b];
      const vy = py[a] - py[b];
      const d = Math.sqrt(vx * vx + vy * vy) || 0.01;
      const f = (d * d) / k;
      const fx = (vx / d) * f;
      const fy = (vy / d) * f;
      dx[a] -= fx;
      dy[a] -= fy;
      dx[b] += fx;
      dy[b] += fy;
    }

    // Trọng lực về tâm để các cụm không nối với nhau (nhiều thành phần liên thông) không đẩy nhau trôi xa
    for (let i = 0; i < n; i++) {
      dx[i] += (cx - px[i]) * 0.06;
      dy[i] += (cy - py[i]) * 0.06;
    }

    // Di chuyển, giới hạn bởi nhiệt độ; nút đã có chỗ đứng yên
    for (let i = 0; i < n; i++) {
      if (isFixed[i]) continue;
      const d = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 0.01;
      const step = Math.min(d, temp);
      px[i] += (dx[i] / d) * step;
      py[i] += (dy[i] / d) * step;
      // Giữ nút trong khung (như bản gốc của Fruchterman–Reingold)
      px[i] = Math.min(maxX, Math.max(minX, px[i]));
      py[i] = Math.min(maxY, Math.max(minY, py[i]));
    }
    temp -= cool;
  }

  // Tách va chạm hình chữ nhật cho Bảng thẻ (224×108px + khoảng thở): thẻ có vị trí đã lưu (`isFixed`) luôn đứng yên tuyệt đối
  const MIN_DX = 262;
  const MIN_DY = 142;
  for (let pass = 0; pass < 24; pass++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (isFixed[i] && isFixed[j]) continue;
        let rx = px[i] - px[j];
        let ry = py[i] - py[j];
        if (Math.abs(rx) >= MIN_DX || Math.abs(ry) >= MIN_DY) continue;
        if (Math.abs(rx) < 0.01 && Math.abs(ry) < 0.01) {
          rx = (i - j) * 1.5;
          ry = 1;
        }
        const ox = MIN_DX - Math.abs(rx);
        const oy = MIN_DY - Math.abs(ry);
        moved = true;
        // Đẩy theo trục có tỷ lệ chồng lấn nhỏ hơn để bố cục tự nhiên nhất
        if (ox / MIN_DX <= oy / MIN_DY) {
          const dir = rx >= 0 ? 1 : -1;
          if (isFixed[i]) px[j] -= dir * ox;
          else if (isFixed[j]) px[i] += dir * ox;
          else {
            px[i] += dir * (ox * 0.5);
            px[j] -= dir * (ox * 0.5);
          }
        } else {
          const dir = ry >= 0 ? 1 : -1;
          if (isFixed[i]) py[j] -= dir * oy;
          else if (isFixed[j]) py[i] += dir * oy;
          else {
            py[i] += dir * (oy * 0.5);
            py[j] -= dir * (oy * 0.5);
          }
        }
      }
    }
    if (!moved) break;
  }

  for (let i = 0; i < n; i++) out.set(ids[i], { x: px[i], y: py[i] });
  return out;
}

/** Các nút trong phạm vi `depth` bước quanh `focusId` (coi liên kết là vô hướng). */
export function neighborhood(
  focusId: string,
  edges: { from: string; to: string }[],
  depth: number,
): Set<string> {
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    (adj.get(e.from) ?? adj.set(e.from, []).get(e.from)!).push(e.to);
    (adj.get(e.to) ?? adj.set(e.to, []).get(e.to)!).push(e.from);
  }
  const seen = new Set([focusId]);
  let frontier = [focusId];
  for (let d = 0; d < depth; d++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const nb of adj.get(id) ?? []) {
        if (!seen.has(nb)) {
          seen.add(nb);
          next.push(nb);
        }
      }
    }
    frontier = next;
  }
  return seen;
}
