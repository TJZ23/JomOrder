function encodeSvg(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export function generateDuitNowQrDataUrl(storeName: string, merchantId = 'MY-JOM-8842'): string {
  const safeName = storeName.replace(/[<>&"']/g, '').slice(0, 26);
  // Deterministic crisp QR module grid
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

      const bit = ((r * 17 + c * 23 + seed) % 5 === 0) || ((r + c + seed) % 3 === 0);
      if (bit) {
        modules.push(`<rect x="${44 + c * 11}" y="${84 + r * 11}" width="9" height="9" rx="1.5" fill="#0F172A"/>`);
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

    <!-- Finder squares -->
    <rect x="44" y="84" width="38" height="38" rx="6" fill="none" stroke="#0F172A" stroke-width="5"/>
    <rect x="54" y="94" width="18" height="18" rx="3" fill="#E11D48"/>

    <rect x="170" y="84" width="38" height="38" rx="6" fill="none" stroke="#0F172A" stroke-width="5"/>
    <rect x="180" y="94" width="18" height="18" rx="3" fill="#E11D48"/>

    <rect x="44" y="210" width="38" height="38" rx="6" fill="none" stroke="#0F172A" stroke-width="5"/>
    <rect x="54" y="220" width="18" height="18" rx="3" fill="#E11D48"/>

    ${modules.join('\n')}

    <!-- Center DuitNow emblem -->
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
    <text x="324" y="246" text-anchor="end" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="#E11D48">DuitNow QR (TNG / MAE)</text>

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

export const KUIH_LAPIS_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#FFF7ED"/>
    <ellipse cx="200" cy="228" rx="135" ry="26" fill="#E2E8F0"/>
    <ellipse cx="200" cy="220" rx="130" ry="24" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
    <g transform="translate(105, 110)">
      <rect x="0" y="75" width="110" height="16" rx="3" fill="#FFF1F2"/>
      <rect x="0" y="60" width="110" height="16" rx="3" fill="#FB7185"/>
      <rect x="0" y="45" width="110" height="16" rx="3" fill="#FFF1F2"/>
      <rect x="0" y="30" width="110" height="16" rx="3" fill="#E11D48"/>
      <rect x="0" y="15" width="110" height="16" rx="3" fill="#FFF1F2"/>
      <rect x="0" y="0" width="110" height="16" rx="3" fill="#BE123C"/>
    </g>
    <g transform="translate(185, 128)">
      <rect x="0" y="65" width="105" height="15" rx="3" fill="#FFF1F2"/>
      <rect x="0" y="51" width="105" height="15" rx="3" fill="#FB7185"/>
      <rect x="0" y="37" width="105" height="15" rx="3" fill="#FFF1F2"/>
      <rect x="0" y="23" width="105" height="15" rx="3" fill="#E11D48"/>
      <rect x="0" y="9" width="105" height="15" rx="3" fill="#FFF1F2"/>
      <rect x="0" y="-5" width="105" height="15" rx="3" fill="#BE123C"/>
    </g>
    <text x="200" y="48" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#9F1239">Nyonya Steamed Layer Cake</text>
  </svg>
`);

export const TEXTBOOK_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#F1F5F9"/>
    <rect x="112" y="46" width="184" height="218" rx="10" fill="#CBD5E1"/>
    <rect x="104" y="38" width="184" height="218" rx="10" fill="#0F172A"/>
    <rect x="104" y="38" width="22" height="218" rx="4" fill="#059669"/>
    <text x="206" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#FFFFFF">CALCULUS</text>
    <text x="206" y="126" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="500" fill="#A7F3D0">8th Edition · Engineering</text>
    <path d="M165 182 Q205 135 245 182" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
    <line x1="150" y1="196" x2="262" y2="196" stroke="#475569" stroke-width="2"/>
    <text x="206" y="232" text-anchor="middle" font-family="monospace" font-size="11" fill="#94A3B8">Preloved · Mint Pages</text>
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
    <text x="200" y="264" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#475569">Silent Wireless Mouse</text>
  </svg>
`);

export const ROSE_BOUQUET_ARTWORK = encodeSvg(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#FFF1F2"/>
    <polygon points="150,150 250,150 220,256 180,256" fill="#FDE68A" stroke="#D97706" stroke-width="2"/>
    <path d="M180 256 L220 256 L200 268 Z" fill="#F59E0B"/>
    <circle cx="176" cy="126" r="24" fill="#E11D48"/>
    <circle cx="176" cy="126" r="14" fill="#FB7185"/>
    <circle cx="224" cy="126" r="24" fill="#E11D48"/>
    <circle cx="224" cy="126" r="14" fill="#FB7185"/>
    <circle cx="200" cy="102" r="26" fill="#BE123C"/>
    <circle cx="200" cy="102" r="15" fill="#F43F5E"/>
    <ellipse cx="152" cy="146" rx="16" ry="8" transform="rotate(-25 152 146)" fill="#059669"/>
    <ellipse cx="248" cy="146" rx="16" ry="8" transform="rotate(25 248 146)" fill="#059669"/>
    <text x="200" y="48" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#9F1239">Handmade Crochet Bouquet</text>
  </svg>
`);
