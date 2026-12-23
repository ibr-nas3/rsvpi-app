// The only client-side script in the app, served to the admin's Design page (never to guests).
// It draws the Invite Card from the CardSpec embedded in the page, because rasterising on the server
// would exceed the Workers CPU budget. Guest pages stay script-free.

export const CARD_JS = String.raw`"use strict";
(function () {
  var el = document.getElementById("card-spec");
  if (!el) return;
  var d = JSON.parse(el.textContent);
  var SIZES = { preview: [1200, 630], story: [1080, 1920] };

  function font(weight, px, family, italic) {
    return (italic ? "italic " : "") + weight + " " + Math.round(px) + "px " + family;
  }

  function wrap(x, text, max) {
    var out = [];
    text.split(/\n/).forEach(function (para) {
      var line = "";
      para.split(/\s+/).forEach(function (word) {
        var next = line ? line + " " + word : word;
        if (line && x.measureText(next).width > max) { out.push(line); line = word; } else { line = next; }
      });
      if (line) out.push(line);
    });
    return out;
  }

  function rule(x, cx, y, s) {
    x.strokeStyle = d.colors.gold; x.lineWidth = 1.5 * s;
    x.beginPath(); x.moveTo(cx - 66 * s, y); x.lineTo(cx - 12 * s, y); x.moveTo(cx + 12 * s, y); x.lineTo(cx + 66 * s, y); x.stroke();
    if (d.ornament === "star") {
      var a = 7.5 * s, b = 5.3 * s;
      x.strokeRect(cx - b, y - b, 2 * b, 2 * b);
      x.beginPath(); x.moveTo(cx, y - a); x.lineTo(cx + a, y); x.lineTo(cx, y + a); x.lineTo(cx - a, y); x.closePath(); x.stroke();
      return;
    }
    x.beginPath(); x.moveTo(cx, y - 6 * s); x.lineTo(cx + 6 * s, y); x.lineTo(cx, y + 6 * s); x.lineTo(cx - 6 * s, y); x.closePath(); x.stroke();
  }

  function draw(canvas) {
    var w = canvas.width, h = canvas.height, s = Math.min(w, h) / 630, x = canvas.getContext("2d");
    var cx = w / 2, m = 30 * s;
    x.fillStyle = d.colors.bg; x.fillRect(0, 0, w, h);
    x.strokeStyle = d.colors.gold;
    if (d.ornament === "arch") {
      var r = Math.min((w - 2 * m) / 2, h * 0.42);
      x.lineWidth = 1.5 * s;
      x.beginPath(); x.moveTo(m, h - m); x.lineTo(m, m + r); x.arc(cx, m + r, (w - 2 * m) / 2, Math.PI, 0); x.lineTo(w - m, h - m); x.closePath(); x.stroke();
    } else if (d.ornament === "frame") {
      x.lineWidth = 2 * s; x.strokeRect(m, m, w - 2 * m, h - 2 * m);
      x.lineWidth = 0.75 * s; x.strokeRect(m + 12 * s, m + 12 * s, w - 2 * m - 24 * s, h - 2 * m - 24 * s);
    } else if (d.ornament === "rule" || d.ornament === "star") {
      x.lineWidth = 1.5 * s; x.strokeRect(m, m, w - 2 * m, h - 2 * m);
      x.lineWidth = 0.75 * s; x.strokeRect(m + 9 * s, m + 9 * s, w - 2 * m - 18 * s, h - 2 * m - 18 * s);
    }

    var display = d.rtl ? d.arabic : d.serif, displayWeight = d.rtl ? d.arabicWeight : d.serifWeight;
    var max = w - 2 * m - 110 * s;
    var blocks = [];
    if (d.opening) blocks.push({ font: font(400, 30 * s, "Amiri, serif"), color: d.colors.accent, lines: [d.opening], lh: 1.5, after: 16 * s });
    if (d.monogram) blocks.push({ font: font(d.serifWeight, 76 * s, d.serif), color: d.colors.accent, lines: [d.monogram], lh: 1.1, after: 14 * s, spacing: 0.12 });
    if (d.ornament !== "none") blocks.push({ rule: true, height: 14 * s, after: 24 * s });
    blocks.push({ font: font(displayWeight, (d.headline.length > 90 ? 34 : 42) * s, display, !d.rtl), color: d.colors.ink, text: d.headline, lh: 1.3, after: 26 * s });
    if (d.dates) blocks.push({ font: font(600, 17 * s, "Inter, system-ui, sans-serif"), color: d.colors.ink, lines: [d.rtl ? d.dates : d.dates.toUpperCase()], lh: 1.4, after: 0, spacing: d.rtl ? 0 : 0.16 });

    var total = 0;
    blocks.forEach(function (b) {
      if (b.rule) { total += b.height + b.after; return; }
      x.font = b.font;
      if (b.text) b.lines = wrap(x, b.text, max);
      b.px = parseFloat(b.font.match(/(\d+)px/)[1]);
      b.height = b.lines.length * b.px * b.lh;
      total += b.height + b.after;
    });

    var y = Math.max(m + 24 * s, (h - total) / 2);
    x.textAlign = "center"; x.textBaseline = "middle"; x.direction = d.rtl ? "rtl" : "ltr";
    blocks.forEach(function (b) {
      if (b.rule) { rule(x, cx, y + b.height / 2, s); y += b.height + b.after; return; }
      x.font = b.font; x.fillStyle = b.color;
      if ("letterSpacing" in x) x.letterSpacing = (b.spacing ? b.spacing * b.px : 0) + "px";
      b.lines.forEach(function (line, i) { x.fillText(line, cx, y + (i + 0.5) * b.px * b.lh); });
      y += b.height + b.after;
    });
    if ("letterSpacing" in x) x.letterSpacing = "0px";
  }

  var canvases = Array.prototype.slice.call(document.querySelectorAll("canvas[data-size]"));
  var faces = [font(d.serifWeight, 40, d.serif), font(d.arabicWeight, 40, d.arabic), font(400, 30, "Amiri"), font(600, 17, "Inter")];
  Promise.all(faces.map(function (f) { return document.fonts.load(f, "Aaبس"); })).then(function () {
    canvases.forEach(function (c) { var sz = SIZES[c.dataset.size]; c.width = sz[0]; c.height = sz[1]; draw(c); });
  });

  function blob(canvas) { return new Promise(function (ok) { canvas.toBlob(ok, "image/png"); }); }

  document.querySelectorAll("[data-download]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var c = document.querySelector('canvas[data-size="' + btn.dataset.download + '"]');
      blob(c).then(function (b) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(b); a.download = "invite-card-" + btn.dataset.download + ".png";
        document.body.appendChild(a); a.click(); a.remove();
      });
    });
  });

  var use = document.getElementById("card-use");
  if (use) use.addEventListener("click", function () {
    use.disabled = true; use.textContent = "Saving…";
    blob(document.querySelector('canvas[data-size="preview"]')).then(function (b) {
      var body = new FormData(); body.append("card", b, "card.png");
      return fetch("/admin/design/card", { method: "POST", body: body, credentials: "same-origin" });
    }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      location.href = "/admin/design?saved=card";
    }).catch(function () { use.disabled = false; use.textContent = "Couldn't save. Try again"; });
  });
})();
`;
