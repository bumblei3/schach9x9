import { withHalo } from './halo';

const HALO = '#fff';

export const minimalist = {
  white: withHalo(
    {
      p: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="22.5" r="8" fill="#fff" stroke="#000" stroke-width="2.5"/><circle cx="22.5" cy="15" r="2.5" fill="#000"/></svg>',
      n: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M10 35h25L25 10l-5 10z" fill="#fff" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></svg>',
      b: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M22.5 10L15 30h15z" fill="#fff" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><circle cx="22.5" cy="8" r="2" fill="#000"/></svg>',
      r: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><rect x="15" y="15" width="15" height="20" fill="#fff" stroke="#000" stroke-width="2.5"/><line x1="12" y1="12" x2="33" y2="12" stroke="#000" stroke-width="2.5"/></svg>',
      q: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="22.5" r="10" fill="#fff" stroke="#000" stroke-width="2.5"/><circle cx="22.5" cy="8" r="2.5" fill="#000"/><circle cx="13" cy="13" r="1.5" fill="#000"/><circle cx="32" cy="13" r="1.5" fill="#000"/><circle cx="13" cy="32" r="1.5" fill="#000"/><circle cx="32" cy="32" r="1.5" fill="#000"/></svg>',
      k: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><rect x="17" y="20" width="11" height="15" fill="#fff" stroke="#000" stroke-width="2.5"/><line x1="22.5" y1="8" x2="22.5" y2="20" stroke="#000" stroke-width="2.5"/><line x1="18" y1="8" x2="27" y2="8" stroke="#000" stroke-width="2.5"/></svg>',
      a: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="20" r="8" fill="#fff" stroke="#000" stroke-width="2.5"/><circle cx="22.5" cy="10" r="3" fill="#fff" stroke="#000" stroke-width="2.5"/><line x1="22.5" y1="28" x2="22.5" y2="35" stroke="#000" stroke-width="2.5"/></svg>',
      c: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><rect x="16" y="18" width="13" height="17" fill="#fff" stroke="#000" stroke-width="2.5"/><rect x="19" y="10" width="3" height="3" fill="#000"/><rect x="23" y="10" width="3" height="3" fill="#000"/><line x1="10" y1="12" x2="35" y2="12" stroke="#000" stroke-width="2.5"/></svg>',
      e: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="22.5" r="10" fill="#fff" stroke="#000" stroke-width="2.5"/><circle cx="22.5" cy="8" r="2.5" fill="#000"/><circle cx="13" cy="13" r="1.5" fill="#000"/><circle cx="32" cy="13" r="1.5" fill="#000"/><circle cx="13" cy="32" r="1.5" fill="#000"/><circle cx="32" cy="32" r="1.5" fill="#000"/><path d="M2 12 Q 10 2 20 15" fill="#fff" stroke="#000" stroke-width="2.5"/><path d="M43 12 Q 35 2 25 15" fill="#fff" stroke="#000" stroke-width="2.5"/></svg>',
      j: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M10 35h25L25 10l-5 10z" fill="#fff" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><path d="M3 30h7M3 34h7M3 38h7" fill="#fff" stroke="#000" stroke-width="2"/></svg>',
    },
    HALO
  ),
  black: withHalo(
    {
      p: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="22.5" r="8" fill="#000" stroke="#000" stroke-width="2.5"/><circle cx="22.5" cy="15" r="2.5" fill="#000"/></svg>',
      n: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M10 35h25L25 10l-5 10z" fill="#000" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/></svg>',
      b: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M22.5 10L15 30h15z" fill="#000" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><circle cx="22.5" cy="8" r="2" fill="#000"/></svg>',
      r: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><rect x="15" y="15" width="15" height="20" fill="#000" stroke="#000" stroke-width="2.5"/><line x1="12" y1="12" x2="33" y2="12" stroke="#000" stroke-width="2.5"/></svg>',
      q: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="22.5" r="10" fill="#000" stroke="#000" stroke-width="2.5"/><circle cx="22.5" cy="8" r="2.5" fill="#000"/><circle cx="13" cy="13" r="1.5" fill="#000"/><circle cx="32" cy="13" r="1.5" fill="#000"/><circle cx="13" cy="32" r="1.5" fill="#000"/><circle cx="32" cy="32" r="1.5" fill="#000"/></svg>',
      k: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><rect x="17" y="20" width="11" height="15" fill="#000" stroke="#000" stroke-width="2.5"/><line x1="22.5" y1="8" x2="22.5" y2="20" stroke="#000" stroke-width="2.5"/><line x1="18" y1="8" x2="27" y2="8" stroke="#000" stroke-width="2.5"/></svg>',
      a: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="20" r="8" fill="#000" stroke="#000" stroke-width="2.5"/><circle cx="22.5" cy="10" r="3" fill="none" stroke="#000" stroke-width="2.5"/><line x1="22.5" y1="28" x2="22.5" y2="35" stroke="#000" stroke-width="2.5"/></svg>',
      c: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><rect x="16" y="18" width="13" height="17" fill="#000" stroke="#000" stroke-width="2.5"/><rect x="19" y="10" width="3" height="3" fill="#000"/><rect x="23" y="10" width="3" height="3" fill="#000"/><line x1="10" y1="12" x2="35" y2="12" stroke="#000" stroke-width="2.5"/></svg>',
      e: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="22.5" r="10" fill="#000" stroke="#000" stroke-width="2.5"/><circle cx="22.5" cy="8" r="2.5" fill="#000"/><circle cx="13" cy="13" r="1.5" fill="#000"/><circle cx="32" cy="13" r="1.5" fill="#000"/><circle cx="13" cy="32" r="1.5" fill="#000"/><circle cx="32" cy="32" r="1.5" fill="#000"/><path d="M2 12 Q 10 2 20 15" fill="none" stroke="#000" stroke-width="2.5"/><path d="M43 12 Q 35 2 25 15" fill="none" stroke="#000" stroke-width="2.5"/></svg>',
      j: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M10 35h25L25 10l-5 10z" fill="#000" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><path d="M3 30h7M3 34h7M3 38h7" fill="none" stroke="#000" stroke-width="2"/></svg>',
    },
    HALO
  ),
};
