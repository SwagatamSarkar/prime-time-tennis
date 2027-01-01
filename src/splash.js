// The title screen: a match plays behind the name while the camera drifts over the stadium and its city. Any key or tap goes to the menu.
const CSS = `#splash{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:6vh;text-align:center;color:#fff;font-family:"Helvetica Neue",Arial,sans-serif;cursor:pointer;
background:linear-gradient(180deg,rgba(4,10,20,.15) 0%,rgba(4,10,20,.05) 32%,rgba(4,10,20,.62) 58%,rgba(4,10,20,.9) 100%)}
#splash .kick{text-shadow:0 1px 8px #000,0 0 2px #000;color:#d9ee3a;font-weight:800;letter-spacing:.45em;font-size:clamp(11px,1.6vw,18px)}
#splash h1{margin:.12em 0 0;font-size:clamp(34px,8.4vw,120px);font-weight:900;font-style:italic;line-height:.95;letter-spacing:.01em;text-shadow:0 6px 30px rgba(0,0,0,.6)}
#splash i{display:block;width:min(46vw,520px);height:4px;margin:18px 0 14px;background:linear-gradient(90deg,transparent,#d9ee3a,transparent)}
#splash p{margin:0;letter-spacing:.2em;font-size:clamp(11px,1.3vw,15px);opacity:.85}
#splash .note{margin-top:10px;font-size:clamp(10px,1.1vw,13px);opacity:.9}
#splash .go{margin-top:26px;font-weight:700;animation:sp 1.6s ease-in-out infinite}@keyframes sp{50%{opacity:.3}}
/* the intro's logo scene shows the venue behind it: no second title under it */
body.ptg-live #splash{visibility:hidden}
body.splash #bug,body.splash #wp,body.splash #lower,body.splash #cap,body.splash #hint,body.splash #tools,body.splash #menu,body.splash .touchui,body.splash #stick,body.splash #pinfo,body.splash #banner,body.splash #lcall,body.splash #names,body.splash #coach{display:none!important}`;
export function showSplash(done) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div'); el.id = 'splash';
  el.innerHTML = '<div class="kick">BROADCAST EDITION</div><h1>PRIME TIME<br>TENNIS</h1><i></i><p>TWENTY VENUES · FOUR SLAMS · ONE CAREER</p><p class="note">NEW: LESSONS FOR SERVE RETURNS AND VOLLEYS</p><p class="note">MOBILE IS FOR CASUAL PLAY · v' + __BUILD__ + '</p><p class="go">PRESS ANY KEY OR TAP</p>';
  document.body.appendChild(el); document.body.classList.add('splash');
  const go = (e) => { e.preventDefault(); e.stopPropagation(); window.removeEventListener('keydown', go, true); el.remove(); document.body.classList.remove('splash'); done(); };
  window.addEventListener('keydown', go, true); el.addEventListener('pointerup', go);
}
