import { OFFICIAL_FORM_TEMPLATES } from '@/data/official-form-templates';
import {
  buildFormQrPayload,
  decodeFormQrPayload,
  maskBankAccount,
  maskIdCard,
  maskPersonName,
  maskPhone,
} from '../form-qrcode';

describe('form-qrcode utility', () => {
  const transferTemplate = OFFICIAL_FORM_TEMPLATES.find(
    (t) => t.id === 'form-social-162',
  )!;
  const residentTableTemplate = OFFICIAL_FORM_TEMPLATES.find(
    (t) => t.id === 'form-social-80',
  )!;
  const subsidyTemplate = OFFICIAL_FORM_TEMPLATES.find(
    (t) => t.id === 'form-job-4',
  )!;

  it('masks sensitive values properly', () => {
    expect(maskPersonName('张三')).toBe('张*');
    expect(maskPersonName('欧阳建国')).toBe('欧**国');
    expect(maskIdCard('130502199005161234')).toBe('1305**********1234');
    expect(maskPhone('13831908866')).toBe('138****8866');
    expect(maskBankAccount('6222020402011234567')).toBe('**** **** 4567');
  });

  it('round-trips a list form in masked mode with valid checksum', () => {
    const encoded = buildFormQrPayload(
      {
        template: transferTemplate,
        agencyTitle: '邢台市人力资源和社会保障局统一制式',
        regionCode: '130500',
        applicantName: '张明远',
        applicantIdCard: '130502199005161234',
        applicantIdentity: '申请人本人',
        applyDate: '2026-12-30',
        fieldValues: {
          name: '张明远',
          idCard: '130502199005161234',
          identity: '企业职工',
          hukouPlace: '河北省邢台市信都区',
          origType: '企业养老保险',
          origArea: '北京市朝阳区',
          origAgency: '北京市朝阳区社保中心',
          lastPayMonth: '2026-11',
        },
      },
      {
        privacyMode: 'masked',
        verifyBaseUrl: 'https://renshe.example.gov.cn',
        useHashRouter: true,
      },
    );

    expect(encoded.serialNo).toMatch(/^130500202612300162[0-9A-Z]{4}$/);
    expect(encoded.verifyUrl.startsWith('https://renshe.example.gov.cn/#/form-verify?d=')).toBe(
      true,
    );
    expect(encoded.isLocalhostUrl).toBe(false);
    expect(encoded.truncated).toBe(false);
    expect(encoded.density).toBe('optimal');
    expect(encoded.filledFieldCount).toBe(8);

    const decoded = decodeFormQrPayload(encoded.encodedParam);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.checksumValid).toBe(true);
    expect(decoded.privacyMode).toBe('masked');
    expect(decoded.serialNo).toBe(encoded.serialNo);
    expect(decoded.agencyTitle).toBe('邢台市人力资源和社会保障局统一制式');
    expect(decoded.applicantName).toBe('张*远');
    expect(decoded.applicantIdCard).toBe('1305**********1234');
    expect(decoded.fields.find((f) => f.key === 'origType')?.value).toBe(
      '企业养老保险',
    );
    expect(decoded.fields.find((f) => f.key === 'origAgency')?.value).toBe(
      '北京市朝阳区社保中心',
    );
  });

  it('round-trips full mode including bank account without masking', () => {
    const encoded = buildFormQrPayload(
      {
        template: subsidyTemplate,
        agencyTitle: '河北省人力资源和社会保障厅统一制式',
        regionCode: '130500',
        applicantName: '李华',
        applicantIdCard: '130503197808092345',
        applicantIdentity: '申请人本人',
        applyDate: '2026-12-30',
        fieldValues: {
          name: '李华',
          idCard: '130503197808092345',
          phone: '13931906677',
          bankAccountName: '李华',
          bankAccountNo: '6222020402011234567',
          totalSubsidy: '3600元',
        },
      },
      {
        privacyMode: 'full',
        verifyBaseUrl: 'http://localhost:9222',
        useHashRouter: false,
      },
    );

    expect(encoded.isLocalhostUrl).toBe(true);
    expect(encoded.verifyUrl.startsWith('http://localhost:9222/form-verify?d=')).toBe(
      true,
    );

    const decoded = decodeFormQrPayload(encoded.encodedParam);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.checksumValid).toBe(true);
    expect(decoded.privacyMode).toBe('full');
    expect(decoded.applicantName).toBe('李华');
    expect(decoded.applicantIdCard).toBe('130503197808092345');
    expect(decoded.fields.find((f) => f.key === 'bankAccountNo')?.value).toBe(
      '6222020402011234567',
    );
  });

  it('compresses and guards capacity on large multi-row table forms', () => {
    const manyRows = Array.from({ length: 18 }, (_, i) => [
      String(i + 1),
      `测试居民${i + 1}`,
      i % 2 === 0 ? '男' : '女',
      `13050219850101${String(1000 + i)}`,
      '农业户口',
      '城乡居民',
      '无',
      `1383190${String(1000 + i)}`,
      '2026-12-30',
    ]);

    const encoded = buildFormQrPayload(
      {
        template: residentTableTemplate,
        agencyTitle: '河北省人力资源和社会保障厅统一制式',
        regionCode: '130500',
        applicantName: '测试居民1',
        applicantIdCard: '130502198501011000',
        applicantIdentity: '申请人本人',
        applyDate: '2026-12-30',
        fieldValues: {
          township: '信都区南大郭镇',
          community: '南大郭社区',
          period: '202612',
        },
        tableRows: manyRows,
      },
      {
        privacyMode: 'masked',
        verifyBaseUrl: 'https://renshe.example.gov.cn',
      },
    );

    expect(encoded.truncated).toBe(true);
    expect(encoded.density).toBe('summary');
    expect(encoded.byteLength).toBeLessThanOrEqual(660);

    const decoded = decodeFormQrPayload(encoded.encodedParam);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.checksumValid).toBe(true);
    expect(decoded.truncated).toBe(true);
    expect(decoded.tableRows.length).toBeLessThanOrEqual(3);
    expect(decoded.tableRows[0][3]).toBe('1305**********1000');
  });

  it('detects tampered serial checksums and rejects broken params', () => {
    const encoded = buildFormQrPayload(
      {
        template: transferTemplate,
        agencyTitle: '河北省人力资源和社会保障厅统一制式',
        regionCode: '130500',
        applicantName: '王芳',
        applicantIdCard: '130502199202021122',
        applicantIdentity: '申请人本人',
        applyDate: '2026-12-30',
        fieldValues: { origArea: '石家庄市' },
      },
      { verifyBaseUrl: 'https://renshe.example.gov.cn' },
    );

    const invalid = decodeFormQrPayload('invalid-data');
    expect(invalid.ok).toBe(false);

    const okDecoded = decodeFormQrPayload(encoded.encodedParam);
    expect(okDecoded.ok).toBe(true);
    if (okDecoded.ok) {
      expect(okDecoded.checksumValid).toBe(true);
    }

    // Craft a tampered raw payload with mismatched 4-char signature
    const tamperedJson = JSON.stringify({
      v: 1,
      c: '162',
      m: 0,
      s: '0000',
      ap: ['王*', '1305**********1122', 0, '2026-12-30'],
      f: { '8': '被篡改的参保地' },
    });
    const b64 = Buffer.from(tamperedJson, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    const tamperedDecoded = decodeFormQrPayload(`r.${b64}`);
    expect(tamperedDecoded.ok).toBe(true);
    if (tamperedDecoded.ok) {
      expect(tamperedDecoded.checksumValid).toBe(false);
    }
  });

  it('generates instant-scan plain text summary and avoids leaking sub-route paths in BrowserRouter mode', () => {
    window.history.pushState({}, '', '/materials');
    const encoded = buildFormQrPayload(
      {
        template: transferTemplate,
        agencyTitle: '邢台市人力资源和社会保障局统一制式',
        regionCode: '130500',
        applicantName: '张明远',
        applicantIdCard: '130502199005161234',
        applicantIdentity: '申请人本人',
        applyDate: '2026-12-30',
        fieldValues: {
          name: '张明远',
          idCard: '130502199005161234',
          origType: '企业养老保险',
          origArea: '北京市朝阳区',
        },
      },
      {
        privacyMode: 'masked',
        useHashRouter: false,
        basePath: '/',
      },
    );

    // Must NOT include /materials before /form-verify
    expect(encoded.verifyUrl).toContain('/form-verify?d=');
    expect(encoded.verifyUrl).not.toContain('/materials/form-verify');
    // Localhost default switches to plain text for instant phone scanning
    expect(encoded.contentFormat).toBe('text');
    expect(encoded.qrValue).toContain('人社业务申请单(脱敏)');
    expect(encoded.qrValue).toContain('申办人:张*远');
    expect(encoded.qrValue).toContain('证件号:1305**********1234');
    expect(encoded.qrValue).toContain('原参保地名称:北京市朝阳区');
  });
});
