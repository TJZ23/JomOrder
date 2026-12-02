function encodeSvg(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export function generateDuitNowQrDataUrl(storeName: string, merchantId = 'MY-JOM-8842'): string {
  const safeName = storeName.replace(/[<>&"']/g, '').slice(0, 26);
  const modules: string[] = [];
  let seed = 0;
  for (let i = 0; i < safeName.length; i++) {
    seed = (seed * 31 + safeName.charCodeAt(i)) % 997;
  }

  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c > 10;
      const inBottomLeft = r > 10 && c < 4;
      const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      if (inTopLeft || inTopRight || inBottomLeft || inCenter) continue;

      const bit = (r * 17 + c * 23 + seed) % 5 === 0 || (r + c + seed) % 3 === 0;
      if (bit) {
        modules.push(
          `<rect x="${44 + c * 11}" y="${84 + r * 11}" width="9" height="9" rx="1.5" fill="#0F172A"/>`
        );
      }
    }
  }

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 310" width="260" height="310">
    <rect width="260" height="310" rx="20" fill="#FFFFFF"/>
    <rect x="0" y="0" width="260" height="62" rx="20" fill="#E11D48"/>
    <rect x="0" y="34" width="260" height="28" fill="#E11D48"/>
    <text x="130" y="31" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="800" fill="#FFFFFF" letter-spacing="0.5">DuitNow QR</text>
    <text x="130" y="50" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="#FFE4E6">MALAYSIA NATIONAL QR</text>

    <rect x="34" y="74" width="192" height="192" rx="14" fill="#FFFFFF" stroke="#F1F5F9" stroke-width="2"/>

    <rect x="44" y="84" width="38" height="38" rx="6" fill="none" stroke="#0F172A" stroke-width="5"/>
    <rect x="54" y="94" width="18" height="18" rx="3" fill="#E11D48"/>

    <rect x="170" y="84" width="38" height="38" rx="6" fill="none" stroke="#0F172A" stroke-width="5"/>
    <rect x="180" y="94" width="18" height="18" rx="3" fill="#E11D48"/>

    <rect x="44" y="210" width="38" height="38" rx="6" fill="none" stroke="#0F172A" stroke-width="5"/>
    <rect x="54" y="220" width="18" height="18" rx="3" fill="#E11D48"/>

    ${modules.join('\n')}

    <rect x="110" y="150" width="34" height="34" rx="8" fill="#E11D48"/>
    <text x="127" y="172" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">QR</text>

    <text x="130" y="284" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#0F172A">${safeName}</text>
    <text x="130" y="299" text-anchor="middle" font-family="monospace" font-size="10" fill="#64748B">${merchantId}</text>
  </svg>`;

  return encodeSvg(svg);
}

export function generateSampleReceiptDataUrl(
  amountText: string,
  referenceNo: string,
  recipientName: string
): string {
  const safeRecipient = recipientName.replace(/[<>&"']/g, '').slice(0, 28);
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440" width="360" height="440">
    <rect width="360" height="440" rx="18" fill="#F8FAFC"/>
    <rect x="16" y="16" width="328" height="408" rx="14" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>

    <rect x="16" y="16" width="328" height="72" rx="14" fill="#059669"/>
    <rect x="16" y="60" width="328" height="28" fill="#059669"/>
    <circle cx="180" cy="48" r="16" fill="#FFFFFF"/>
    <path d="M173 48 l5 5 l10 -10" fill="none" stroke="#059669" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="180" y="79" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">DuitNow QR Payment Successful</text>

    <text x="180" y="128" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#64748B">TOTAL PAID</text>
    <text x="180" y="160" text-anchor="middle" font-family="monospace" font-size="30" font-weight="700" fill="#0F172A">${amountText}</text>

    <line x1="36" y1="184" x2="324" y2="184" stroke="#E2E8F0" stroke-dasharray="5 4"/>

    <text x="36" y="214" font-family="system-ui, sans-serif" font-size="11" fill="#64748B">Recipient</text>
    <text x="324" y="214" text-anchor="end" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#0F172A">${safeRecipient}</text>

    <text x="36" y="246" font-family="system-ui, sans-serif" font-size="11" fill="#64748B">Payment Method</text>
    <text x="324" y="246" text-anchor="end" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="#E11D48">DuitNow QR (MAE / TNG)</text>

    <text x="36" y="278" font-family="system-ui, sans-serif" font-size="11" fill="#64748B">Reference ID</text>
    <text x="324" y="278" text-anchor="end" font-family="monospace" font-size="12" font-weight="600" fill="#0F172A">${referenceNo}</text>

    <text x="36" y="310" font-family="system-ui, sans-serif" font-size="11" fill="#64748B">Status</text>
    <text x="324" y="310" text-anchor="end" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#059669">Completed</text>

    <rect x="36" y="344" width="288" height="54" rx="10" fill="#F1F5F9"/>
    <text x="180" y="368" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#334155">Verified Instant Interbank Transfer</text>
    <text x="180" y="385" text-anchor="middle" font-family="monospace" font-size="10" fill="#64748B">PayNet DuitNow · Instant Settlement</text>
  </svg>`;

  return encodeSvg(svg);
}

export const MATCHA_LATTE_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <defs>
      <linearGradient id="bgM" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ECFDF5"/>
        <stop offset="100%" stop-color="#D1FAE5"/>
      </linearGradient>
    </defs>
    <rect width="400" height="300" fill="url(#bgM)"/>
    <ellipse cx="200" cy="248" rx="82" ry="14" fill="#6EE7B7" opacity="0.5"/>
    <path d="M150 76 L250 76 L232 242 L168 242 Z" fill="#FFFFFF" stroke="#065F46" stroke-width="3" stroke-linejoin="round"/>
    <path d="M164 152 L236 152 L230 238 L170 238 Z" fill="#F8FAFC"/>
    <path d="M155 96 L245 96 L237 156 L163 156 Z" fill="#10B981"/>
    <path d="M153 86 L247 86 L245 102 L155 102 Z" fill="#047857"/>
    <rect x="176" y="110" width="20" height="20" rx="5" fill="#A7F3D0" opacity="0.7" transform="rotate(-10 186 120)"/>
    <rect x="206" y="116" width="18" height="18" rx="4" fill="#A7F3D0" opacity="0.7" transform="rotate(14 215 125)"/>
    <path d="M220 34 L203 145" stroke="#F59E0B" stroke-width="7" stroke-linecap="round"/>
    <text x="200" y="276" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#064E3B">Iced Ceremonial Matcha Latte</text>
  </svg>
`);

export const BROWNIE_BAR_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#FFFBEB"/>
    <ellipse cx="200" cy="228" rx="130" ry="24" fill="#FDE68A"/>
    <rect x="115" y="130" width="170" height="82" rx="10" fill="#451A03"/>
    <rect x="115" y="112" width="170" height="32" rx="8" fill="#78350F"/>
    <path d="M126 126 Q160 116 200 126 T274 126" fill="none" stroke="#92400E" stroke-width="5" stroke-linecap="round"/>
    <circle cx="155" cy="122" r="3" fill="#FEF3C7"/>
    <circle cx="195" cy="126" r="2.5" fill="#FEF3C7"/>
    <circle cx="235" cy="121" r="3" fill="#FEF3C7"/>
    <circle cx="255" cy="129" r="2" fill="#FEF3C7"/>
    <text x="200" y="54" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#78350F">Valrhona Sea Salt Brownie Bar</text>
  </svg>
`);

