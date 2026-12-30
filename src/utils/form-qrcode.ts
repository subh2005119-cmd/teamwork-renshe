import {
  DEFAULT_FORM_HEADER_CONFIG,
  OFFICIAL_FORM_TEMPLATES,
  OfficialFormTemplate,
} from '@/data/official-form-templates';

export type FormQrPrivacyMode = 'masked' | 'full';
export type FormQrDensityLevel = 'optimal' | 'good' | 'summary';
export type FormQrContentFormat = 'text' | 'url';

export interface FormSnapshotInput {
  template: OfficialFormTemplate;
  agencyTitle: string;
  regionCode: string;
  applicantName: string;
  applicantIdCard: string;
  applicantIdentity: string;
  applyDate: string;
  fieldValues: Record<string, string>;
  tableRows?: string[][];
}

export interface BuildFormQrOptions {
  privacyMode?: FormQrPrivacyMode;
  contentFormat?: FormQrContentFormat;
  verifyBaseUrl?: string;
  useHashRouter?: boolean;
  basePath?: string;
}

export interface EncodedFormQrResult {
  serialNo: string;
  contentHash: string;
  qrValue: string;
  plainText: string;
  verifyUrl: string;
  verifyPath: string;
  encodedParam: string;
  byteLength: number;
  errorLevel: 'M' | 'L';
  density: FormQrDensityLevel;
  privacyMode: FormQrPrivacyMode;
  contentFormat: FormQrContentFormat;
  truncated: boolean;
  filledFieldCount: number;
  filledRowCount: number;
  isLocalhostUrl: boolean;
}

export interface DecodedFormFieldItem {
  key: string;
  label: string;
  value: string;
}

export type DecodedFormQrResult =
  | {
      ok: true;
      protocolVersion: 1;
      serialNo: string;
      template: OfficialFormTemplate;
      agencyTitle: string;
      regionCode: string;
      applicantName: string;
      applicantIdCard: string;
      applicantIdentity: string;
      applyDate: string;
      fields: DecodedFormFieldItem[];
      tableTitle?: string;
      tableColumns?: string[];
      tableRows: string[][];
      privacyMode: FormQrPrivacyMode;
      truncated: boolean;
      checksumValid: boolean;
    }
  | {
      ok: false;
      error: string;
    };

interface CompactWirePayload {
  v: 1;
  c: string;
  m: 0 | 1; // 0 = masked, 1 = full
  s: string; // 4-char Base36 content signature (reconstructs 22-char serialNo)
  ag?: string;
  rg?: string;
  ap: [string, string, number, string];
  f?: Record<string, string>;
  r?: string[][];
  tr?: 1;
}

const OPTIMAL_QR_BYTES = 420;
const MAX_QR_BYTES = 660;
const MAX_DECOMPRESSED_BYTES = 32768;

const NAME_KEYS = new Set(['name', 'bankAccountName', 'contactName', 'contact']);
const ID_CARD_KEYS = new Set(['idCard']);
const PHONE_KEYS = new Set(['phone', 'contactPhone', 'origTel']);
const BANK_KEYS = new Set(['bankAccountNo']);
const ADDRESS_KEYS = new Set([
  'address',
  'hukouAddress',
  'usualAddress',
  'residence',
  'usualPlace',
]);

