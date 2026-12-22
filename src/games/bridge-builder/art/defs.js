// Filters, patterns and gradients shared by every baked layer (docs/DESIGN.md 6.3). Strict XML: the layers are drawn
// through an <img>, which does not forgive unquoted attributes.
import { PAL } from './palette.js';

export const NS = 'http://www.w3.org/2000/svg';

export function defs() {
  const P = PAL;
  return `<defs>
<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .27  0 0 0 0 .15  0 0 0 .55 -.18"/></filter>
<filter id="mott" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="3" seed="9" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .12  0 0 0 .5 -.2"/></filter>
<filter id="grainF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .32" numOctaves="3" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 .1  0 0 0 1.1 -.42"/></filter>
<filter id="soft" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="soft2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="carve" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="streak" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .09" numOctaves="2" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.3 -.55"/></filter>
<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.paper}" stop-opacity="0"/><stop offset=".5" stop-color="${P.paper}" stop-opacity=".85"/><stop offset="1" stop-color="${P.paper}" stop-opacity="0"/></linearGradient>
<pattern id="sei" width="44" height="22" patternUnits="userSpaceOnUse"><g fill="none" stroke="${P.pale}" stroke-width="1.4" opacity=".38"><path d="M0 22a22 22 0 0 1 44 0"/><path d="M6 22a16 16 0 0 1 32 0"/><path d="M12 22a10 10 0 0 1 20 0"/><path d="M-22 11a22 22 0 0 1 44 0"/><path d="M22 11a22 22 0 0 1 44 0"/></g></pattern>
</defs>`;
}

export const svgDoc = (W, H, body, withDefs = true) => `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${withDefs ? defs() : ''}${body}</svg>`;
