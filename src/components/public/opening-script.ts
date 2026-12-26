export const SEEN_KEY = "pevg-opening-seen";

/**
 * Runs in the page head, before anything is drawn, and decides whether the
 * opening shows. It also holds the safety net: if the main script never
 * arrives, the first input removes the blue screen, and even a stuck
 * animation is cleared a few seconds after it starts.
 */
export const openingScript = `(function(){try{
var d=document.documentElement,w=window;
if(location.pathname!=="/"||location.hash||matchMedia("(prefers-reduced-motion: reduce)").matches||sessionStorage.getItem("${SEEN_KEY}"))return;
sessionStorage.setItem("pevg-test","1");sessionStorage.removeItem("pevg-test");
d.classList.add("opening");
var types=["wheel","touchstart","pointerdown","keydown"],timer;
function end(){d.classList.remove("opening","opening-run","opening-land");try{sessionStorage.setItem("${SEEN_KEY}","1")}catch(e){}types.forEach(function(t){w.removeEventListener(t,first)})}
function first(){if(!w.__pevgOpening)return end();timer=timer||setTimeout(end,3600)}
types.forEach(function(t){w.addEventListener(t,first,{passive:true})});
}catch(e){}})()`;