export function maskPersonName(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  const chars = Array.from(val);
  if (chars.length === 1) return '*';
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${'*'.repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}

export function maskIdCard(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  if (val.length >= 15) {
    return `${val.slice(0, 4)}${'*'.repeat(val.length - 8)}${val.slice(-4)}`;
  }
  if (val.length >= 6) {
    return `${val.slice(0, 2)}${'*'.repeat(val.length - 4)}${val.slice(-2)}`;
  }
  return '*'.repeat(val.length);
}

export function maskPhone(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  if (val.length >= 11) {
    return `${val.slice(0, 3)}****${val.slice(-4)}`;
  }
  if (val.length >= 7) {
    return `${val.slice(0, 2)}***${val.slice(-2)}`;
  }
  return val;
}

export function maskBankAccount(raw: string): string {
  const val = raw.trim().replace(/\s+/g, '');
  if (!val) return '';
  if (val.length <= 4) return '*'.repeat(val.length);
  return `**** **** ${val.slice(-4)}`;
}

export function maskAddress(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  const chars = Array.from(val);
  if (chars.length <= 6) return val;
  return `${chars.slice(0, 6).join('')}******`;
}

export function maskFieldValue(key: string, raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  if (NAME_KEYS.has(key)) return maskPersonName(val);
  if (ID_CARD_KEYS.has(key)) return maskIdCard(val);
  if (PHONE_KEYS.has(key)) return maskPhone(val);
  if (BANK_KEYS.has(key)) return maskBankAccount(val);
  if (ADDRESS_KEYS.has(key)) return maskAddress(val);
  return val;
}

function maskTableRows(
  template: OfficialFormTemplate,
  rows: string[][],
  privacyMode: FormQrPrivacyMode,
): string[][] {
  const nonEmpty = rows
    .map((row) => row.map((cell) => cell.trim()))
    .filter((row) => row.slice(1).some((cell) => cell.length > 0));

  if (privacyMode === 'full') return nonEmpty;

  return nonEmpty.map((row) => {
    const next = [...row];
    if (template.id === 'form-social-80') {
      if (next[1]) next[1] = maskPersonName(next[1]);
      if (next[3]) next[3] = maskIdCard(next[3]);
      if (next[7]) next[7] = maskPhone(next[7]);
    } else if (template.id === 'form-social-89') {
      const itemLabel = next[4] || '';
      if (/证件号码|身份证/.test(itemLabel)) {
        if (next[5]) next[5] = maskIdCard(next[5]);
        if (next[6]) next[6] = maskIdCard(next[6]);
      } else if (/姓名/.test(itemLabel)) {
        if (next[5]) next[5] = maskPersonName(next[5]);
        if (next[6]) next[6] = maskPersonName(next[6]);
      } else if (/手机|电话/.test(itemLabel)) {
        if (next[5]) next[5] = maskPhone(next[5]);
        if (next[6]) next[6] = maskPhone(next[6]);
      }
    }
    return next;
  });
}

// Fast deterministic 32-bit FNV-1a hash encoded as 4-char uppercase Base36
function fnv1aHash32(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function computeSignature4(canonical: string): string {
  const h = fnv1aHash32(canonical);
  return (h % 1679616).toString(36).toUpperCase().padStart(4, '0');
}

function computeHash8(canonical: string): string {
  const h1 = fnv1aHash32(canonical);
  const h2 = fnv1aHash32(`${canonical}#rs-qr-v1`);
  return (
    h1.toString(16).padStart(8, '0').slice(0, 4) +
    h2.toString(16).padStart(8, '0').slice(0, 4)
  ).toUpperCase();
}

function toUtf8Bytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function fromUtf8Bytes(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const normalized = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

// Lightweight lossless byte-level LZSS compressor (window 255, match length 3..18)
function lzCompress(input: Uint8Array): Uint8Array {
  const out: number[] = [];
  let i = 0;
  while (i < input.length) {
    const flagIndex = out.length;
    out.push(0);
    let flags = 0;
    for (let bit = 0; bit < 8 && i < input.length; bit += 1) {
      let bestLen = 0;
      let bestDist = 0;
      const winStart = Math.max(0, i - 255);
      const maxLen = Math.min(18, input.length - i);
      if (maxLen >= 3) {
        for (let j = i - 1; j >= winStart; j -= 1) {
          let len = 0;
          while (len < maxLen && input[j + len] === input[i + len]) {
            len += 1;
          }
          if (len >= 3 && len > bestLen) {
            bestLen = len;
            bestDist = i - j;
            if (bestLen === maxLen) break;
          }
        }
      }
      if (bestLen >= 3) {
        flags |= 1 << bit;
        out.push(bestDist, bestLen - 3);
        i += bestLen;
      } else {
        out.push(input[i]);
        i += 1;
      }
    }
    out[flagIndex] = flags;
  }
  return new Uint8Array(out);
}

function lzDecompress(input: Uint8Array): Uint8Array {
  const out: number[] = [];
  let i = 0;
  while (i < input.length) {
    const flags = input[i];
    i += 1;
    for (let bit = 0; bit < 8 && i < input.length; bit += 1) {
      if ((flags & (1 << bit)) !== 0) {
        if (i + 1 >= input.length) {
          throw new Error('压缩数据不完整');
        }
        const dist = input[i];
        const len = input[i + 1] + 3;
        i += 2;
        if (dist === 0 || dist > out.length) {
          throw new Error('压缩偏移非法');
        }
        const start = out.length - dist;
        for (let k = 0; k < len; k += 1) {
          out.push(out[start + k]);
          if (out.length > MAX_DECOMPRESSED_BYTES) {
            throw new Error('解压数据超过安全上限');
          }
        }
      } else {
        out.push(input[i]);
        i += 1;
        if (out.length > MAX_DECOMPRESSED_BYTES) {
          throw new Error('解压数据超过安全上限');
        }
      }
    }
  }
  return new Uint8Array(out);
}

function encodeWireToParam(wire: CompactWirePayload): string {
  const jsonBytes = toUtf8Bytes(JSON.stringify(wire));
  const rawEncoded = `r.${bytesToBase64Url(jsonBytes)}`;
  const compressedBytes = lzCompress(jsonBytes);
  const lzEncoded = `z.${bytesToBase64Url(compressedBytes)}`;
  return lzEncoded.length < rawEncoded.length ? lzEncoded : rawEncoded;
}

function decodeParamToWire(param: string): CompactWirePayload {
  const trimmed = param.trim();
  let bytes: Uint8Array;
  if (trimmed.startsWith('z.')) {
    bytes = lzDecompress(base64UrlToBytes(trimmed.slice(2)));
  } else if (trimmed.startsWith('r.')) {
    bytes = base64UrlToBytes(trimmed.slice(2));
  } else {
    throw new Error('二维码协议前缀不受支持');
  }
  const parsed = JSON.parse(fromUtf8Bytes(bytes)) as Partial<CompactWirePayload>;
  if (
    parsed.v !== 1 ||
    typeof parsed.c !== 'string' ||
    typeof parsed.s !== 'string' ||
    !Array.isArray(parsed.ap) ||
    parsed.ap.length !== 4
  ) {
    throw new Error('二维码内容格式损坏');
  }
  return parsed as CompactWirePayload;
}

function canonicalPayloadForSign(wire: Omit<CompactWirePayload, 's'>): string {
  return JSON.stringify({
    v: wire.v,
    c: wire.c,
    m: wire.m,
    ag: wire.ag || '',
    rg: wire.rg || '',
    ap: wire.ap,
    f: wire.f || {},
    r: wire.r || [],
    tr: wire.tr || 0,
  });
}

function formatSerialNo(
  regionCode: string,
  applyDate: string,
  templateCode: string,
  sig4: string,
): string {
  const dateCompact = (applyDate || '20260101')
    .replace(/[^0-9]/g, '')
    .slice(0, 8)
    .padEnd(8, '0');
  const region6 = regionCode
    .replace(/[^0-9A-Za-z]/g, '')
    .slice(0, 6)
    .padEnd(6, '0');
  const code4 = templateCode.padStart(4, '0').slice(-4);
  return `${region6}${dateCompact}${code4}${sig4.toUpperCase()}`;
}

function resolveBaseOrigin(
  customBaseUrl: string | undefined,
  useHashRouter: boolean,
  configuredBasePath?: string,
): {
  baseOrigin: string;
  isLocalhost: boolean;
} {
  const cleaned = (customBaseUrl || '').trim().replace(/\/+$/, '');
  let origin = cleaned;
  if (!origin && typeof window !== 'undefined' && window.location?.origin) {
    if (useHashRouter) {
      const pathname = window.location.pathname || '/';
      const basePath =
        pathname === '/'
          ? ''
          : pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '');
      origin = `${window.location.origin}${basePath}`;
    } else {
      const envBase =
        configuredBasePath ??
        ((typeof import.meta !== 'undefined' &&
          (import.meta as any).env?.VITE_BASE_URL) ||
          '/');
      const normalizedBase =
        envBase === '/' ? '' : `/${String(envBase).replace(/^\/+|\/+$/g, '')}`;
      origin = `${window.location.origin}${normalizedBase}`;
    }
  }
  if (!origin) {
    origin = 'https://renshe.local';
  }
  const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(
    origin,
  );
  return { baseOrigin: origin, isLocalhost };
}

function buildPlainTextSummary(
  input: FormSnapshotInput,
  serialNo: string,
  privacyMode: FormQrPrivacyMode,
  maxBytes = 420,
): { text: string; truncated: boolean } {
  const { template } = input;
  const rawName = input.applicantName.trim();
  const rawIdCard = input.applicantIdCard.trim();
  const safeName =
    privacyMode === 'masked' ? maskPersonName(rawName) : rawName;
  const safeIdCard =
    privacyMode === 'masked' ? maskIdCard(rawIdCard) : rawIdCard;

  const headerLines = [
    `人社业务申请单(${privacyMode === 'masked' ? '脱敏' : '完整'})`,
    `流水号:${serialNo}`,
    `事项:${template.matterName}(#${template.code})`,
    `申办人:${safeName || '未填'}(${input.applicantIdentity})`,
    ...(safeIdCard ? [`证件号:${safeIdCard}`] : []),
    `日期:${input.applyDate || '未填'}`,
  ];

  const fieldLines: string[] = [];
  template.fields.forEach((field) => {
    const rawVal = (input.fieldValues[field.key] || '').trim();
    if (!rawVal) return;
    // Skip fields already shown in applicant header to keep QR sparse
    if (
      (field.key === 'name' && rawVal === rawName) ||
      (field.key === 'idCard' && rawVal === rawIdCard)
    ) {
      return;
    }
    const val =
      privacyMode === 'masked' ? maskFieldValue(field.key, rawVal) : rawVal;
    fieldLines.push(`${field.label}:${val}`);
  });

  const safeRows = maskTableRows(template, input.tableRows || [], privacyMode);
  const rowLines: string[] = [];
  if (safeRows.length > 0 && template.tableColumns) {
    safeRows.forEach((row, idx) => {
      const cells = template.tableColumns!
        .slice(1)
        .map((col, cIdx) => (row[cIdx + 1] ? `${col}:${row[cIdx + 1]}` : ''))
        .filter(Boolean);
      if (cells.length > 0) {
        rowLines.push(`明细${idx + 1}:${cells.join('/')}`);
      }
    });
  }

  const lines = [...headerLines];
  let truncated = false;
  const candidateLines = [...fieldLines, ...rowLines];
  for (const line of candidateLines) {
    const next = [...lines, line].join('\n');
    if (toUtf8Bytes(next).length > maxBytes) {
      truncated = true;
      break;
    }
    lines.push(line);
  }
  if (truncated) {
    lines.push('(其余见纸质单)');
  }
  return { text: lines.join('\n'), truncated };
}

function buildCompactWire(
  input: FormSnapshotInput,
  privacyMode: FormQrPrivacyMode,
  limits?: { maxFields?: number; maxRows?: number; truncated?: boolean },
): {
  wire: CompactWirePayload;
  serialNo: string;
  contentHash: string;
  filledFieldCount: number;
  filledRowCount: number;
} {
  const { template } = input;
  const effectiveRegion = (
    input.regionCode ||
    template.defaultRegionCode ||
    DEFAULT_FORM_HEADER_CONFIG.regionCode
  ).trim();
  const effectiveAgency = (
    input.agencyTitle || DEFAULT_FORM_HEADER_CONFIG.agencyTitle
  ).trim();

  const rawName = input.applicantName.trim();
  const rawIdCard = input.applicantIdCard.trim();
  const safeName =
    privacyMode === 'masked' ? maskPersonName(rawName) : rawName;
  const safeIdCard =
    privacyMode === 'masked' ? maskIdCard(rawIdCard) : rawIdCard;
  const identityIdx = Math.max(
    0,
    template.applicantIdentities.indexOf(input.applicantIdentity),
  );
  const safeDate = input.applyDate.trim();

  const compactFields: Record<string, string> = {};
  let totalFilledFields = 0;

  template.fields.forEach((field, idx) => {
    const rawVal = (input.fieldValues[field.key] || '').trim();
    if (!rawVal) return;
    totalFilledFields += 1;
    if (limits?.maxFields !== undefined && Object.keys(compactFields).length >= limits.maxFields) {
      return;
    }

    const processed =
      privacyMode === 'masked' ? maskFieldValue(field.key, rawVal) : rawVal;

    if (processed && processed === safeName) {
      compactFields[String(idx)] = '$n';
    } else if (processed && processed === safeIdCard) {
      compactFields[String(idx)] = '$i';
    } else if (processed && processed === safeDate) {
      compactFields[String(idx)] = '$d';
    } else if (field.options && field.options.includes(processed)) {
      compactFields[String(idx)] = `@${field.options.indexOf(processed)}`;
    } else {
      compactFields[String(idx)] = processed;
    }
  });

  const allSafeRows = maskTableRows(template, input.tableRows || [], privacyMode);
  const rowsToInclude =
    limits?.maxRows !== undefined
      ? allSafeRows.slice(0, limits.maxRows)
      : allSafeRows;

  const unsignedWire: Omit<CompactWirePayload, 's'> = {
    v: 1,
    c: template.code,
    m: privacyMode === 'full' ? 1 : 0,
    ap: [safeName, safeIdCard, identityIdx, safeDate],
  };

  if (effectiveAgency !== DEFAULT_FORM_HEADER_CONFIG.agencyTitle) {
    unsignedWire.ag = effectiveAgency;
  }
  const defaultTplRegion =
    template.defaultRegionCode || DEFAULT_FORM_HEADER_CONFIG.regionCode;
  if (effectiveRegion !== defaultTplRegion) {
    unsignedWire.rg = effectiveRegion;
  }
  if (Object.keys(compactFields).length > 0) {
    unsignedWire.f = compactFields;
  }
  if (rowsToInclude.length > 0) {
    unsignedWire.r = rowsToInclude;
  }
  if (limits?.truncated) {
    unsignedWire.tr = 1;
  }

  const canonical = canonicalPayloadForSign(unsignedWire);
  const sig4 = computeSignature4(canonical);
  const contentHash = computeHash8(canonical);
  const serialNo = formatSerialNo(effectiveRegion, safeDate, template.code, sig4);

  return {
    wire: { ...unsignedWire, s: sig4 },
    serialNo,
    contentHash,
    filledFieldCount: totalFilledFields,
    filledRowCount: allSafeRows.length,
  };
}

export function buildFormQrPayload(
  input: FormSnapshotInput,
  options: BuildFormQrOptions = {},
): EncodedFormQrResult {
  const privacyMode: FormQrPrivacyMode = options.privacyMode || 'masked';
  const useHashRouter =
    options.useHashRouter ??
    (typeof import.meta !== 'undefined' &&
      (import.meta as any).env?.VITE_USE_HASH_ROUTER === 'true');
  const { baseOrigin, isLocalhost } = resolveBaseOrigin(
    options.verifyBaseUrl,
    useHashRouter,
    options.basePath,
  );
  const contentFormat: FormQrContentFormat =
    options.contentFormat || (isLocalhost ? 'text' : 'url');

  const buildUrl = (param: string) => {
    const verifyPath = `/form-verify?d=${param}`;
    const verifyUrl = useHashRouter
      ? `${baseOrigin}/#${verifyPath}`
      : `${baseOrigin}${verifyPath}`;
    return { verifyPath, verifyUrl };
  };

  let built = buildCompactWire(input, privacyMode);
  let encodedParam = encodeWireToParam(built.wire);
  let urls = buildUrl(encodedParam);
  let urlTruncated = false;

  if (urls.verifyUrl.length > MAX_QR_BYTES) {
    // Stage 1: trim table rows first
    const stage1 = buildCompactWire(input, privacyMode, {
      maxRows: 3,
      truncated: built.filledRowCount > 3,
    });
    const param1 = encodeWireToParam(stage1.wire);
    const urls1 = buildUrl(param1);
    if (urls1.verifyUrl.length <= MAX_QR_BYTES) {
      built = stage1;
      encodedParam = param1;
      urls = urls1;
      urlTruncated = Boolean(stage1.wire.tr);
    } else {
      // Stage 2: compact core summary mode to guarantee scannability
      const stage2 = buildCompactWire(input, privacyMode, {
        maxFields: 8,
        maxRows: 2,
        truncated: true,
      });
      built = stage2;
      encodedParam = encodeWireToParam(stage2.wire);
      urls = buildUrl(encodedParam);
      urlTruncated = true;
    }
  }

  const plainResult = buildPlainTextSummary(input, built.serialNo, privacyMode);
  const qrValue =
    contentFormat === 'text' ? plainResult.text : urls.verifyUrl;
  const truncated =
    contentFormat === 'text' ? plainResult.truncated : urlTruncated;
  const byteLength = toUtf8Bytes(qrValue).length;
  const errorLevel: 'M' | 'L' = byteLength > 300 ? 'L' : 'M';

  let density: FormQrDensityLevel = 'optimal';
  if (truncated || byteLength > MAX_QR_BYTES) {
    density = 'summary';
  } else if (byteLength > OPTIMAL_QR_BYTES) {
    density = 'good';
  }

  return {
    serialNo: built.serialNo,
    contentHash: built.contentHash,
    qrValue,
    plainText: plainResult.text,
    verifyUrl: urls.verifyUrl,
    verifyPath: urls.verifyPath,
    encodedParam,
    byteLength,
    errorLevel,
    density,
    privacyMode,
    contentFormat,
    truncated,
    filledFieldCount: built.filledFieldCount,
    filledRowCount: built.filledRowCount,
    isLocalhostUrl: isLocalhost,
  };
}

export function decodeFormQrPayload(encodedParam: string): DecodedFormQrResult {
  if (!encodedParam || !encodedParam.trim()) {
    return { ok: false, error: '未检测到二维码核验参数，请重新扫描业务申请单右上角二维码。' };
  }
  try {
    const wire = decodeParamToWire(encodedParam);
    const template = OFFICIAL_FORM_TEMPLATES.find((t) => t.code === wire.c);
    if (!template) {
      return { ok: false, error: `未找到制式编号 #${wire.c} 对应的申请单模板。` };
    }

    const { s, ...unsignedWire } = wire;
    const expectedSig4 = computeSignature4(canonicalPayloadForSign(unsignedWire));
    const checksumValid = s.toUpperCase() === expectedSig4;

    const [applicantName, applicantIdCard, identityIdx, applyDate] = wire.ap;
    const applicantIdentity =
      template.applicantIdentities[identityIdx] ||
      template.applicantIdentities[0] ||
      '申请人本人';

    const agencyTitle = wire.ag || DEFAULT_FORM_HEADER_CONFIG.agencyTitle;
    const regionCode =
      wire.rg || template.defaultRegionCode || DEFAULT_FORM_HEADER_CONFIG.regionCode;
    const serialNo = formatSerialNo(regionCode, applyDate, template.code, s);

    const rawFieldMap = wire.f || {};
    const fields: DecodedFormFieldItem[] = template.fields.map((field, idx) => {
      const token = rawFieldMap[String(idx)];
      let value = '';
      if (token === '$n') {
        value = applicantName;
      } else if (token === '$i') {
        value = applicantIdCard;
      } else if (token === '$d') {
        value = applyDate;
      } else if (typeof token === 'string' && token.startsWith('@') && field.options) {
        const optIdx = Number(token.slice(1));
        value = field.options[optIdx] ?? token;
      } else if (typeof token === 'string') {
        value = token;
      }
      return { key: field.key, label: field.label, value };
    });

    return {
      ok: true,
      protocolVersion: 1,
      serialNo,
      template,
      agencyTitle,
      regionCode,
      applicantName,
      applicantIdCard,
      applicantIdentity,
      applyDate,
      fields,
      tableTitle: template.tableTitle,
      tableColumns: template.tableColumns,
      tableRows: Array.isArray(wire.r) ? wire.r : [],
      privacyMode: wire.m === 1 ? 'full' : 'masked',
      truncated: wire.tr === 1,
      checksumValid,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `核验码解析失败：${err.message}`
          : '核验码格式无效或已损坏。',
    };
  }
}
