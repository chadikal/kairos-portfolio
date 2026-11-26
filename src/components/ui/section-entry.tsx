import { homepageSections, languagePositionKey } from '@/lib/section-routes';
import { DocumentScript } from './document-script';

// Parser-executed after the complete homepage markup, before hydration/first
// paint where possible. Reload/history navigation belongs to the browser.
const source = `(()=>{
  history.scrollRestoration='auto';
  const sections=${JSON.stringify(homepageSections)};
  const parts=location.pathname.split('/').filter(Boolean);
  const locale=parts[0]==='ar'?'ar':'en';
  if(parts[0]==='ar'||parts[0]==='en')parts.shift();
  if(parts.length>1||(parts.length===1&&!sections.includes(parts[0])))return;
  let id=parts[0]||'home';
  try{const legacy=decodeURIComponent(location.hash.slice(1));if(sections.includes(legacy)){
    id=legacy;const base=locale==='ar'?'/ar':'';
    history.replaceState(history.state,'',(id==='home'?base||'/':base+'/'+id)+location.search);
  }}catch{}
  if(performance.getEntriesByType('navigation')[0]?.type!=='navigate')return;
  try{const saved=JSON.parse(sessionStorage.getItem('${languagePositionKey}')||'null');
    if(saved?.destination===location.pathname&&Date.now()-saved.createdAt<30000)return;
  }catch{}
  const target=document.getElementById(id);if(!target||id==='home')return;
  const path=location.pathname;let cancelled=false;
  const stop=()=>{cancelled=true;cleanup()};
  const events=['wheel','touchstart','pointerdown','keydown','portfolio-top-navigation','pagehide'];
  const cleanup=()=>events.forEach(e=>window.removeEventListener(e,stop));
  const position=()=>{if(cancelled||location.pathname!==path)return;
    const gap=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
    scrollTo({top:Math.max(0,target.getBoundingClientRect().top+scrollY-gap),behavior:'instant'});
    window.dispatchEvent(new Event('portfolio-position-restored'));
  };
  events.forEach(e=>window.addEventListener(e,stop,{passive:true}));
  position();document.fonts.ready.then(()=>{position();cleanup()});
})();`;

export function SectionEntry() {
  return <DocumentScript id="section-entry" source={source} />;
}
