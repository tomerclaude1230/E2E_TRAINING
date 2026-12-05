/*
 * E2E QA // ACO & AI FABRIC STUDY HUB — app.js
 * Renders tabs and panels from SITE (data.js), handles tab switching,
 * hash routing, search, checklist and notes persistence (localStorage "e2eqa:").
 * DIAGRAMS holds the inline SVG strings, keyed by diagramId.
 */
"use strict";

/* =========================================================
   Small utilities
   ========================================================= */
const PREFIX = "e2eqa:";

const store = {
  get(key) { try { return window.localStorage.getItem(PREFIX + key); } catch (e) { return null; } },
  set(key, val) { try { window.localStorage.setItem(PREFIX + key, val); return true; } catch (e) { return false; } },
  remove(key) { try { window.localStorage.removeItem(PREFIX + key); } catch (e) { /* storage unavailable */ } }
};

const esc = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of [].concat(children)) {
    if (c === null || c === undefined) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

/* "[verify]" marker -> "verify with DEV team" tag */
const VERIFY = "[verify]";
function richText(parent, str) {
  const s = String(str);
  if (s.includes(VERIFY)) {
    parent.append(s.replace(VERIFY, "").trim());
    parent.append(el("span", { class: "verify", text: "verify with DEV team" }));
  } else {
    parent.append(s);
  }
  return parent;
}

/* ---------- colour helpers (WCAG contrast) ---------- */
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function luminance([r, g, b]) {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
/* Lighten an accent toward white until it reaches 4.5:1 on the panel colour. */
function readable(hex, bg = "#0f1729") {
  const base = hexToRgb(hex);
  const bgRgb = hexToRgb(bg);
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const mixed = base.map((c) => Math.round(c + (255 - c) * t));
    if (contrast(mixed, bgRgb) >= 4.6) return `rgb(${mixed.join(", ")})`;
  }
  return "#ffffff";
}
function applyAccent(node, hex) {
  node.style.setProperty("--accent", hex);
  node.style.setProperty("--accent-rgb", hexToRgb(hex).join(", "));
  node.style.setProperty("--accent-text", readable(hex));
}

/* ---------- code block highlighting (placeholders + comments) ---------- */
function highlightCode(code) {
  return code.split("\n").map((line) => {
    const m = line.match(/(^|\s)(#|--)\s/);
    let codePart = line;
    let comment = "";
    if (m) {
      const idx = m.index + m[1].length;
      codePart = line.slice(0, idx);
      comment = line.slice(idx);
    }
    const ph = (s) => esc(s).replace(/&lt;([\w.\/@:-]+)&gt;/g, '<span class="ph">&lt;$1&gt;</span>');
    return ph(codePart) + (comment ? `<span class="cm">${ph(comment)}</span>` : "");
  }).join("\n");
}

/* =========================================================
   DIAGRAMS — inline SVG strings keyed by diagramId
   Colours come from CSS classes using the panel's --accent.
   ========================================================= */
const DIAGRAMS = (() => {
  const D = {};

  /* Builder bound to one diagram id (unique marker / title ids). */
  function mk(id) {
    const A = `url(#${id}-ah)`;
    const M = `url(#${id}-am)`;
    const api = {
      text(x, y, s, cls = "t", anchor = "middle") {
        return `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`;
      },
      tag(x, y, s, cls = "ta", anchor = "middle") {
        const w = String(s).length * 7.2 + 12;
        const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w + 6 : x - 6;
        return `<rect x="${x0}" y="${y - 13}" width="${w}" height="19" rx="4" class="tagbg"/>` + api.text(x, y, s, cls, anchor);
      },
      box(x, y, w, h, label, sub, cls = "bx") {
        const subs = sub ? [].concat(sub) : [];
        const cx = x + w / 2;
        const total = 16 + subs.length * 15;
        let ty = y + h / 2 - total / 2 + 12;
        let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="${cls}"/>`;
        out += api.text(cx, ty, label, "t");
        subs.forEach((s) => { ty += 15; out += api.text(cx, ty + 1, s, "ts"); });
        return out;
      },
      line(x1, y1, x2, y2, cls = "ln", end = true, start = false, muted = false) {
        const mk = muted ? M : A;
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"${end ? ` marker-end="${mk}"` : ""}${start ? ` marker-start="${mk}"` : ""}/>`;
      },
      path(d, cls = "ln", end = true, start = false, muted = false) {
        const mk = muted ? M : A;
        return `<path d="${d}" class="${cls}"${end ? ` marker-end="${mk}"` : ""}${start ? ` marker-start="${mk}"` : ""}/>`;
      },
      svg(w, h, title, body) {
        return `<svg xmlns="http://www.w3.org/2000/svg" class="dg" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="${id}-t">` +
          `<title id="${id}-t">${esc(title)}</title>` +
          `<defs>` +
          `<marker id="${id}-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="af"/></marker>` +
          `<marker id="${id}-am" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="mf"/></marker>` +
          `</defs>` +
          `<rect x="0" y="0" width="${w}" height="${h}" rx="10" class="bg"/>` +
          body + `</svg>`;
      }
    };
    return api;
  }

  /* ---------- pytest: test pyramid ---------- */
  {
    const d = mk("pytest-pyramid");
    let b = "";
    b += `<polygon points="133,210 467,210 550,300 50,300" class="lv1"/>`;
    b += `<polygon points="217,120 383,120 467,210 133,210" class="lv2"/>`;
    b += `<polygon points="300,30 383,120 217,120" class="lv3"/>`;
    b += d.text(300, 100, "E2E");
    b += d.text(300, 162, "COMPONENT / API");
    b += d.text(300, 180, "API + DB in containers", "ts");
    b += d.text(300, 252, "UNIT");
    b += d.text(300, 270, "functions, fixtures, mocks", "ts");
    b += d.line(352, 75, 568, 75, "lnm", false);
    b += d.line(436, 165, 568, 165, "lnm", false);
    b += d.line(518, 255, 568, 255, "lnm", false);
    b += d.text(578, 72, "FEW · SLOW · REAL", "ta", "start");
    b += d.text(578, 90, "UI → ACO → DB → fabric", "ts", "start");
    b += d.text(578, 162, "SOME · MEDIUM", "ta", "start");
    b += d.text(578, 180, "API, DB, mock services", "ts", "start");
    b += d.text(578, 252, "MANY · FAST", "ta", "start");
    b += d.text(578, 270, "run on every commit", "ts", "start");
    b += d.text(300, 322, "pytest runs every level · markers select the level (-m smoke / -m fabric)", "ts");
    D["pytest-pyramid"] = d.svg(760, 334, "Test pyramid: unit, component/API and E2E tests", b);
  }

  /* ---------- Playwright UI flow ---------- */
  {
    const d = mk("playwright-flow");
    let b = "";
    b += d.box(20, 50, 150, 70, "PYTEST TEST", ["@pytest.mark.ui", "fixture: page"], "bxf");
    b += d.box(205, 50, 150, 70, "BROWSER CONTEXT", ["isolated session", "storage state"]);
    b += d.box(390, 50, 150, 70, "WEB UI", ["locators · actions", "auto-waiting"]);
    b += d.box(575, 50, 165, 70, "EXPECT", ["assert visible", "retries until timeout"]);
    b += d.line(170, 85, 203, 85);
    b += d.line(355, 85, 388, 85);
    b += d.line(540, 85, 573, 85);
    b += d.path("M655,120 L655,165 L95,165 L95,122", "ln lnd", true);
    b += d.tag(296, 186, "then pytest checks API · DB · fabric state", "tl");
    b += d.box(205, 214, 150, 56, "TRACE", "on failure", "bxm");
    b += d.box(390, 214, 150, 56, "SCREENSHOT", "on failure", "bxm");
    b += d.line(465, 120, 465, 212, "lnm", false);
    b += d.text(380, 296, "evidence kept for every failed UI step", "ts");
    D["playwright-flow"] = d.svg(760, 310, "Playwright UI test flow: pytest test, browser context, web UI, expect assertions, trace and screenshot evidence", b);
  }

  /* ---------- Docker & Testcontainers ---------- */
  {
    const d = mk("docker-network");
    let b = "";
    b += `<rect x="15" y="15" width="690" height="350" rx="10" class="bxm"/>`;
    b += d.text(35, 40, "HOST · laptop or CI runner", "ta", "start");
    b += `<rect x="35" y="58" width="650" height="212" rx="10" class="bxd"/>`;
    b += d.text(55, 80, "docker network: <test-net>", "ts", "start");
    b += d.path("M150,105 L150,94 L570,94 L570,105", "ln", true);
    b += d.text(360, 89, "http://mock-api", "ts");
    b += d.box(65, 105, 170, 84, "APP UNDER TEST", "<app-image>:<tag>");
    b += d.box(275, 105, 170, 84, "POSTGRESQL", "postgres:<version>", "bxf");
    b += d.box(485, 105, 170, 84, "MOCK API", "<mock-image>:<tag>");
    b += d.line(237, 160, 273, 160, "ln", true, true);
    b += d.text(255, 151, "5432", "ts");
    b += d.line(360, 189, 360, 212, "lnm", false);
    b += d.box(290, 212, 140, 42, "VOLUME", "pgdata", "bxm");
    b += d.box(35, 292, 650, 58, "PYTEST + TESTCONTAINERS", "start containers → run tests → remove containers", "bxf");
    b += d.line(160, 292, 160, 272, "ln", true);
    b += d.line(560, 292, 560, 272, "ln", true);
    D["docker-network"] = d.svg(720, 380, "Docker host with app, PostgreSQL and mock API containers on one Docker network", b);
  }

  /* ---------- REST API: sequence ---------- */
  {
    const d = mk("rest-sequence");
    let b = "";
    const xs = [110, 360, 610];
    b += d.box(30, 20, 160, 48, "CLIENT", "pytest / UI");
    b += d.box(280, 20, 160, 48, "ACO API", "REST · JSON", "bxf");
    b += d.box(530, 20, 160, 48, "DATABASE", "PostgreSQL");
    xs.forEach((x) => { b += d.line(x, 68, x, 360, "lnm lnd", false); });
    const msg = (y, from, to, label, ret) => {
      const x1 = xs[from], x2 = xs[to];
      const off = x2 > x1 ? -3 : 3;
      return d.line(x1, y, x2 + off, y, ret ? "ln lnd" : "ln", true) + d.tag((x1 + x2) / 2, y - 8, label, "tl");
    };
    b += msg(108, 0, 1, "POST /api/<resource> + token");
    b += msg(153, 1, 2, "INSERT row (transaction)");
    b += msg(196, 2, 1, "COMMIT ok · id", true);
    b += msg(241, 1, 0, "201 Created {id, state}", true);
    b += msg(290, 0, 1, "GET /api/<resource>/<id>");
    b += msg(335, 1, 0, "200 OK → check JSON schema", true);
    D["rest-sequence"] = d.svg(720, 375, "REST request and response sequence between client, API and database", b);
  }

  /* ---------- PostgreSQL: practice ER diagram ---------- */
  {
    const d = mk("postgres-er");
    let b = "";
    const rowY = (y, i) => y + 30 + 19 + 22 * i;
    const table = (x, y, w, name, rows) => {
      const h = 30 + rows.length * 22 + 12;
      let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="bx"/>`;
      o += `<path d="M${x},${y + 30} L${x + w},${y + 30}" class="lnm"/>`;
      o += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="29" rx="7" class="hdr"/>`;
      o += d.text(x + w / 2, y + 20, name, "t");
      rows.forEach(([col, key], i) => {
        o += d.text(x + 14, rowY(y, i), col, "tl", "start");
        if (key) o += d.text(x + w - 14, rowY(y, i), key, "ta", "end");
      });
      return o;
    };
    b += table(30, 30, 200, "blueprints", [["id", "PK"], ["name"], ["revision"], ["created_at"], ["updated_at"]]);
    b += table(280, 30, 200, "devices", [["id", "PK"], ["blueprint_id", "FK"], ["serial"], ["role"], ["status"], ["updated_at"]]);
    b += table(530, 30, 200, "events", [["id", "PK"], ["device_id", "FK"], ["action"], ["created_at"]]);
    const fk1 = rowY(30, 1) - 4, pk = rowY(30, 0) - 4;
    b += d.path(`M280,${fk1} L255,${fk1} L255,${pk} L232,${pk}`, "ln", true);
    b += d.path(`M530,${fk1} L505,${fk1} L505,${pk} L482,${pk}`, "ln", true);
    b += d.text(380, 262, "Practice schema only · real ACO tables differ (verify with DEV team)", "ta");
    b += d.text(380, 292, "SELECT … FROM devices WHERE id = <id> AND updated_at >= <action-time>;", "tl");
    D["postgres-er"] = d.svg(760, 315, "Example database schema with primary and foreign keys", b);
  }

  /* ---------- gNMI ---------- */
  {
    const d = mk("gnmi");
    let b = "";
    b += d.box(20, 100, 170, 118, "gNMI CLIENT", ["pygnmi · gnmic", "collector"], "bxf");
    b += d.box(530, 100, 170, 118, "NETWORK DEVICE", ["gNMI server", "YANG / OpenConfig"]);
    b += `<rect x="210" y="70" width="300" height="178" rx="10" class="bxd"/>`;
    b += d.text(360, 92, "gRPC · HTTP/2 · TLS", "ta");
    const rows = [["Capabilities", 0], ["Get (paths) → values", 0], ["Set (update / replace / delete)", 0], ["Subscribe ONCE | POLL | STREAM", 1]];
    rows.forEach(([label, stream], i) => {
      const y = 126 + i * 30;
      b += d.line(192, y, 527, y, stream ? "ln lnb" : "ln", true, true);
      b += d.tag(360, y - 6, label, "tl");
    });
    b += d.text(360, 270, "responses and stream updates return on the same channel", "ts");
    b += d.text(360, 300, "path: /interfaces/interface[name=<if>]/state/counters", "tl");
    D["gnmi"] = d.svg(720, 320, "gNMI client and device connected over gRPC with Capabilities, Get, Set and Subscribe", b);
  }

  /* ---------- Linux: layered stack + tools ---------- */
  {
    const d = mk("linux-stack");
    let b = "";
    const layers = [
      ["APPLICATION", "service · process", ["ps · top · systemctl", "journalctl · /var/log"]],
      ["SOCKET", "TCP / UDP port", ["ss -tlnp · lsof -i", "curl · nc"]],
      ["KERNEL NETWORK STACK", "IP · routing · netfilter", ["ip addr · ip route", "ping · tcpdump"]],
      ["NIC", "driver · queues · wire", ["ethtool -S · ip -s link", "tcpdump -i <if> → Wireshark"]]
    ];
    layers.forEach(([name, sub, tools], i) => {
      const y = 20 + i * 76;
      b += d.box(30, y, 300, 58, name, sub, i === 2 ? "bxf" : "bx");
      b += d.line(330, y + 29, 388, y + 29, "lnm lnd", false);
      b += `<rect x="390" y="${y}" width="310" height="58" rx="8" class="bxm"/>`;
      b += d.text(545, y + 25, tools[0], "tl");
      b += d.text(545, y + 44, tools[1], "tl");
      if (i < layers.length - 1) b += d.line(180, y + 58, 180, y + 74, "ln", true, true);
    });
    b += d.text(180, 344, "LAYER", "ts");
    b += d.text(545, 344, "TOOLS THAT INSPECT IT", "ts");
    D["linux-stack"] = d.svg(720, 356, "Linux layers from application to NIC with the inspection tools for each layer", b);
  }

  /* ---------- BGP: neighbor FSM ---------- */
  {
    const d = mk("bgp-fsm");
    let b = "";
    b += d.box(30, 15, 190, 50, "PEER A", "AS <asn-a>");
    b += d.box(500, 15, 190, 50, "PEER B", "AS <asn-b>");
    b += d.line(222, 40, 498, 40, "ln", true, true);
    b += d.tag(360, 34, "TCP 179 session", "ta");
    b += d.box(30, 110, 170, 50, "IDLE", "start / reset");
    b += d.box(275, 110, 170, 50, "CONNECT", "TCP handshake");
    b += d.box(520, 110, 170, 50, "ACTIVE", "retry TCP");
    b += d.box(520, 250, 170, 50, "OPENSENT", "OPEN sent");
    b += d.box(275, 250, 170, 50, "OPENCONFIRM", "wait KEEPALIVE");
    b += d.box(30, 250, 170, 50, "ESTABLISHED", "routes exchanged", "bxf");
    b += d.line(200, 135, 273, 135);
    b += d.text(237, 127, "start", "ts");
    b += d.line(445, 135, 518, 135);
    b += d.text(482, 127, "TCP fail", "ts");
    b += d.line(430, 160, 545, 248);
    b += d.text(468, 222, "TCP up", "ts", "end");
    b += d.line(605, 160, 605, 248);
    b += d.text(615, 208, "TCP up", "ts", "start");
    b += d.line(520, 275, 447, 275);
    b += d.text(482, 267, "OPEN ok", "ts");
    b += d.line(275, 275, 202, 275);
    b += d.text(238, 267, "KEEPALIVE", "ts");
    b += d.line(115, 250, 115, 162, "lnm lnd", true, false, true);
    b += d.text(125, 210, "any error → Idle", "ts", "start");
    b += d.text(360, 345, "Healthy session: Established, and uptime keeps growing", "tl");
    D["bgp-fsm"] = d.svg(720, 365, "BGP neighbor state machine from Idle to Established", b);
  }

  /* ---------- EVPN ---------- */
  {
    const d = mk("evpn");
    let b = "";
    const spines = [[190, 275], [400, 485]];
    const leaves = [[30, 120], [290, 380], [550, 640]];
    leaves.forEach(([, lc]) => spines.forEach(([, sc]) => { b += d.line(lc, 205, sc, 79, "lnm", false); }));
    b += d.line(120, 263, 120, 320, "lnm", false);
    b += d.line(640, 263, 640, 320, "lnm", false);
    b += d.line(120, 205, 273, 80, "ln lnb", true);
    b += d.line(275, 79, 637, 204, "ln lnb lnd", true);
    b += d.line(640, 205, 487, 80, "ln lnb", true);
    b += d.box(190, 25, 170, 54, "SPINE 1", "BGP EVPN peer");
    b += d.box(400, 25, 170, 54, "SPINE 2", "BGP EVPN peer");
    leaves.forEach(([x], i) => { b += d.box(x, 205, 180, 58, `LEAF ${i + 1} · VTEP`, `<vtep-${i + 1}>`, "bxf"); });
    b += d.box(45, 320, 150, 52, "HOST A", "<mac-a> · <ip-a>", "bxm");
    b += d.box(565, 320, 150, 52, "HOST B", "tenant <vrf-a>", "bxm");
    b += d.tag(28, 126, "① TYPE 2", "ta", "start");
    b += d.tag(28, 148, "MAC/IP host A", "tl", "start");
    b += d.tag(452, 166, "② reflected to every VTEP", "tl");
    b += d.tag(652, 120, "③ TYPE 5", "ta", "start");
    b += d.tag(652, 142, "prefix in VRF", "tl", "start");
    b += d.tag(380, 300, "TYPE 3: every VTEP joins the VNI flood list", "tl");
    D["evpn"] = d.svg(760, 390, "EVPN: leaves exchange Type 2 and Type 5 routes through BGP spines", b);
  }

  /* ---------- VXLAN packet ---------- */
  {
    const d = mk("vxlan-packet");
    let b = "";
    const segs = [
      [20, 110, "OUTER ETH", "14 B", "bx"],
      [130, 110, "OUTER IPv4", "20 B", "bx"],
      [240, 110, "UDP", "8 B · dst 4789", "bx"],
      [350, 120, "VXLAN", "8 B · VNI", "bxf"],
      [470, 270, "INNER ETHERNET FRAME", "original tenant frame", "bxm"]
    ];
    segs.forEach(([x, w, l, s, c]) => { b += d.box(x + 2, 92, w - 4, 72, l, s, c); });
    b += d.path("M22,80 L22,72 L466,72 L466,80", "ln", false);
    b += d.text(244, 62, "ADDED BY THE VTEP (encapsulation)", "ta");
    b += d.path("M472,80 L472,72 L738,72 L738,80", "lnm", false);
    b += d.text(605, 62, "TENANT DATA", "ts");
    b += d.path("M22,178 L22,186 L466,186 L466,178", "ln", false);
    b += d.text(244, 206, "50 bytes overhead (IPv4 underlay)", "ta");
    b += d.path("M472,178 L472,186 L738,186 L738,178", "lnm", false);
    b += d.text(605, 206, "1500 B payload + 14 B header", "ts");
    b += d.text(380, 252, "VNI = 24-bit tenant ID · underlay MTU ≥ 1550 (typically 9216)", "tl");
    D["vxlan-packet"] = d.svg(760, 275, "VXLAN packet layers: outer Ethernet, IP, UDP 4789, VXLAN header with VNI, inner frame", b);
  }

  /* ---------- Clos ---------- */
  {
    const d = mk("clos");
    let b = "";
    const spineX = [110, 310, 510];
    const leafX = [30, 215, 400, 585];
    leafX.forEach((lx) => spineX.forEach((sx) => { b += d.line(lx + 70, 180, sx + 70, 76, "ln lnt", false); }));
    leafX.forEach((lx) => {
      const c = lx + 70;
      b += d.line(c, 226, c - 36, 285, "lnm", false);
      b += d.line(c, 226, c + 36, 285, "lnm", false);
      b += d.box(c - 66, 285, 60, 34, "SRV", null, "bxm");
      b += d.box(c + 6, 285, 60, 34, "SRV", null, "bxm");
    });
    spineX.forEach((x, i) => { b += d.box(x, 30, 140, 46, `SPINE ${i + 1}`, null, "bxf"); });
    leafX.forEach((x, i) => { b += d.box(x, 180, 140, 46, `LEAF ${i + 1}`); });
    b += d.text(20, 20, "SPINE TIER", "ts", "start");
    b += d.text(20, 170, "LEAF TIER", "ts", "start");
    b += d.text(20, 275, "SERVERS / GPUs", "ts", "start");
    b += d.text(380, 350, "Full mesh leaf ↔ spine · no leaf-to-leaf links · 3 ECMP paths · lose 1 spine = −33% uplink", "tl");
    /* CE attachment models: four mini-sketches under the fabric */
    b += `<line x1="20" y1="372" x2="740" y2="372" class="lnm"/>`;
    b += d.text(380, 394, "CE ATTACHMENT MODELS · EVPN MULTIHOMING", "ta");
    const attach = (x, title, leafX, links, note) => {
      let o = `<rect x="${x}" y="405" width="170" height="140" rx="8" class="bxm"/>`;
      o += d.text(x + 85, 423, title, "ta");
      leafX.forEach((lx) => { o += d.box(lx, 440, 60, 26, "LEAF"); });
      o += d.box(x + 55, 486, 60, 26, "CE", null, "bxf");
      links.forEach(([fx, tx, cls]) => { o += d.line(fx, 466, tx, 486, cls, false); });
      o += d.text(x + 85, 532, note, "ts");
      return o;
    };
    /* leaf boxes are 60 wide; CE box is centred at x+85. Link endpoints are absolute x. */
    b += attach(20, "SINGLE CE → 1 LEAF", [75], [[105, 105, "ln"]], "ESI: no · 1 link");
    b += attach(205, "PORT-CHANNEL → 1 LEAF", [260], [[283, 285, "ln lnb"], [297, 295, "ln lnb"]], "ESI: no · 2 links");
    b += attach(390, "DUAL-HOMED A/A", [405, 485], [[435, 470, "ln"], [515, 480, "ln"]], "ESI: yes · 2 active");
    b += attach(575, "DUAL-HOMED PA", [590, 670], [[620, 655, "ln"], [700, 665, "lnm lnd"]], "ESI: yes · 1 active");
    D["clos"] = d.svg(760, 560, "Clos leaf-spine topology with 3 spines, 4 leaves and servers, plus CE attachment models", b);
  }

  /* ---------- Lossless RDMA ---------- */
  {
    const d = mk("rdma");
    let b = "";
    b += d.line(150, 192, 193, 192);
    b += d.line(290, 170, 345, 102);
    b += d.line(415, 102, 470, 170);
    b += d.line(565, 192, 608, 192);
    b += d.box(20, 170, 130, 64, "HOST A", "sender · RNIC");
    b += d.box(195, 170, 120, 64, "LEAF 1", "ingress");
    b += d.box(320, 40, 120, 62, "SPINE", "ECMP");
    b += d.box(445, 170, 120, 64, "LEAF 2", "① queue fills", "bxf");
    b += d.box(610, 170, 130, 64, "HOST B", "receiver · RNIC");
    b += d.text(20, 40, "→ RoCEv2 data (UDP 4791)", "ta", "start");
    b += d.text(740, 40, "lossless class: DSCP <n> → queue <q>", "ts", "end");
    b += d.tag(505, 256, "② ECN CE mark", "ta");
    b += d.path("M675,236 L675,318 L85,318 L85,238", "ln lnd", true);
    b += d.tag(380, 342, "③ CNP back to sender → DCQCN lowers its rate", "tl");
    b += d.line(193, 220, 152, 220, "ln lnw", true);
    b += d.tag(172, 262, "④ PFC pause (per priority)", "tw");
    D["rdma"] = d.svg(760, 360, "Lossless RDMA: ECN mark at a switch, CNP back to sender, PFC pause", b);
  }

  /* ---------- NCCL ring all-reduce ---------- */
  {
    const d = mk("nccl-ring");
    let b = "";
    const cx = 230, cy = 200, r = 130;
    b += `<circle cx="${cx}" cy="${cy}" r="${r}" class="lnm lnd"/>`;
    const pt = (deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)].map((v) => v.toFixed(1));
    for (let k = 0; k < 4; k++) {
      const [x1, y1] = pt(-65 + 90 * k);
      const [x2, y2] = pt(-25 + 90 * k);
      b += d.path(`M${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2}`, "ln lnb", true);
    }
    const pos = [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]];
    pos.forEach(([x, y], i) => { b += d.box(x - 45, y - 21, 90, 42, `GPU ${i}`, null, "bxf"); });
    b += d.text(cx, cy - 4, "NCCL / RCCL", "t");
    b += d.text(cx, cy + 14, "ring all-reduce", "ts");
    const lines = [
      ["RING ALL-REDUCE · 4 GPUs", "ta"],
      ["1. Split data into 4 chunks", "tl"],
      ["2. Reduce-scatter: 3 steps, send + add", "tl"],
      ["3. All-gather: 3 steps, share results", "tl"],
      ["4. Every GPU holds the full sum", "tl"],
      ["", "tl"],
      ["busbw = algbw × 2(n−1)/n", "ta"],
      ["n = 4 → busbw = 1.5 × algbw", "tl"]
    ];
    lines.forEach(([s, c], i) => { if (s) b += d.text(420, 92 + i * 30, s, c, "start"); });
    D["nccl-ring"] = d.svg(760, 400, "Ring all-reduce across 4 GPUs", b);
  }

  /* ---------- Benchmark pipeline ---------- */
  {
    const d = mk("bench-pipeline");
    let b = "";
    const steps = [
      ["SETUP", ["versions · MTU", "QoS · topology"]],
      ["RUN", ["warm-up first", "then N repeats"]],
      ["COLLECT", ["results +", "fabric counters"]],
      ["COMPARE", ["median, variance", "vs. baseline"]],
      ["REPORT", ["pass / fail", "+ test conditions"]]
    ];
    steps.forEach(([l, s], i) => {
      const x = 20 + i * 148;
      b += d.box(x, 46, 128, 88, l, s, i === 3 ? "bxf" : "bx");
      if (i < steps.length - 1) b += d.line(x + 128, 90, x + 146, 90);
    });
    b += d.path("M528,134 L528,176 L84,176 L84,136", "ln lnd", true);
    b += d.tag(306, 200, "regression or high variance → investigate, fix setup, rerun", "tl");
    D["bench-pipeline"] = d.svg(760, 222, "Benchmark pipeline: setup, run, collect, compare to baseline, report", b);
  }

  /* ---------- Telemetry ---------- */
  {
    const d = mk("telemetry");
    let b = "";
    b += d.box(20, 50, 150, 84, "DEVICE", ["OpenConfig counters", "syslog"]);
    b += d.box(205, 50, 150, 84, "COLLECTOR", ["gNMI subscribe", "exporters"]);
    b += d.box(390, 50, 150, 84, "PROMETHEUS", ["scrape · TSDB", "PromQL"], "bxf");
    b += d.box(575, 50, 165, 84, "GRAFANA", ["dashboards", "alerts"]);
    b += d.line(170, 92, 203, 92);
    b += d.line(355, 92, 388, 92);
    b += d.line(540, 92, 573, 92);
    b += d.line(465, 134, 465, 173);
    b += d.box(390, 175, 150, 58, "MIMIR", "long-term storage", "bxm");
    b += d.box(205, 280, 350, 58, "QA ACCURACY CHECK", "device value vs. telemetry, within 1 interval", "bxf");
    b += d.path("M95,134 L95,309 L203,309", "ln", true);
    b += d.tag(105, 220, "gNMI Get = truth", "ta", "start");
    b += d.path("M657,134 L657,309 L557,309", "ln", true);
    b += d.tag(647, 220, "reported value", "ta", "end");
    D["telemetry"] = d.svg(760, 356, "Telemetry pipeline from device counters to Grafana, with an accuracy check against device state", b);
  }

  /* ---------- Apstra intent loop ---------- */
  {
    const d = mk("apstra-loop");
    let b = "";
    b += d.text(187, 40, "DAY 0 · DESIGN", "ta");
    b += d.text(475, 40, "DAY 1 · DEPLOY", "ta");
    b += d.text(667, 40, "DAY 2 · OPERATE", "ta");
    b += d.box(20, 70, 140, 80, "INTENT", ["what you want", "not how"]);
    b += d.box(205, 70, 150, 80, "BLUEPRINT", ["design · staged", "revisions"], "bxf");
    b += d.box(400, 70, 150, 80, "DEVICE CONFIGS", ["rendered per", "vendor / NOS"]);
    b += d.box(595, 70, 145, 80, "VALIDATION", ["telemetry vs.", "intent → anomalies"]);
    b += d.line(160, 110, 203, 110);
    b += d.line(355, 110, 398, 110);
    b += d.text(377, 101, "commit", "ts");
    b += d.line(550, 110, 593, 110);
    b += d.text(572, 101, "deploy", "ts");
    b += d.path("M667,150 L667,214 L280,214 L280,152", "ln lnd", true);
    b += d.tag(473, 238, "anomaly → fix intent, or roll back (Time Voyager)", "tl");
    b += d.text(380, 280, "graph database = single source of truth for intent and state", "ts");
    D["apstra-loop"] = d.svg(760, 300, "Intent to blueprint to device configs to validation loop", b);
  }

  /* ---------- Kubernetes, Helm & Argo CD ---------- */
  {
    const d = mk("k8s");
    let b = "";
    b += d.box(20, 30, 150, 64, "GIT REPO", ["manifests", "values files"], "bxm");
    b += d.box(20, 160, 150, 64, "ARGO CD", ["watches Git", "sync · drift"], "bxf");
    b += d.box(20, 290, 150, 64, "HELM CHART", ["templates +", "values.yaml"]);
    b += d.line(95, 160, 95, 96, "ln lnd", true);
    b += d.text(105, 132, "watch", "ts", "start");
    b += `<rect x="205" y="20" width="250" height="350" rx="10" class="bxd"/>`;
    b += d.text(330, 44, "CONTROL PLANE", "ta");
    b += d.line(170, 192, 223, 90);
    b += d.line(170, 322, 223, 100);
    b += d.box(225, 60, 210, 50, "API SERVER", "kubectl · helm · argocd", "bxf");
    b += d.box(225, 135, 210, 44, "ETCD", "cluster state");
    b += d.box(225, 200, 210, 44, "SCHEDULER", "places pods");
    b += d.box(225, 265, 210, 44, "CONTROLLER MANAGER", "desired = actual");
    b += d.line(330, 110, 330, 133, "ln", true, true);
    b += d.line(330, 179, 330, 198, "lnm", false);
    b += d.line(330, 244, 330, 263, "lnm", false);
    [20, 205].forEach((y, i) => {
      b += `<rect x="495" y="${y}" width="245" height="165" rx="10" class="bxm"/>`;
      b += d.text(617, y + 26, `WORKER NODE ${i + 1}`, "t");
      b += d.text(617, y + 46, "kubelet · kube-proxy · runtime", "ts");
      [510, 586, 662].forEach((x) => { b += d.box(x, y + 70, 64, 54, "POD", null, "bxf"); });
      b += d.line(437, 85, 493, y + 82, "ln", true, true);
    });
    D["k8s"] = d.svg(760, 384, "Kubernetes control plane and worker nodes, with Helm and Argo CD delivering manifests", b);
  }

  /* ---------- VS Code & Claude Code layout ---------- */
  {
    const d = mk("vscode-layout");
    let b = "";
    b += `<rect x="20" y="15" width="720" height="350" rx="10" class="bxm"/>`;
    b += `<rect x="21" y="16" width="718" height="27" rx="9" class="bar"/>`;
    [38, 54, 70].forEach((x) => { b += `<circle cx="${x}" cy="29" r="5" class="dot"/>`; });
    b += d.text(380, 33, "<project> — Visual Studio Code", "ts");
    b += `<rect x="21" y="43" width="39" height="321" class="bar"/>`;
    [58, 90, 122, 154].forEach((y) => { b += `<rect x="30" y="${y}" width="20" height="20" rx="4" class="lnm"/>`; });
    b += `<rect x="60" y="43" width="170" height="321" class="bx"/>`;
    b += d.text(72, 66, "TEST EXPLORER", "ta", "start");
    b += d.text(80, 92, "✓ test_api.py", "tl", "start");
    b += d.text(80, 114, "✓ test_db.py", "tl", "start");
    b += d.text(80, 136, "✗ test_gnmi.py", "tl", "start");
    b += d.text(80, 158, "○ test_bgp.py", "tl", "start");
    b += d.text(72, 202, "EXPLORER", "ta", "start");
    b += d.text(80, 226, "tests/", "tl", "start");
    b += d.text(92, 248, "conftest.py", "tl", "start");
    b += d.text(80, 270, "CLAUDE.md", "tl", "start");
    b += `<rect x="230" y="43" width="330" height="205" class="bx"/>`;
    b += d.text(244, 66, "EDITOR · test_bgp.py", "ta", "start");
    b += `<circle cx="238" cy="111" r="4" class="bp"/>`;
    b += d.text(248, 92, "def test_bgp_established(gnmi):", "tl", "start");
    b += d.text(268, 115, "state = gnmi.get(PATH)", "tl", "start");
    b += d.text(268, 138, "assert state == \"ESTABLISHED\"", "tl", "start");
    b += d.text(248, 172, "breakpoint ● pauses here (F5)", "ts", "start");
    b += `<rect x="230" y="248" width="330" height="116" class="bx"/>`;
    b += d.text(244, 270, "TERMINAL", "ta", "start");
    b += d.text(244, 296, "$ pytest -m smoke -v", "tl", "start");
    b += d.text(244, 320, "$ claude", "tl", "start");
    b += `<rect x="560" y="43" width="179" height="321" class="bxf" />`;
    b += d.text(650, 66, "CLAUDE CODE", "ta");
    const bubbles = [["Plan: add 401 test", "awaiting approval"], ["@tests/test_api.py", "context attached"], ["Review the diff", "accept or reject"]];
    bubbles.forEach(([a, s], i) => {
      const y = 82 + i * 64;
      b += `<rect x="572" y="${y}" width="156" height="48" rx="8" class="bxm"/>`;
      b += d.text(582, y + 20, a, "tl", "start");
      b += d.text(582, y + 38, s, "ts", "start");
    });
    b += `<rect x="572" y="318" width="156" height="32" rx="6" class="bxd"/>`;
    b += d.text(582, 339, "Ask Claude…", "ts", "start");
    D["vscode-layout"] = d.svg(760, 380, "VS Code layout sketch with test explorer, editor, terminal and Claude Code panel", b);
  }

  /* ---------- AI agents & MCP ---------- */
  {
    const d = mk("mcp");
    let b = "";
    b += d.box(30, 25, 170, 60, "RULES · SKILLS", "markdown files", "bxm");
    b += d.line(115, 85, 115, 138);
    b += d.box(30, 140, 170, 80, "AI AGENT", ["LLM: plan → act", "→ observe"], "bxf");
    b += d.box(265, 140, 170, 80, "MCP CLIENT", ["inside the host app", "calls tools"]);
    b += d.line(202, 180, 263, 180, "ln", true, true);
    const servers = [["MCP: TEST RUNNER", "run pytest · results", 30], ["MCP: DATABASE", "read-only SQL", 148], ["MCP: FABRIC TOOLS", "gNMI Get · counters", 266]];
    servers.forEach(([l, s, y], i) => {
      b += d.line(437, 170 + i * 10, 518, y + 32, "ln", true, true);
      b += d.box(520, y, 220, 64, l, s);
    });
    b += d.line(80, 222, 80, 298, "ln lnd", true);
    b += d.text(90, 266, "proposal", "ts", "start");
    b += d.line(170, 298, 170, 222, "ln lnw", true);
    b += d.text(180, 266, "approve / reject", "ts", "start");
    b += d.box(30, 300, 405, 70, "HUMAN REVIEW", "approve plan · risky actions (e.g. gNMI Set) · final report", "bxh");
    D["mcp"] = d.svg(760, 390, "AI agent, MCP client and MCP servers for tests, database and fabric tools, with human review", b);
  }

  return D;
})();

/* E2E flow diagram for the Use Cases tab: nodes link to topic tabs. */
function buildFlowSvg(flow, tabsById) {
  const id = "e2e-flow";
  let b = "";
  const w = 134, h = 80, gap = 18, x0 = 12, y = 58;
  flow.forEach((node, i) => {
    const x = x0 + i * (w + gap);
    const cx = x + w / 2;
    const color = (tabsById[node.tab] || {}).accent || "#e5e7eb";
    b += `<text x="${cx}" y="${y - 14}" class="ts" text-anchor="middle">LAYER ${i + 1}</text>`;
    b += `<a href="#${esc(node.tab)}" class="flow-node" aria-label="${esc(node.label)}: open the ${esc(node.topic)} tab">` +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="#0f1a30" stroke="${color}" stroke-width="2" style="color:${color}"/>` +
      `<text x="${cx}" y="${y + 34}" class="tf" text-anchor="middle">${esc(node.label)}</text>` +
      `<text x="${cx}" y="${y + 56}" class="ts" text-anchor="middle" style="fill:${readable(color, "#0f1a30")}">${esc(node.topic)} ↗</text>` +
      `</a>`;
    if (i < flow.length - 1) {
      b += `<line x1="${x + w + 1}" y1="${y + h / 2}" x2="${x + w + gap - 2}" y2="${y + h / 2}" class="lnm" marker-end="url(#${id}-am)"/>`;
    }
  });
  b += `<text x="385" y="180" class="tl" text-anchor="middle">Each layer has its own check: requests → ACO state → psycopg → pygnmi → report</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="dg" viewBox="0 0 770 200" role="img" aria-labelledby="${id}-t">` +
    `<title id="${id}-t">End-to-end flow: user action, ACO API, PostgreSQL, gNMI and fabric, verified result</title>` +
    `<defs><marker id="${id}-am" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="mf"/></marker></defs>` +
    `<rect x="0" y="0" width="770" height="200" rx="10" class="bg"/>` + b + `</svg>`;
}

/* =========================================================
   Rendering
   ========================================================= */
const state = { active: null, tabs: [], byId: {} };

function card(title, { span2 = false, extraHead = null, cls = "" } = {}) {
  const h = el("h3", {}, [title]);
  if (extraHead) h.append(extraHead);
  const c = el("section", { class: `card${span2 ? " span-2" : ""}${cls ? " " + cls : ""}`, "data-search-scope": "" }, [h]);
  return c;
}

function dotsList(items) {
  return el("ul", { class: "dots" }, items.map((t) => richText(el("li", { "data-searchable": "" }), t)));
}

function panelHead(tab) {
  return el("div", { "data-section": "header" }, [
    el("div", { class: "panel-head" }, [
      el("h2", { class: "panel-title", text: tab.title }),
      el("span", { class: "badge", text: tab.category })
    ]),
    el("p", { class: "purpose", text: tab.purpose })
  ]);
}

function noMatchesBox() {
  return el("div", { class: "no-matches", hidden: true, role: "status" });
}

function checklistUl(tabId, items, keyPrefix, progressEl) {
  const ul = el("ul", { class: "checklist" });
  const inputs = [];
  const update = () => {
    if (progressEl) progressEl.textContent = `${inputs.filter((i) => i.checked).length}/${inputs.length}`;
  };
  items.forEach((text, i) => {
    const key = `check:${tabId}:${keyPrefix}${i}`;
    const id = `chk-${tabId}-${keyPrefix}${i}`;
    const input = el("input", { type: "checkbox", id, "data-key": key });
    input.checked = store.get(key) === "1";
    input.addEventListener("change", () => {
      if (input.checked) store.set(key, "1"); else store.remove(key);
      update();
    });
    inputs.push(input);
    const span = richText(el("span"), text);
    ul.append(el("li", { "data-searchable": "" }, [el("label", { for: id }, [input, span])]));
  });
  update();
  return ul;
}

function notesCard(tabId) {
  const c = card("My notes", { cls: "notes" });
  const key = `notes:${tabId}`;
  const taId = `notes-${tabId}`;
  const ta = el("textarea", { id: taId, rows: "6", placeholder: "Your notes for this topic. Saved in this browser only." });
  ta.value = store.get(key) || "";
  const indicator = el("span", { class: "saved-indicator", "aria-live": "polite", text: ta.value ? "Saved earlier" : "" });
  let timer = null;
  const time = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  ta.addEventListener("input", () => {
    indicator.textContent = "Saving…";
    indicator.classList.remove("on");
    clearTimeout(timer);
    timer = setTimeout(() => {
      const ok = ta.value ? store.set(key, ta.value) : (store.remove(key), true);
      indicator.textContent = ok ? `Saved ✓ ${time()}` : "Not saved: browser storage unavailable";
      indicator.classList.toggle("on", ok);
    }, 400);
  });
  const clear = el("button", { type: "button", class: "btn", text: "Clear" });
  clear.addEventListener("click", () => {
    clearTimeout(timer);
    ta.value = "";
    store.remove(key);
    indicator.textContent = "Cleared";
    indicator.classList.remove("on");
    ta.focus();
  });
  c.append(
    el("label", { for: taId, class: "visually-hidden", text: "My notes" }),
    ta,
    el("div", { class: "notes-bar" }, [clear, indicator])
  );
  c.dataset.section = "notes";
  return c;
}

function renderTopic(tab, panel) {
  panel.append(panelHead(tab), noMatchesBox());
  const grid = el("div", { class: "grid" });

  const ov = card("Overview");
  ov.dataset.section = "overview";
  ov.append(dotsList(tab.overview));

  const defs = card("Definitions");
  defs.dataset.section = "definitions";
  const table = el("table", { class: "defs" }, [
    el("caption", { class: "visually-hidden", text: `${tab.title} definitions` }),
    el("thead", {}, [el("tr", {}, [el("th", { scope: "col", text: "Term" }), el("th", { scope: "col", text: "Definition" })])]),
    el("tbody", {}, tab.definitions.map((d) =>
      el("tr", { "data-searchable": "" }, [el("td", { text: d.term }), richText(el("td"), d.def)])))
  ]);
  defs.append(el("div", { class: "table-wrap" }, [table]));
  if (tab.attachments) {
    const a = tab.attachments;
    defs.append(el("h4", { class: "sub-h", text: a.caption }));
    defs.append(el("div", { class: "table-wrap" }, [
      el("table", { class: "defs attach" }, [
        el("thead", {}, [el("tr", {}, a.headers.map((h) => el("th", { scope: "col", text: h })))]),
        el("tbody", {}, a.rows.map((r) => el("tr", { "data-searchable": "" }, r.map((c) => el("td", { text: c })))))
      ])
    ]));
  }

  const cmds = card("Key parameters & commands", { span2: true });
  cmds.dataset.section = "commands";
  const cg = el("div", { class: "cmd-grid" });
  tab.commands.forEach((c) => {
    const pre = el("pre", { tabindex: "0" }, [el("code", { html: highlightCode(c.code) })]);
    cg.append(el("div", { class: "cmd" }, [richText(el("h4"), c.title), pre]));
  });
  cmds.append(cg);

  const dia = card("Diagram", { span2: true });
  dia.dataset.section = "diagram";
  dia.append(el("figure", { class: "diagram" }, [
    el("div", { html: DIAGRAMS[tab.diagramId] || "" }),
    el("figcaption", { text: tab.diagramCaption || "" })
  ]));

  if (tab.coverage) {
    const c = tab.coverage;
    defs.append(el("h4", { class: "sub-h", text: c.caption }));
    defs.append(el("div", { class: "table-wrap" }, [
      el("table", { class: "defs matrix" }, [
        el("thead", {}, [el("tr", {}, c.headers.map((h) => el("th", { scope: "col", text: h })))]),
        el("tbody", {}, c.rows.map((r) => el("tr", { "data-searchable": "" }, r.map((v) => el("td", { text: v })))))
      ])
    ]));
  }
  if (tab.labTopologies) {
    defs.append(el("h4", { class: "sub-h", text: tab.labTopologies.caption }));
    defs.append(dotsList(tab.labTopologies.items));
  }

  const e2e = card("How it fits the E2E flow");
  e2e.dataset.section = "e2e";
  e2e.append(dotsList(tab.e2e));

  const prog = el("span", { class: "progress", "aria-label": "items checked" });
  const chk = card("QA checklist", { extraHead: prog });
  chk.dataset.section = "checklist";
  chk.append(checklistUl(tab.id, tab.checklist, "", prog));

  const src = card("Sources");
  src.dataset.section = "sources";
  src.append(el("ul", { class: "sources" }, tab.sources.map((s) =>
    el("li", {}, [el("a", { href: s.url, target: "_blank", rel: "noopener noreferrer", text: s.title })]))));

  grid.append(ov, defs, cmds, dia, e2e, chk, src, notesCard(tab.id));
  panel.append(grid);
}

/* Numbered strip of buttons; each step switches to its topic tab. */
function pathCard(title, ids, label) {
  const c = card(title, { span2: true });
  const ol = el("ol", { class: "study-path", "aria-label": label });
  ids.forEach((id, i) => {
    const t = state.byId[id];
    if (!t) return;
    const btn = el("button", { type: "button", class: "step-btn", "data-goto": id }, [
      el("span", { class: "step-num", "aria-hidden": "true", text: String(i + 1) }),
      el("span", { text: t.title.replace(/\s*\(.*\)$/, "") })
    ]);
    btn.setAttribute("aria-label", `Step ${i + 1}: ${t.title}`);
    applyAccent(btn, t.accent);
    btn.addEventListener("click", () => activate(id, { focusTab: true }));
    ol.append(el("li", {}, [btn]));
  });
  c.append(ol);
  return c;
}

function renderJob(tab, panel) {
  const j = SITE.jobSummary;
  panel.append(panelHead(tab), noMatchesBox());
  const grid = el("div", { class: "grid" });

  const role = card("Role", { span2: true, cls: "role-summary" });
  role.append(
    el("p", { class: "role-name", text: `${j.role} · ${j.division}` }),
    el("p", { "data-searchable": "", text: j.summary })
  );
  const doCard = card("What you do");
  doCard.append(dotsList(j.whatYouDo));
  const needCard = card("What you need");
  needCard.append(dotsList(j.whatYouNeed));
  const niceCard = card("Nice to have", { span2: true });
  niceCard.append(dotsList(j.niceToHave));

  const path = pathCard("Study path", j.studyPath, "Recommended study order");
  const flow = pathCard("E2E flow path · UI to fabric", j.e2ePath, "End-to-end flow order, from user action to verified result");

  grid.append(role, doCard, needCard, niceCard, path, flow);
  panel.append(grid);
}

function renderUseCases(tab, panel) {
  panel.append(panelHead(tab), noMatchesBox());
  const flowCard = card("End-to-end flow", { span2: true, cls: "flow-card" });
  flowCard.append(el("figure", { class: "diagram" }, [
    el("div", { html: buildFlowSvg(tab.flow, state.byId) }),
    el("figcaption", { text: "Click a layer to open the topic it uses." })
  ]));
  panel.append(el("div", { class: "grid" }, [flowCard]));

  tab.groups.forEach((g) => {
    const cases = tab.useCases.map((u, i) => [u, i]).filter(([u]) => u.group === g.id);
    if (!cases.length) return;
    const section = el("section", { class: "uc-group", "data-search-scope": "" });
    section.style.setProperty("--group-color", g.color);
    section.style.setProperty("--group-text", readable(g.color));
    section.append(el("h3", { class: "uc-group-title", text: g.title }));
    const grid = el("div", { class: "grid" });
    cases.forEach(([u, idx]) => {
      const c = el("article", { class: "card uc-card", "data-searchable": "", "data-search-scope": "" });
      c.append(el("h3", { text: u.name }));
      const pre = el("p", { class: "uc-pre" }, [el("strong", { text: "Preconditions" })]);
      richText(pre, u.preconditions);
      c.append(pre);
      const ol = el("ol", { class: "uc-steps" });
      u.steps.forEach((s) => {
        ol.append(el("li", {}, [
          richText(el("div", { class: "uc-action" }), s.action),
          el("dl", { class: "uc-meta" }, [
            el("dt", { text: "Layer" }), el("dd", { text: s.layer }),
            el("dt", { text: "Expected" }), richText(el("dd"), s.expected),
            el("dt", { text: "Checked by" }), el("dd", {}, [el("code", { text: s.tool })])
          ])
        ]));
      });
      c.append(ol);
      const prog = el("span", { class: "progress" });
      c.append(el("h4", { class: "uc-checklist-title" }, ["CHECKLIST ", prog]));
      const ul = checklistUl(tab.id, u.checklist, `${idx}-`, prog);
      ul.querySelectorAll("[data-searchable]").forEach((n) => n.removeAttribute("data-searchable"));
      c.append(ul);
      grid.append(c);
    });
    section.append(grid);
    panel.append(section);
  });

  const notesGrid = el("div", { class: "grid", style: "margin-top:18px" }, [notesCard(tab.id)]);
  panel.append(notesGrid);
}

/* =========================================================
   Tabs: switching, keyboard, hash routing
   ========================================================= */
function tabBtn(id) { return document.getElementById(`tab-${id}`); }
function panelEl(id) { return document.getElementById(`panel-${id}`); }

function activate(id, { focusTab = false, updateHash = true } = {}) {
  if (!state.byId[id]) id = state.tabs[0].id;
  const changed = state.active !== id;
  state.active = id;
  state.tabs.forEach((t) => {
    const btn = tabBtn(t.id);
    const on = t.id === id;
    btn.setAttribute("aria-selected", on ? "true" : "false");
    btn.tabIndex = on ? 0 : -1;
    panelEl(t.id).hidden = !on;
  });
  applyAccent(document.documentElement, state.byId[id].accent);
  const btn = tabBtn(id);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* keep the active tab visible inside the horizontally scrolling tab bar */
  const bar = btn.parentElement;
  const left = btn.offsetLeft;
  const right = left + btn.offsetWidth;
  const pad = 20;
  let target = null;
  if (left - pad < bar.scrollLeft) target = left - pad;
  else if (right + pad > bar.scrollLeft + bar.clientWidth) target = right + pad - bar.clientWidth;
  if (target !== null) {
    if (reduce || !changed) bar.scrollLeft = Math.max(0, target);
    else bar.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }
  if (focusTab) btn.focus({ preventScroll: true });
  if (changed) {
    document.title = `${state.byId[id].title} · E2E QA // ACO & AI Fabric Study Hub`;
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }
  if (updateHash && decodeURIComponent(location.hash.slice(1)) !== id) {
    location.hash = id;
  }
  runSearch();
}

function onTabKey(e) {
  const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
  if (!keys.includes(e.key)) return;
  e.preventDefault();
  const ids = state.tabs.map((t) => t.id);
  const i = ids.indexOf(state.active);
  let n = i;
  if (e.key === "ArrowRight") n = (i + 1) % ids.length;
  if (e.key === "ArrowLeft") n = (i - 1 + ids.length) % ids.length;
  if (e.key === "Home") n = 0;
  if (e.key === "End") n = ids.length - 1;
  activate(ids[n], { focusTab: true });
}

/* =========================================================
   Search (active tab only)
   ========================================================= */
const searchInput = () => document.getElementById("search");

function clearHighlights(root) {
  const parents = new Set();
  root.querySelectorAll("mark.hl").forEach((m) => {
    parents.add(m.parentNode);
    m.replaceWith(document.createTextNode(m.textContent));
  });
  parents.forEach((p) => p.normalize());
  root.querySelectorAll(".search-hidden").forEach((n) => n.classList.remove("search-hidden"));
}

function highlight(node, re) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((t) => {
    const s = t.nodeValue;
    re.lastIndex = 0;
    if (!re.test(s)) return;
    re.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let last = 0;
    let m;
    while ((m = re.exec(s))) {
      if (m.index > last) frag.append(s.slice(last, m.index));
      frag.append(el("mark", { class: "hl", text: m[0] }));
      last = m.index + m[0].length;
      if (m[0].length === 0) re.lastIndex++;
    }
    if (last < s.length) frag.append(s.slice(last));
    t.replaceWith(frag);
  });
}

