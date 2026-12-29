import { type OpeningStyle, openingStyles } from "@/lib/content";

export const SEEN_KEY = "pevg-opening-seen";

/**
 * Runs in the page head, before anything is drawn, and decides whether the
 * opening shows. It also holds the safety net: if the main script never
 * arrives, the first input removes the cover, and even a stuck animation is
 * cleared a few seconds after it starts. The "logo" opening plays by itself,
 * so it is also cleared by time alone.
 *
 * "/?opening=logo" or "/?opening=scatter" plays that one every time, to try it out.
 */
export const openingScript = (chosen: OpeningStyle | null) => `(function(){try{
var d=document.documentElement,w=window,all=${JSON.stringify(openingStyles)},asked=new URLSearchParams(location.search).get("opening"),test=all.indexOf(asked)>=0,style=test?asked:${JSON.stringify(chosen)};
if(!style||location.pathname!=="/"||location.hash||matchMedia("(prefers-reduced-motion: reduce)").matches||(!test&&sessionStorage.getItem("${SEEN_KEY}")))return;
sessionStorage.setItem("pevg-test","1");sessionStorage.removeItem("pevg-test");
d.classList.add("opening","opening-as-"+style);
var types=["wheel","touchstart","pointerdown","keydown"],timer;
function end(){d.classList.remove("opening","opening-run","opening-land","opening-fly","opening-as-"+style);try{sessionStorage.setItem("${SEEN_KEY}","1")}catch(e){}types.forEach(function(t){w.removeEventListener(t,first)})}
function first(){if(!w.__pevgOpening)return end();timer=timer||setTimeout(end,3600)}
types.forEach(function(t){w.addEventListener(t,first,{passive:true})});
if(style==="logo")setTimeout(end,5000);
}catch(e){}})()`;
