/** Gemeinsam für test:sketches und test:sprache */
/** läuft im Browser: alle Treffer der gerade sichtbaren Skizzen */
export const OVERLAP = `(() => {
  const out = [];
  for (const svg of document.querySelectorAll('svg')) {
    const texts = [...svg.querySelectorAll('text')].filter((t) => t.getBBox().width > 0);
    if (!texts.length) continue;
    const geoms = [...svg.querySelectorAll('path,rect,line,circle,ellipse,polygon,polyline')];
    const name = svg.getAttribute('aria-label') || svg.getAttribute('class') || 'svg';
    const bbs = texts.map((t) => {
      const b = t.getBBox();
      // Glyphenkasten etwas verkleinern (Luft für Ober- und Unterlängen)
      return { t, x: b.x + 0.5, y: b.y + b.height * 0.18, w: b.width - 1, h: b.height * 0.66 };
    });
    bbs.forEach((b, bi) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) pts.push([b.x + (b.w * i) / 8, b.y + (b.h * j) / 4]);
      for (const g of geoms) {
        const cs = getComputedStyle(g);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const fill = cs.fill !== 'none' && parseFloat(cs.fillOpacity || '1') > 0;
        const stroke = cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0;
        const hit = pts.some(([x, y]) => {
          const p = new DOMPoint(x, y);
          return (fill && g.isPointInFill(p)) || (stroke && g.isPointInStroke(p));
        });
        if (hit) out.push(name + ': „' + b.t.textContent + '“ berührt <' + g.tagName + ' ' + (g.getAttribute('class') || '') + '>');
      }
      bbs.forEach((c, ci) => {
        if (ci > bi && b.x - 2 < c.x + c.w && c.x < b.x + b.w + 2 && b.y < c.y + c.h && c.y < b.y + b.h)
          out.push(name + ': „' + b.t.textContent + '“ überlappt „' + c.t.textContent + '“');
      });
      const vb = svg.viewBox.baseVal;
      if (vb && vb.width && (b.x < vb.x || b.y < vb.y || b.x + b.w > vb.x + vb.width || b.y + b.h > vb.y + vb.height))
        out.push(name + ': „' + b.t.textContent + '“ ragt aus der Skizze');
    });
  }
  return out;
})()`;