function runSearch() {
  const input = searchInput();
  const status = document.getElementById("search-status");
  const panel = panelEl(state.active);
  if (!input || !panel) return;
  clearHighlights(panel);
  const noMatch = panel.querySelector(".no-matches");
  const q = input.value.trim();
  if (!q) {
    status.textContent = "";
    noMatch.hidden = true;
    return;
  }
  const re = new RegExp(escapeRe(q), "gi");
  const needle = q.toLowerCase();
  let count = 0;
  panel.querySelectorAll("[data-searchable]").forEach((item) => {
    if (item.textContent.toLowerCase().includes(needle)) {
      count++;
      highlight(item, re);
    } else {
      item.classList.add("search-hidden");
    }
  });
  /* hide scopes (cards, groups) that have no visible match, deepest first */
  const scopes = Array.from(panel.querySelectorAll("[data-search-scope]")).reverse();
  scopes.forEach((scope) => {
    const self = scope.hasAttribute("data-searchable") && !scope.classList.contains("search-hidden");
    const visibleChild = Array.from(scope.querySelectorAll("[data-searchable]"))
      .some((n) => !n.classList.contains("search-hidden") && !n.closest(".search-hidden"));
    if (!self && !visibleChild) scope.classList.add("search-hidden");
  });
  status.textContent = count ? `${count} match${count === 1 ? "" : "es"}` : "";
  noMatch.hidden = count > 0;
  if (!count) noMatch.textContent = `No matches for “${q}” in ${state.byId[state.active].title}.`;
}

