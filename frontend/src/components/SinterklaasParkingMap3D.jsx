"use client";
/**
 * SinterklaasParkingMap3D — geanimeerde 3D-parkeerkaart + legende
 * De Grote Sinterklaasshow · Schouwburg — Stadhuis Genk
 *
 * Gebruik:  import SinterklaasParkingMap3D from "./SinterklaasParkingMap3D";
 *           <SinterklaasParkingMap3D />
 *
 * - Enkel React nodig, geen andere libraries. CSS zit in het bestand.
 * - 3D met CSS perspective: de kaart kantelt bij het laden open, wiegt zacht,
 *   reageert op de muis en de gebouwen staan in reliëf.
 * - P-borden liggen in een laag bovenop de kaart: ze volgen de kanteling, maar
 *   verdwijnen nooit achter iets. Hover op een bord: het popt groter op en toont de naam.
 * - Lettertype: Open Sans (Google Fonts) voor alles.
 * - Hover of focus op een item in de legende licht de bijhorende parking op.
 * - Responsive (container queries); legende schuift onder de kaart op smalle schermen.
 * - Bij prefers-reduced-motion: geen animaties, kaart staat vast gekanteld.
 */
import React, { useRef, useState, useCallback, useEffect } from "react";

const C = {
  plum: "#3B1622", plumLight: "#4A1E2C", red: "#8E0E17", redBright: "#E11D2A",
  wine: "#5C0810", gold: "#F2C24B", cream: "#FCE9D0", pink: "#F4B8CB",
  green: "#7CC489", greenDark: "#1E4A2A", blue: "#4F6FA8", blueLight: "#7E9BD0",
};

// Kaartcoördinaten (viewBox 78 380 1452 1055)
const VB = { x: 78, y: 380, w: 1452, h: 1055 };
const px = (x) => `${(((x - VB.x) / VB.w) * 100).toFixed(3)}%`;
const py = (y) => `${(((y - VB.y) / VB.h) * 100).toFixed(3)}%`;
const pw = (w) => `${((w / VB.w) * 100).toFixed(3)}%`;
const ph = (h) => `${((h / VB.h) * 100).toFixed(3)}%`;

const PARKINGS = [
  { id: "y1", kind: "yellow", n: "P1", name: "Station", pts: [[712, 763]] },
  { id: "y2", kind: "yellow", n: "P2", name: "Station bovenliggend", pts: [[752, 742]] },
  { id: "y3", kind: "yellow", n: "P3", name: "Grindparking", pts: [[570, 762]] },
  { id: "y4", kind: "yellow", n: "P4", name: "Q-Park stadsplein", pts: [[612, 820], [655, 912]] },
  { id: "y5", kind: "yellow", n: "P5", name: "Shopping 3", pts: [[712, 972]] },
  { id: "y6", kind: "yellow", n: "P6", name: "Q-Park St.-Martinus", pts: [[848, 968]] },
  { id: "y7", kind: "yellow", n: "P7", name: "Shopping 2", pts: [[912, 878]] },
  { id: "y8", kind: "yellow", n: "P8", name: "Q-Park Shopping 1", pts: [[990, 860]] },
  { id: "y9", kind: "yellow", n: "P9", name: "M-Hotel Molenvijver", pts: [[1117, 895]] },
  { id: "y10", kind: "yellow", n: "P10", name: "Portavida P1", pts: [[1162, 698]] },
  { id: "y11", kind: "yellow", n: "P11", name: "Toermalien P2", pts: [[1300, 694]] },
  { id: "g1", kind: "green", n: "P1", name: "Limburghal", pts: [[188, 893]] },
  { id: "g2", kind: "green", n: "P2", name: "Hooiplaats", pts: [[425, 975]] },
  { id: "g3", kind: "green", n: "P3", name: "Europalaan-Molenvijver", pts: [[1360, 866]] },
  { id: "pm", kind: "permit", n: "P", name: "Parking vergunninghouders", pts: [[806, 686], [1000, 657], [700, 1067]] },
];

const KIND = {
  yellow: { bg: C.gold, fg: C.wine },
  green: { bg: C.green, fg: C.greenDark },
  permit: { bg: C.pink, fg: C.red },
};