export const PANDAN_CHEESECAKE_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#F0FDF4"/>
    <ellipse cx="200" cy="228" rx="130" ry="22" fill="#E2E8F0"/>
    <ellipse cx="200" cy="220" rx="124" ry="20" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
    <polygon points="118,210 278,210 278,125 118,162" fill="#34D399"/>
    <polygon points="118,162 278,125 240,104 118,142" fill="#78350F"/>
    <path d="M118 162 Q195 145 278 125" fill="none" stroke="#065F46" stroke-width="3"/>
    <text x="200" y="52" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#065F46">Pandan Burnt Cheesecake Slice</text>
  </svg>
`);

export const VINTAGE_TEE_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#F8FAFC"/>
    <path d="M128 64 L165 54 Q200 72 235 54 L272 64 L310 112 L276 138 L256 116 L256 246 L144 246 L144 116 L124 138 L90 112 Z" fill="#1E293B" stroke="#0F172A" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="200" cy="144" r="32" fill="#F59E0B"/>
    <text x="200" y="149" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#0F172A">90s</text>
    <text x="200" y="276" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#334155">Vintage Oversized Graphic Tee</text>
  </svg>
`);

export const TEXTBOOK_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#F1F5F9"/>
    <rect x="112" y="46" width="184" height="218" rx="10" fill="#CBD5E1"/>
    <rect x="104" y="38" width="184" height="218" rx="10" fill="#0F172A"/>
    <rect x="104" y="38" width="22" height="218" rx="4" fill="#059669"/>
    <text x="206" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="800" fill="#FFFFFF">CALCULUS &amp;</text>
    <text x="206" y="122" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#A7F3D0">LINEAR ALGEBRA</text>
    <path d="M165 182 Q205 135 245 182" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
    <line x1="150" y1="196" x2="262" y2="196" stroke="#475569" stroke-width="2"/>
    <text x="206" y="232" text-anchor="middle" font-family="monospace" font-size="11" fill="#94A3B8">Hardcover · Exam Ready</text>
  </svg>
`);

export const WIRELESS_MOUSE_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#F8FAFC"/>
    <rect x="70" y="65" width="260" height="170" rx="18" fill="#E2E8F0"/>
    <ellipse cx="205" cy="154" rx="44" ry="64" fill="#CBD5E1"/>
    <rect x="160" y="84" width="80" height="128" rx="40" fill="#1E293B"/>
    <line x1="200" y1="84" x2="200" y2="132" stroke="#334155" stroke-width="2"/>
    <rect x="195" y="102" width="10" height="22" rx="5" fill="#94A3B8"/>
    <circle cx="200" cy="144" r="3" fill="#10B981"/>
    <text x="200" y="264" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#475569">Logitech Silent Wireless Mouse</text>
  </svg>
`);

export const PASTRY_BOX_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#FFF7ED"/>
    <rect x="85" y="110" width="230" height="118" rx="14" fill="#FDE68A" stroke="#D97706" stroke-width="2.5"/>
    <ellipse cx="155" cy="150" rx="34" ry="22" fill="#D97706"/>
    <ellipse cx="245" cy="150" rx="34" ry="22" fill="#B45309"/>
    <ellipse cx="200" cy="182" rx="38" ry="24" fill="#F59E0B"/>
    <text x="200" y="54" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#92400E">Artisan Campus Pastry Box</text>
  </svg>
`);
