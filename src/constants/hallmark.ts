/**
 * Developer emblem — Ratio Juris (Isrg Rajan).
 * SMIL animations are preserved when rendered in a WebView.
 */
export const HALLMARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Ratio Juris (Isrg Rajan) emblem">
  <title>Ratio Juris (Isrg Rajan)</title>
  <defs>
    <!-- Metallic Gold Gradients -->
    <linearGradient id="goldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF2B2"/>
      <stop offset="28%" stop-color="#E7B53E"/>
      <stop offset="55%" stop-color="#B97B16"/>
      <stop offset="82%" stop-color="#F6D167"/>
      <stop offset="100%" stop-color="#8A5708"/>
    </linearGradient>
    <linearGradient id="goldMetal" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFE999"/>
      <stop offset="45%" stop-color="#DFA52B"/>
      <stop offset="100%" stop-color="#8F5C0A"/>
    </linearGradient>

    <!-- Deep Navy Ring & Parchment Medallion -->
    <radialGradient id="navyRing" cx="38%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#223763"/>
      <stop offset="65%" stop-color="#111D38"/>
      <stop offset="100%" stop-color="#091022"/>
    </radialGradient>
    <radialGradient id="parchment" cx="42%" cy="34%" r="68%">
      <stop offset="0%" stop-color="#FFFDF8"/>
      <stop offset="68%" stop-color="#F4EBD7"/>
      <stop offset="100%" stop-color="#DDD0B4"/>
    </radialGradient>

    <!-- 3D Mascot Jade Shading -->
    <radialGradient id="jadeBody" cx="36%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#3AE3C4"/>
      <stop offset="45%" stop-color="#189B87"/>
      <stop offset="85%" stop-color="#0D5E55"/>
      <stop offset="100%" stop-color="#073D38"/>
    </radialGradient>
    <radialGradient id="mouthCavity" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#1A2644"/>
      <stop offset="70%" stop-color="#0B1120"/>
      <stop offset="100%" stop-color="#050811"/>
    </radialGradient>
    <radialGradient id="eyeSclera" cx="35%" cy="30%" r="68%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="75%" stop-color="#F2ECE0"/>
      <stop offset="100%" stop-color="#CFC6B4"/>
    </radialGradient>
    <radialGradient id="irisGrad" cx="35%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#2A406E"/>
      <stop offset="100%" stop-color="#0B1224"/>
    </radialGradient>
    <linearGradient id="toothGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#DDD3BC"/>
    </linearGradient>

    <!-- 3D Padlock Gradients -->
    <linearGradient id="crimsonLock" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F26B5B"/>
      <stop offset="50%" stop-color="#C9372C"/>
      <stop offset="100%" stop-color="#7D1812"/>
    </linearGradient>
    <linearGradient id="amberLock" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFE07D"/>
      <stop offset="50%" stop-color="#DB961A"/>
      <stop offset="100%" stop-color="#8C5605"/>
    </linearGradient>
    <linearGradient id="steelShackle" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#D4DCE8"/>
      <stop offset="50%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#9BA8BC"/>
    </linearGradient>

    <!-- Soft Drop Shadow -->
    <filter id="softShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#091022" flood-opacity="0.32"/>
    </filter>
    <filter id="innerGlow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.25"/>
    </filter>

    <!-- Curved Text Paths -->
    <path id="topArc" d="M 60 256 A 196 196 0 0 1 452 256"/>
    <path id="botArc" d="M 34 256 A 222 222 0 0 0 478 256"/>

    <!-- Reusable 3D Padlock Symbols -->
    <g id="lockRed">
      <rect x="-24" y="-24" width="48" height="48" rx="11" fill="url(#crimsonLock)" stroke="#0B1326" stroke-width="3.5"/>
      <rect x="-20" y="-20" width="40" height="40" rx="8" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
      <path d="M -9 -2 V -10 A 9 9 0 0 1 9 -10 V -2" fill="none" stroke="url(#steelShackle)" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="-13" y="-3" width="26" height="20" rx="4" fill="#FFFDF8" stroke="#0B1326" stroke-width="2"/>
      <circle cx="0" cy="6" r="3.4" fill="#111D38"/>
      <path d="M -1.5 7 L 1.5 7 L 2.2 12 L -2.2 12 Z" fill="#111D38"/>
    </g>
    <g id="lockGold">
      <rect x="-24" y="-24" width="48" height="48" rx="11" fill="url(#amberLock)" stroke="#0B1326" stroke-width="3.5"/>
      <rect x="-20" y="-20" width="40" height="40" rx="8" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
      <path d="M -9 -2 V -10 A 9 9 0 0 1 9 -10 V -2" fill="none" stroke="url(#steelShackle)" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="-13" y="-3" width="26" height="20" rx="4" fill="#FFFDF8" stroke="#0B1326" stroke-width="2"/>
      <circle cx="0" cy="6" r="3.4" fill="#111D38"/>
      <path d="M -1.5 7 L 1.5 7 L 2.2 12 L -2.2 12 Z" fill="#111D38"/>
    </g>
  </defs>

  <!-- Outer Gold Coin Rim & Navy Seal -->
  <circle cx="256" cy="256" r="250" fill="url(#goldBezel)" filter="url(#softShadow)"/>
  <circle cx="256" cy="256" r="243" fill="url(#navyRing)"/>
  <circle cx="256" cy="256" r="236" fill="none" stroke="url(#goldBezel)" stroke-width="2" stroke-dasharray="4 6" opacity="0.65"/>

  <!-- Inner Parchment Medallion -->
  <circle cx="256" cy="256" r="182" fill="url(#parchment)" stroke="url(#goldBezel)" stroke-width="6"/>
  <circle cx="256" cy="256" r="174" fill="none" stroke="#B97B16" stroke-width="1.2" opacity="0.45"/>

  <!-- Engraved Seal Typography -->
  <g font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="34" fill="url(#goldBezel)" letter-spacing="7" text-anchor="middle">
    <text><textPath href="#topArc" startOffset="50%">RATIO JURIS</textPath></text>
    <text><textPath href="#botArc" startOffset="50%">ISRG RAJAN</textPath></text>
  </g>
  <g fill="url(#goldBezel)">
    <circle cx="46" cy="256" r="6"/>
    <circle cx="466" cy="256" r="6"/>
  </g>

  <!-- Center Emblem Scene -->
  <g transform="translate(256 264) scale(0.92) translate(-256 -256)">

    <!-- Animated Scales of Justice -->
    <g transform="translate(0 -18)" filter="url(#innerGlow)">
      <path d="M 256 178 V 102" stroke="url(#goldMetal)" stroke-width="7" stroke-linecap="round"/>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-5 256 102;5 256 102;-5 256 102" dur="3.4s" repeatCount="indefinite"/>
        <path d="M 192 114 Q 256 102 320 114" fill="none" stroke="url(#goldMetal)" stroke-width="6" stroke-linecap="round"/>
        <path d="M 194 114 L 175 150 M 194 114 L 213 150 M 318 114 L 299 150 M 318 114 L 337 150" stroke="#7A4E05" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 171 150 H 217 Q 212 169 194 169 T 171 150 Z" fill="url(#goldMetal)" stroke="#0B1326" stroke-width="2.5"/>
        <path d="M 295 150 H 341 Q 336 169 318 169 T 295 150 Z" fill="url(#goldMetal)" stroke="#0B1326" stroke-width="2.5"/>
        <circle cx="256" cy="102" r="8.5" fill="url(#goldBezel)" stroke="#0B1326" stroke-width="2.5"/>
      </g>
    </g>

    <!-- Sculpted Jade Mascot Body -->
    <g filter="url(#softShadow)">
      <path d="M 256 140 C 334 140 382 194 382 268 C 382 344 334 392 256 392 C 178 392 130 344 130 268 C 130 194 178 140 256 140 Z"
            fill="url(#jadeBody)" stroke="#091022" stroke-width="5.5"/>
      <!-- Specular Forehead Highlight -->
      <ellipse cx="222" cy="172" rx="46" ry="18" fill="#FFFFFF" opacity="0.16" transform="rotate(-14 222 172)"/>
    </g>

    <!-- Animated Chomping Jaw & Devoured Padlock -->
    <g transform="translate(256 274)">
      <g>
        <animateTransform attributeName="transform" type="scale" values="1 1;1 0.54;1 1" dur="0.85s" repeatCount="indefinite"/>
        <g transform="translate(-256 -274)">
          <path d="M 154 264 Q 256 292 358 264 Q 350 369 256 372 Q 162 369 154 264 Z"
                fill="url(#mouthCavity)" stroke="#091022" stroke-width="5" stroke-linejoin="round"/>
          <!-- Padlock inside mouth -->
          <use href="#lockRed" transform="translate(262 315) rotate(16) scale(1.08)"/>
          <!-- Upper & Lower Sculpted Teeth -->
          <g fill="url(#toothGrad)" stroke="#091022" stroke-width="3.2" stroke-linejoin="round">
            <path d="M 166 268 L 183 298 L 198 273 L 216 306 L 234 276 L 254 310 L 274 277 L 293 308 L 310 276 L 327 301 L 344 269 Q 256 290 166 268 Z"/>
            <path d="M 192 346 L 211 322 L 228 355 L 250 333 L 270 361 L 292 332 L 309 354 L 324 337 Q 296 369 256 371 Q 218 369 192 346 Z"/>
          </g>
        </g>
      </g>
    </g>

    <!-- Expressive 3D Eyes with Blink -->
    <g transform="translate(256 218)">
      <g>
        <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.08;1 1;1 1" dur="3.4s" repeatCount="indefinite"/>
        <g transform="translate(-256 -218)">
          <circle cx="212" cy="218" r="28" fill="url(#eyeSclera)" stroke="#091022" stroke-width="5"/>
          <circle cx="300" cy="218" r="28" fill="url(#eyeSclera)" stroke="#091022" stroke-width="5"/>
          <circle cx="219" cy="222" r="13" fill="url(#irisGrad)"/>
          <circle cx="293" cy="222" r="13" fill="url(#irisGrad)"/>
          <!-- Eye Catchlights -->
          <circle cx="214" cy="216" r="4.2" fill="#FFFFFF"/>
          <circle cx="288" cy="216" r="4.2" fill="#FFFFFF"/>
          <circle cx="223" cy="227" r="2" fill="#FFFFFF" opacity="0.7"/>
          <circle cx="297" cy="227" r="2" fill="#FFFFFF" opacity="0.7"/>
        </g>
      </g>
    </g>

    <!-- Sculpted Brow Ridge -->
    <path d="M 176 180 Q 208 188 238 200 M 336 180 Q 304 188 274 200"
          fill="none" stroke="#091022" stroke-width="9" stroke-linecap="round"/>

    <!-- Flying Proprietary Padlocks Being Devoured -->
    <g>
      <animateTransform attributeName="transform" type="translate" values="108 228;256 306" dur="3.2s" repeatCount="indefinite" begin="-3.2s"/>
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.82;1" dur="3.2s" repeatCount="indefinite" begin="-3.2s"/>
      <g><animateTransform attributeName="transform" type="scale" values="0.85;0.24" dur="3.2s" repeatCount="indefinite" begin="-3.2s"/>
        <use href="#lockRed" transform="rotate(-22)"/>
      </g>
    </g>
    <g>
      <animateTransform attributeName="transform" type="translate" values="404 248;256 306" dur="3.2s" repeatCount="indefinite" begin="-2.4s"/>
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.82;1" dur="3.2s" repeatCount="indefinite" begin="-2.4s"/>
      <g><animateTransform attributeName="transform" type="scale" values="0.85;0.24" dur="3.2s" repeatCount="indefinite" begin="-2.4s"/>
        <use href="#lockGold" transform="rotate(26)"/>
      </g>
    </g>
    <g>
      <animateTransform attributeName="transform" type="translate" values="126 340;256 306" dur="3.2s" repeatCount="indefinite" begin="-1.6s"/>
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.82;1" dur="3.2s" repeatCount="indefinite" begin="-1.6s"/>
      <g><animateTransform attributeName="transform" type="scale" values="0.65;0.2" dur="3.2s" repeatCount="indefinite" begin="-1.6s"/>
        <use href="#lockGold" transform="rotate(18)"/>
      </g>
    </g>
    <g>
      <animateTransform attributeName="transform" type="translate" values="386 344;256 306" dur="3.2s" repeatCount="indefinite" begin="-0.8s"/>
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.82;1" dur="3.2s" repeatCount="indefinite" begin="-0.8s"/>
      <g><animateTransform attributeName="transform" type="scale" values="0.65;0.2" dur="3.2s" repeatCount="indefinite" begin="-0.8s"/>
        <use href="#lockRed" transform="rotate(-18)"/>
      </g>
    </g>
  </g>
</svg>`;