// [label, x, y, w, h, hoogte in cqw, kleur]
const BUILDINGS = [
  ["Shopping 1", 960, 832, 110, 70, 3.2, C.cream],
  ["Portavida", 1190, 645, 70, 85, 4.2, C.cream],
  ["Limburghal", 240, 845, 95, 70, 2.4, C.cream],
  ["De Post", 420, 855, 70, 50, 2, C.cream],
  ["Shopping 3", 705, 870, 40, 80, 2.4, C.cream],
];
const STADHUIS = { x: 578, y: 862, w: 68, h: 64, z: 4.6 };

// Wandelroutes volgen de straten en eindigen aan de voorkant van het Stadhuis (Dieplaan).
const ROUTES = [
  // Hooiplaats (P2 gratis) → Dieplaan → Stadhuis
  "M425 975 L425 939.6 L565 937 L612 936.5 L612 926",
  // Limburghal (P1 gratis) → Jaarbeurslaan → Dieplaan → Stadhuis
  "M188 893 L188 943.6 L330 940 L400 940 L565 937 L612 936.5 L612 926",
  // Station (P1) → stationsweg → Europalaan-rotonde → zijstraat → Dieplaan → Stadhuis
  "M712 763 L700 792 L695 820 L680 935 L612 936.5 L612 926",
  // Europalaan-Molenvijver (P3 gratis) → Europalaan → zijstraat → Dieplaan → Stadhuis
  "M1360 866 L1360 819.6 L1100 822 L695 820 L680 935 L612 936.5 L612 926",
  // Q-Park St.-Martinus (P6) → Molenstraat → Dieplaan → Stadhuis
  "M848 968 L848 936.3 L760 935 L680 935 L612 936.5 L612 926",
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700;800&display=swap');
@property --skm-tilt{syntax:'<angle>';inherits:true;initial-value:0deg}
@property --skm-spin{syntax:'<angle>';inherits:true;initial-value:0deg}
.skm{display:flex;flex-wrap:wrap;gap:clamp(20px,3vw,40px);align-items:center;padding:clamp(16px,3vw,40px);background:radial-gradient(120% 90% at 40% 30%,#4d1d2c 0%,${C.plum} 60%,#2a0e18 100%);color:${C.cream};font-family:'Open Sans',system-ui,sans-serif;border-radius:28px}
.skm *{box-sizing:border-box;min-width:0;font-family:'Open Sans',system-ui,sans-serif}
.skm-stage{position:relative;z-index:1;flex:999 1 560px;container-type:inline-size;perspective:1400px;perspective-origin:50% 0%;padding:6cqw 3cqw 9cqw}
.skm-tiltwrap{transform-style:preserve-3d;transition:transform .5s cubic-bezier(.2,.7,.3,1)}
.skm-plane{--skm-tilt:42deg;--skm-spin:-7deg;position:relative;aspect-ratio:${VB.w}/${VB.h};transform-style:preserve-3d;transform:rotateX(var(--skm-tilt)) rotateZ(var(--skm-spin));animation:skm-open 1.8s cubic-bezier(.2,.8,.2,1) both,skm-sway 9s ease-in-out 1.8s infinite alternate}
.skm-slab{position:absolute;left:0;top:100%;width:100%;height:2.2cqw;background:linear-gradient(#2a0e18,#1a070d);transform-origin:top;transform:rotateX(-90deg);border-radius:0 0 10px 10px}
.skm-slab.r{left:100%;top:0;width:2.2cqw;height:100%;transform-origin:left;transform:rotateY(90deg);background:linear-gradient(90deg,#33121d,#1a070d)}
.skm-shadow{position:absolute;inset:4% 2% -4%;background:rgba(10,0,4,.55);filter:blur(28px);transform:translateZ(-3cqw);border-radius:30px}
.skm-svg{position:absolute;inset:0;border-radius:18px;overflow:hidden;background:${C.plumLight};box-shadow:inset 0 0 0 2px rgba(252,233,208,.08)}
.skm-svg svg{display:block;width:100%;height:100%}
.skm-layer{position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none}
.skm-box{position:absolute;transform-style:preserve-3d}
.skm-box>i{position:absolute;display:block}
.skm-top{inset:0;transform:translateZ(var(--z));border-radius:3px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:clamp(6px,.8cqw,12px);color:${C.wine};text-align:center;line-height:1.05;font-style:normal}
.skm-front{left:0;bottom:0;width:100%;height:var(--z);transform-origin:bottom;transform:rotateX(-90deg);filter:brightness(.72)}
.skm-side{right:0;top:0;width:var(--z);height:100%;transform-origin:right;transform:rotateY(90deg);filter:brightness(.55)}
.skm-sideL{left:0;top:0;width:var(--z);height:100%;transform-origin:left;transform:rotateY(-90deg);filter:brightness(.85)}
.skm-dot{position:absolute;width:0;height:0;transform:translateZ(var(--lift,0px))}
.skm-overlay{position:absolute;inset:0;pointer-events:none;z-index:5}
.skm-pos{position:absolute;left:0;top:0;width:0;height:0;will-change:transform}
.skm-pin{position:absolute;left:0;bottom:0;display:flex;flex-direction:column;align-items:center;animation:skm-drop .7s cubic-bezier(.3,1.5,.5,1) both;pointer-events:auto;cursor:pointer;outline:none}
.skm-badge{width:clamp(18px,2.9cqw,42px);height:clamp(18px,2.9cqw,42px);border-radius:24%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:clamp(8px,1.25cqw,18px);box-shadow:0 4px 0 rgba(0,0,0,.28),0 8px 16px rgba(10,0,4,.35);transform-origin:50% 100%;transition:transform .3s cubic-bezier(.3,1.8,.5,1),box-shadow .25s,opacity .25s}
.skm-stem{width:2px;height:clamp(6px,1.3cqw,18px);background:rgba(252,233,208,.75)}
.skm-name{position:absolute;bottom:calc(100% + 10px);left:50%;transform:translate(-50%,6px) scale(.8);opacity:0;white-space:nowrap;background:${C.cream};color:${C.wine};font-weight:700;font-size:clamp(11px,1.15cqw,15px);padding:6px 12px;border-radius:999px;box-shadow:0 8px 20px rgba(10,0,4,.4);transition:opacity .2s,transform .3s cubic-bezier(.3,1.6,.5,1);pointer-events:none}
.skm-pin:hover .skm-badge,.skm-pin:focus-visible .skm-badge,.skm-pin.on .skm-badge{transform:scale(1.7) translateY(-4px);box-shadow:0 0 0 3px ${C.cream},0 14px 28px rgba(10,0,4,.55)}
.skm-pin:hover .skm-name,.skm-pin:focus-visible .skm-name,.skm-pin.on .skm-name{opacity:1;transform:translate(-50%,-2.4cqw) scale(1)}
.skm-pin.dim .skm-badge{opacity:.4}
.skm-callout{position:absolute;left:0;top:0;transform:translateX(-50%);animation:skm-rise .8s cubic-bezier(.3,1.5,.5,1) 2.2s both}
.skm-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;z-index:40}
.skm-lead{stroke:${C.cream};stroke-width:2;opacity:.85}
.skm-card{display:flex;align-items:center;gap:.8cqw;background:${C.gold};color:${C.red};border-radius:1.4cqw;padding:.9cqw 1.6cqw .9cqw 1.1cqw;white-space:nowrap;box-shadow:0 6px 0 ${C.wine},0 14px 30px rgba(10,0,4,.45)}
.skm-card b{display:block;font-weight:800;font-size:clamp(12px,1.9cqw,26px);line-height:1.1}
.skm-card small{display:block;font-weight:700;font-size:clamp(7px,.95cqw,13px);color:${C.wine};letter-spacing:.02em}
.skm-card svg{width:clamp(16px,2.6cqw,36px);height:auto;animation:skm-twinkle 3s ease-in-out infinite}
.skm-legend{position:relative;z-index:2;flex:1 1 300px;display:flex;flex-direction:column;gap:18px}
.skm-h{font-weight:800;font-size:22px;line-height:1.15;margin:0 0 8px}
.skm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px}
.skm-item{display:flex;align-items:center;gap:10px;font-size:14px;line-height:1.25;color:inherit;background:none;border:0;border-radius:10px;padding:5px 6px;margin:0 -6px;text-align:left;cursor:pointer;min-height:40px}
.skm-item:hover,.skm-item:focus-visible,.skm-item.on{background:rgba(252,233,208,.12);outline:none}
.skm-item:focus-visible{box-shadow:0 0 0 2px ${C.gold}}
.skm-item .skm-badge{width:30px;height:30px;font-size:13px;box-shadow:none;flex:none}
.skm-static{display:flex;align-items:center;gap:10px;font-size:14px;min-height:40px}
.skm-route{fill:none;stroke:${C.gold};stroke-width:5;stroke-linecap:round;stroke-dasharray:2 14;animation:skm-walk 1.2s linear infinite}
.skm-ring{transform-box:fill-box;transform-origin:center;animation:skm-ring 2.4s ease-out infinite}
@keyframes skm-open{from{--skm-tilt:0deg;--skm-spin:0deg;transform:rotateX(var(--skm-tilt)) rotateZ(var(--skm-spin)) scale(.9)}to{--skm-tilt:42deg;--skm-spin:-7deg}}
@keyframes skm-sway{from{--skm-spin:-7deg}to{--skm-spin:-2deg}}
@keyframes skm-drop{from{transform:translate(-50%,-140%);opacity:0}to{transform:translate(-50%,0);opacity:1}}
@keyframes skm-rise{from{transform:translate(-50%,30%);opacity:0}to{transform:translate(-50%,0);opacity:1}}
@keyframes skm-twinkle{0%,100%{transform:rotate(0) scale(1)}50%{transform:rotate(18deg) scale(1.12)}}
@keyframes skm-walk{to{stroke-dashoffset:-32}}
@keyframes skm-ring{0%{transform:scale(.4);opacity:.9}100%{transform:scale(2.8);opacity:0}}
@media (max-width:520px){.skm-grid{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.skm *{animation:none!important;transition:none!important}}
`;

function Box({ x, y, w, h, z, color, label, top }) {
  return (
    <div className="skm-box" style={{ left: px(x), top: py(y), width: pw(w), height: ph(h), "--z": `${z}cqw` }}>
      <i className="skm-sideL" style={{ background: color }} />
      <i className="skm-front" style={{ background: color }} />
      <i className="skm-side" style={{ background: color }} />
      <i className="skm-top" style={{ background: top || color }}>{label}</i>
    </div>
  );
}

function MapSvg() {
  return (
    <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} role="img" aria-label="Kaart van Genk-centrum met parkings, betaalzones en het Stadhuis als showlocatie">
      <defs>
        <pattern id="skm-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill={C.blue} />
          <line x1="0" y1="0" x2="0" y2="10" stroke={C.blueLight} strokeWidth="4" />
        </pattern>
      </defs>
      <g fill="url(#skm-hatch)" opacity=".85">
        <path d="M600 520 L740 505 L760 560 L775 680 L700 690 L560 700 L575 610 Z" />
        <path d="M800 470 L1010 470 L1180 520 L1130 640 L1060 700 L1010 790 L915 795 L860 700 L800 690 Z" />
        <path d="M545 1030 L700 1020 L760 1005 L830 1040 L900 1010 L1000 1020 L1080 980 L1150 1020 L1130 1080 L1040 1110 L1030 1320 L940 1330 L830 1340 L810 1240 L720 1290 L650 1260 L620 1140 L575 1130 Z" />
        <path d="M1110 960 L1300 950 L1380 1030 L1370 1080 L1160 1090 L1130 1030 Z" />
        <path d="M130 940 L330 935 L430 960 L440 1040 L280 1060 L205 1100 L160 1030 Z" />
        <path d="M1140 835 L1255 840 L1255 860 L1140 855 Z" />
        <path d="M1375 660 L1420 640 L1400 780 L1370 780 Z" />
      </g>
      <rect x="122" y="852" width="100" height="62" rx="8" fill="#5FA36E" opacity=".55" />
      <rect x="335" y="955" width="125" height="42" rx="8" fill="#5FA36E" opacity=".55" />
      <rect x="1255" y="840" width="265" height="20" rx="6" fill="#5FA36E" opacity=".55" />
      <rect x="1145" y="866" width="185" height="28" rx="14" fill="#8C6F84" opacity=".7" />
      <g fill="none" stroke={C.cream} strokeLinecap="round" strokeLinejoin="round" opacity=".22">
        <g strokeWidth="16">
          <path d="M78 835 L560 822 L1100 822 L1530 818" />
          <path d="M455 380 L385 780 L378 1100 L360 1435" />
          <path d="M400 940 L565 937 L760 935 L1100 940 L1530 960" />
          <path d="M78 1010 L440 1005 L870 1008" />
        </g>
        <g strokeWidth="9">
          <path d="M520 715 L700 685 L770 640 L900 560 L1050 470 L1200 410" />
          <path d="M840 380 L830 560 L790 760 L760 940 L745 1100 L740 1435" />
          <path d="M930 380 L920 560 L925 700 L895 822" />
          <path d="M1110 380 L1000 560 L930 700" />
          <path d="M1200 520 L1130 640 L1010 790" />
          <path d="M575 560 L740 555 M600 630 L720 630 M760 520 L760 690" />
          <path d="M870 1012 L930 1140 L1010 1300 L1040 1435" />
          <path d="M1080 1000 L1300 1060 L1530 1100" />
          <path d="M745 1100 L620 1250 L560 1435" />
          <path d="M800 1130 L1000 1100 M820 1240 L1010 1230 M830 1340 L1030 1320" />
          <path d="M600 1060 L540 1140 L580 1200" />
          <path d="M1300 960 L1300 1180 L1380 1260 M1150 1020 L1150 1180" />
          <path d="M1100 960 L1240 1160 L1530 1200" />
          <path d="M78 1200 L200 1110 M200 1105 L120 1435" />
          <path d="M1400 620 L1380 780" />
          <path d="M125 945 L330 940 L400 940" />
          <path d="M712 763 L700 792 L695 820" />
        </g>
      </g>
      <path d="M78 672 L690 752" stroke={C.cream} strokeWidth="10" opacity=".35" fill="none" />
      <path d="M78 672 L690 752" stroke={C.plum} strokeWidth="6" strokeDasharray="3 7" fill="none" />
      <path d="M590 840 L770 840 L790 765 L860 765 L885 840 L1085 840 L1090 960 L1070 995 L880 1000 L805 990 L745 1000 L742 1100 L700 1100 L692 1000 L595 998 L588 945 Z" fill={C.redBright} opacity=".9" />
      <g fill="none" stroke={C.redBright} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
        <path d="M560 815 L1100 822" /><path d="M400 937 L565 937" /><path d="M440 1005 L870 1008" />
        <path d="M1090 950 L1530 962" /><path d="M870 1012 Q980 1020 1085 965" />
        <path d="M806 700 L790 765" /><path d="M960 795 L1060 770" />
        <path d="M568 815 L563 937" /><path d="M695 820 L680 935" />
      </g>
      <g strokeWidth="9" fill="none">
        {[[568, 815, 22], [695, 820, 22], [895, 822, 22], [1097, 822, 22], [563, 937, 20], [680, 935, 20], [870, 1012, 20]].map(([cx, cy, r]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r={r} stroke={C.redBright} />
            <circle cx={cx} cy={cy} r={r - 13} fill={C.cream} stroke="none" />
          </g>
        ))}
        {[[125, 945], [330, 940], [203, 1105]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="20" stroke={C.blueLight} />)}
      </g>
      <g fontFamily="Open Sans, sans-serif" fontWeight="600" fontSize="15" fill={C.cream} opacity=".75">
        <text x="1238" y="885" textAnchor="middle" fontSize="13" fill={C.plum} opacity="1">MOLENVIJVERPARK</text>
        <text x="160" y="826">EUROPALAAN</text>
        <text x="1240" y="808">EUROPALAAN</text>
        <text x="1330" y="948">MOLENSTRAAT</text>
        <text x="210" y="992">GROTESTRAAT</text>
        <text x="420" y="760" transform="rotate(-82 420 760)">WESTERRING</text>
        <text x="478" y="432">↑ MEEUWEN</text>
        <text x="110" y="1415">↙ DIEPENBEEK</text>
      </g>
      <circle cx="666" cy="733" r="22" fill={C.cream} />
      <rect x="656" y="722" width="20" height="18" rx="4" fill={C.plum} />
      <rect x="659" y="726" width="14" height="6" fill={C.cream} />
      {ROUTES.map((d) => <path key={d} className="skm-route" d={d} />)}
      {/* grondschaduwen van de borden */}
      {PARKINGS.flatMap((p) => p.pts).map(([x, y]) => <ellipse key={`s${x}-${y}`} cx={x} cy={y} rx="16" ry="7" fill="#0a0004" opacity=".45" />)}
      {/* pulserende ringen rond het Stadhuis */}
      <circle className="skm-ring" cx="612" cy="894" r="34" fill="none" stroke={C.gold} strokeWidth="5" />
      <circle className="skm-ring" cx="612" cy="894" r="34" fill="none" stroke={C.gold} strokeWidth="5" style={{ animationDelay: "1.2s" }} />
    </svg>
  );
}

export default function SinterklaasParkingMap3D({ action = null }) {
  const [active, setActive] = useState(null);
  const tiltRef = useRef(null);
  const stageRef = useRef(null);
  const dotRefs = useRef([]);
  const CALLOUT_I = PARKINGS.reduce((n, p) => n + p.pts.length, 0);
  const CARD_I = CALLOUT_I + 1;
  const posRefs = useRef([]);
  const lineRef = useRef(null);
  const endRef = useRef(null);

  // Elk bord heeft een onzichtbaar ankerpunt op de 3D-kaart. Elke frame lezen we de
  // schermpositie van dat punt en zetten we het bord in een platte laag erboven:
  // zo volgen de borden de kanteling, maar komen ze nooit achter een gebouw te zitten.
  useEffect(() => {
    let raf;
    const tick = () => {
      const stage = stageRef.current;
      if (stage) {
        const sr = stage.getBoundingClientRect();
        dotRefs.current.forEach((dot, n) => {
          const pos = posRefs.current[n];
          if (!dot || !pos) return;
          const r = dot.getBoundingClientRect();
          pos.style.transform = `translate3d(${(r.left - sr.left).toFixed(1)}px,${(r.top - sr.top).toFixed(1)}px,0)`;
        });
        const a = dotRefs.current[CALLOUT_I], c = dotRefs.current[CARD_I], line = lineRef.current, end = endRef.current;
        if (a && c && line && end) {
          const ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();
          const x1 = ra.left - sr.left, y1 = ra.top - sr.top, x2 = rc.left - sr.left, y2 = rc.top - sr.top;
          line.setAttribute("x1", x1); line.setAttribute("y1", y1); line.setAttribute("x2", x2); line.setAttribute("y2", y2);
          end.setAttribute("cx", x1); end.setAttribute("cy", y1);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onMove = useCallback((e) => {
    const el = tiltRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.parentElement.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateY(${(nx * 8).toFixed(2)}deg) rotateX(${(-ny * 6).toFixed(2)}deg)`;
  }, []);
  const onLeave = useCallback(() => {
    if (tiltRef.current) tiltRef.current.style.transform = "";
  }, []);

  // Alle punten: eerst de borden, als laatste het showbordje boven het Stadhuis.
  const points = PARKINGS.flatMap((p) => p.pts.map(([x, y]) => ({ p, x, y })));
  const CALLOUT = points.length; // dak van het Stadhuis
  const CARD = points.length + 1; // lege plek onder de Grotestraat, waar het showbordje hangt

  const dots = [
    ...points.map(({ p, x, y }, n) => (
      <span key={`d${p.id}-${x}`} className="skm-dot" ref={(el) => (dotRefs.current[n] = el)} style={{ left: px(x), top: py(y) }} />
    )),
    <span key="dcallout" className="skm-dot" ref={(el) => (dotRefs.current[CALLOUT] = el)} style={{ left: px(612), top: py(894), "--lift": `${STADHUIS.z}cqw` }} />,
    <span key="dcard" className="skm-dot" ref={(el) => (dotRefs.current[CARD] = el)} style={{ left: px(520), top: py(1135) }} />,
  ];

  const pins = points.map(({ p, x, y }, n) => {
    const k = KIND[p.kind];
    const isOn = active === p.id;
    const state = active ? (isOn ? " on" : " dim") : "";
    return (
      <div key={`${p.id}-${x}`} className="skm-pos" ref={(el) => (posRefs.current[n] = el)} style={{ zIndex: isOn ? 2000 : 100 + y }}>
        <div
          className={`skm-pin${state}`}
          style={{ animationDelay: `${(0.9 + n * 0.07).toFixed(2)}s` }}
          onPointerEnter={() => setActive(p.id)}
          onPointerLeave={() => setActive(null)}
        >
          <span className="skm-name">{p.n} · {p.name}</span>
          <span className="skm-badge" style={{ background: k.bg, color: k.fg }}>{p.n}</span>
          <span className="skm-stem" />
        </div>
      </div>
    );
  });

  const LegendItem = ({ p }) => {
    const k = KIND[p.kind];
    return (
      <button
        type="button"
        className={`skm-item${active === p.id ? " on" : ""}`}
        onMouseEnter={() => setActive(p.id)}
        onMouseLeave={() => setActive(null)}
        onFocus={() => setActive(p.id)}
        onBlur={() => setActive(null)}
        aria-label={`Toon ${p.n} ${p.name} op de kaart`}
      >
        <span className="skm-badge" style={{ background: k.bg, color: k.fg }}>{p.n}</span>
        {p.name}
      </button>
    );
  };

  return (
    <section className="skm" aria-label="Parkeerkaart rond het Stadhuis van Genk">
      <style>{CSS}</style>
      {/* Optionele actie (bv. 'Route plannen') bovenaan in hetzelfde vak als de kaart */}
      {action && <div style={{ flexBasis: "100%", display: "flex", justifyContent: "center", position: "relative", zIndex: 3 }}>{action}</div>}

      <div className="skm-stage" ref={stageRef} onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="skm-tiltwrap" ref={tiltRef}>
          <div className="skm-plane">
            <div className="skm-shadow" aria-hidden="true" />
            <div className="skm-slab" aria-hidden="true" />
            <div className="skm-slab r" aria-hidden="true" />
            <div className="skm-svg"><MapSvg /></div>
            <div className="skm-layer" aria-hidden="true">
              {BUILDINGS.map(([label, x, y, w, h, z, color]) => (
                <Box key={label} x={x} y={y} w={w} h={h} z={z} color={color} label={label} />
              ))}
              <Box {...STADHUIS} color={C.cream} top={C.gold} label="" />
              {dots}
            </div>
          </div>
        </div>

        <div className="skm-overlay" aria-hidden="true">
          <svg className="skm-lines">
            <line ref={lineRef} className="skm-lead" />
            <circle ref={endRef} r="5" fill={C.cream} />
          </svg>
          <div className="skm-pos" ref={(el) => (posRefs.current[CARD] = el)} style={{ zIndex: 50 }}>
            <div className="skm-callout">
              <div className="skm-card">
                <svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 16.9 5.9 20.4l1.5-6.8L2.2 9l6.9-.7z" fill={C.redBright} /></svg>
                <div>
                  <b>Hier is de show!</b>
                  <small>STADHUIS · SCHOUWBURG</small>
                </div>
              </div>
            </div>
          </div>
          {pins}
        </div>
      </div>

      <aside className="skm-legend" aria-label="Legende">
        <div>
          <h3 className="skm-h" style={{ color: C.cream }}>Rode betaalzone</h3>
          <div className="skm-static" style={{ fontSize: 16 }}>
            <span style={{ width: 30, height: 22, borderRadius: 6, background: C.redBright, flex: "none" }} />
            Max. 90 minuten (GNK01)
          </div>
        </div>
        <div>
          <h3 className="skm-h" style={{ color: C.gold }}>Gele betaalparkings</h3>
          <div className="skm-grid">
            {PARKINGS.filter((p) => p.kind === "yellow").map((p) => <LegendItem key={p.id} p={p} />)}
          </div>
        </div>
        <div>
          <h3 className="skm-h" style={{ color: C.green }}>Groene gratis parkings</h3>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {PARKINGS.filter((p) => p.kind === "green").map((p) => <LegendItem key={p.id} p={p} />)}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <LegendItem p={PARKINGS.find((p) => p.kind === "permit")} />
          <div className="skm-static">
            <span style={{ width: 30, height: 30, borderRadius: 8, background: C.blue, flex: "none" }} />
            Blauwe zone
          </div>
          <div className="skm-static">
            <svg width="30" height="10" aria-hidden="true">
              <line x1="3" y1="5" x2="27" y2="5" stroke={C.gold} strokeWidth="5" strokeLinecap="round" strokeDasharray="2 8" />
            </svg>
            Wandelroute naar het Stadhuis
          </div>
        </div>
      </aside>
    </section>
  );
}
