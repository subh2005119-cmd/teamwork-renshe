/**
 * 自动识别并隐藏文本中的手机号与身份证号，保障社区政务咨询隐私安全
 */
export function maskSensitiveText(raw: string): { masked: string; foundTag: string } {
  let foundTag = '隐私已保护';
  let masked = raw;

  // 18 位身份证号掩码
  masked = masked.replace(/\b(\d{4})\d{10}(\d{3}[\dXx])\b/g, (_m, p1, p2) => {
    const tag = `${p1}**********${p2}`;
    foundTag = `隐私已保护 ${tag}`;
    return tag;
  });

  // 11 位中国大陆手机号掩码
  masked = masked.replace(/(?<!\d)(1[3-9]\d)\d{4}(\d{4})(?!\d)/g, (_m, p1, p2) => {
    const tag = `${p1}****${p2}`;
    foundTag = `隐私已保护 ${tag}`;
    return tag;
  });

  return { masked, foundTag };
}

export function formatNowTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function generateRecordCode(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const seq = String(Math.floor(100 + Math.random() * 899));
  return `XT-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${seq}`;
}