/* =========================================================
   Init
   ========================================================= */
function init() {
  if (typeof SITE === "undefined") return;
  state.tabs = SITE.tabs;
  state.tabs.forEach((t) => { state.byId[t.id] = t; });

  const list = document.getElementById("tablist");
  const panels = document.getElementById("panels");

  state.tabs.forEach((t, i) => {
    const btn = el("button", {
      type: "button", role: "tab", id: `tab-${t.id}`, class: "tab",
      "aria-selected": "false", "aria-controls": `panel-${t.id}`, tabindex: "-1"
    }, [
      el("span", { class: "tab-num", "aria-hidden": "true", text: String(i + 1).padStart(2, "0") }),
      el("span", { class: "tab-dot", "aria-hidden": "true" }),
      el("span", { text: t.title })
    ]);
    applyAccent(btn, t.accent);
    btn.addEventListener("click", () => activate(t.id));
    btn.addEventListener("keydown", onTabKey);
    list.append(btn);

    const panel = el("section", {
      class: "tabpanel", role: "tabpanel", id: `panel-${t.id}`,
      "aria-labelledby": `tab-${t.id}`, tabindex: "0", hidden: true
    });
    applyAccent(panel, t.accent);
    if (t.type === "job") renderJob(t, panel);
    else if (t.type === "usecases") renderUseCases(t, panel);
    else renderTopic(t, panel);
    panels.append(panel);
  });

  /* search wiring */
  const input = searchInput();
  let st = null;
  input.addEventListener("input", () => { clearTimeout(st); st = setTimeout(runSearch, 120); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { input.value = ""; runSearch(); }
  });
  input.addEventListener("search", runSearch);

  window.addEventListener("hashchange", () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (state.byId[id] && id !== state.active) activate(id, { updateHash: false });
  });

  const start = decodeURIComponent(location.hash.slice(1));
  activate(state.byId[start] ? start : state.tabs[0].id, { updateHash: false });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
