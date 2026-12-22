// The one button language: a chipped hanko seal in vermilion, indigo, cedar or celadon with a carved icon and a label
// under it (docs/DESIGN.md 6.8). Plus rice-paper slips.
import { bindPress } from '../../../press.js';
import { PAL } from './palette.js';
import { icon } from './icons.js';

const TONES = { ver: [PAL.ver, PAL.verDeep], indigo: [PAL.indigo, '#141E4A'], cedar: [PAL.cedar, PAL.cedarShade], cel: [PAL.cel, PAL.celMid], paper: [PAL.paper, PAL.paperShade] };

const shape = (s) => `M12 0H${s - 14}L${s} 10V${s - 12}L${s - 12} ${s}H10L0 ${s - 10}V14Z`;

/**
 * options: { name (hook key), label, aria, icon, tone, size (64|72|84|128), onPress, repeat, noLabel, art (raw svg for the face) }
 */
export function seal(o) {
  const s = o.size || 72; const tone = TONES[o.tone || 'indigo'];
  const b = document.createElement('button'); b.type = 'button'; b.className = `seal s${s}`; if (o.cls) b.classList.add(o.cls);
  b.style.setProperty('--tone', tone[0]); b.style.setProperty('--tone-deep', tone[1]);
  b.setAttribute('aria-label', o.aria || o.label || o.name || 'button'); if (o.name) b.dataset.btn = o.name;
  const face = o.art ? o.art : icon(o.icon || 'arch', s / 40 * 0.62, null, o.iconCol);
  b.innerHTML = `<svg class="face" viewBox="0 0 ${s + 6} ${s + 6}" width="${s + 6}" height="${s + 6}" aria-hidden="true"><defs><filter id="sc${s}" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter></defs>
<path d="${shape(s)}" transform="translate(3 3)" fill="${PAL.key}" opacity=".35"/><g filter="url(#sc${s})"><path class="plate" d="${shape(s)}" fill="${tone[0]}" stroke="${PAL.key}" stroke-width="3" stroke-linejoin="round"/></g>
<path d="M8 ${s - 14}Q6 ${s / 2} 10 10" stroke="${PAL.paper}" stroke-width="2" fill="none" opacity=".22" stroke-linecap="round"/>
<g transform="translate(${s / 2} ${s / 2})">${face}</g></svg>${o.noLabel || !o.label ? '' : `<span class="seal-label">${o.label}</span>`}`;
  if (o.onPress) bindPress(b, o.onPress, { repeat: !!o.repeat });
  return b;
}

export function slip(html, { cls = '', band = true, seal: mark = true } = {}) {
  const d = document.createElement('div'); d.className = `slip ${cls}`; d.innerHTML = html; if (band) d.classList.add('banded'); void mark;
  return d;
}
export const setSealDisabled = (b, off) => { b.disabled = !!off; b.classList.toggle('off', !!off); };
