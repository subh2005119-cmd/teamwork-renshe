export type OfficialFormCategory = '社保' | '就业' | '其他';
export type OfficialFormLayout = 'list' | 'table';
export type FieldFillSource = 'manual' | 'system' | 'optional';

export interface OfficialFormField {
  key: string;
  label: string;
  hint?: string;
  source?: FieldFillSource;
  options?: string[];
  autoFill?:
    | 'name'
    | 'idCard'
    | 'idType'
    | 'gender'
    | 'birthDate'
    | 'phone'
    | 'today';
}

export interface OfficialFormTemplate {
  id: string;
  code: string;
  matterName: string;
  category: OfficialFormCategory;
  aliases: string[];
  summary: string;
  applicantIdentities: string[];
  signatureLabel: string;
  defaultRegionCode?: string;
  layout: OfficialFormLayout;
  fields: OfficialFormField[];
  tableTitle?: string;
  tableColumns?: string[];
  presetRows?: string[][];
  materials: string[];
}

export interface FormHeaderConfig {
  agencyTitle: string;
  regionCode: string;
  verifyBaseUrl?: string;
}

const FORM_HEADER_CONFIG_KEY = 'renshe_official_form_header_v1';

export const DEFAULT_FORM_HEADER_CONFIG: FormHeaderConfig = {
  agencyTitle: '河北省人力资源和社会保障厅统一制式',
  regionCode: '130500',
  verifyBaseUrl: '',
};

export function readFormHeaderConfig(): FormHeaderConfig {
  try {
    const raw = localStorage.getItem(FORM_HEADER_CONFIG_KEY);
    if (!raw) return DEFAULT_FORM_HEADER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<FormHeaderConfig>;
    return {
      agencyTitle:
        parsed.agencyTitle?.trim() || DEFAULT_FORM_HEADER_CONFIG.agencyTitle,
      regionCode:
        parsed.regionCode?.trim() || DEFAULT_FORM_HEADER_CONFIG.regionCode,
      verifyBaseUrl: parsed.verifyBaseUrl?.trim() || '',
    };
  } catch {
    return DEFAULT_FORM_HEADER_CONFIG;
  }
}

export function saveFormHeaderConfig(config: FormHeaderConfig) {
  try {
    localStorage.setItem(FORM_HEADER_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function parseIdCardMeta(idCard?: string): {
  gender?: '男' | '女';
  birthDate?: string;
} {
  const clean = (idCard || '').trim();
  if (!/^\d{17}[\dXx]$/.test(clean)) return {};
  const year = clean.slice(6, 10);
  const month = clean.slice(10, 12);
  const day = clean.slice(12, 14);
  const seq = Number(clean.slice(16, 17));
  return {
    birthDate: `${year}-${month}-${day}`,
    gender: seq % 2 === 1 ? '男' : '女',
  };
}

export function extractPhoneFromTexts(texts: string[]): string {
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const match = texts[i].match(/\b(1[3-9]\d{9})\b/);
    if (match?.[1]) return match[1];
  }
  return '';
}

export function formatTodayDate(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const OFFICIAL_FORM_TEMPLATES: OfficialFormTemplate[] = [
  {
    id: 'form-social-79',
    code: '79',
    matterName: '灵活就业人员养老保险参保登记',
    category: '社保',
    aliases: ['灵活就业参保', '个人交养老', '选档缴费', '灵活就业养老保险'],
    summary: '适用于灵活就业人员首次办理基本养老保险参保登记。',
    applicantIdentities: ['申请人本人', '代办人'],
    signatureLabel: '申请人签字：',
    layout: 'list',
    fields: [
      { key: 'name', label: '参保人姓名', autoFill: 'name', source: 'manual' },
      { key: 'gender', label: '性别', autoFill: 'gender', source: 'system' },
      { key: 'nation', label: '民族', source: 'manual' },
      {
        key: 'idType',
        label: '证件类型',
        autoFill: 'idType',
        source: 'manual',
      },
      {
        key: 'idCard',
        label: '证件号码',
        autoFill: 'idCard',
        source: 'manual',
      },
      {
        key: 'hukouType',
        label: '户口性质',
        options: ['城镇户口', '农业户口'],
        source: 'manual',
      },
      { key: 'hukouPlace', label: '户籍地', source: 'manual' },
      { key: 'identity', label: '个人身份', source: 'manual' },
      { key: 'specialGroup', label: '特殊人群', source: 'optional' },
      { key: 'phone', label: '手机号码', autoFill: 'phone', source: 'manual' },
      { key: 'address', label: '居住地址', source: 'manual' },
      { key: 'insuredArea', label: '参保地', source: 'manual' },
      {
        key: 'applyTime',
        label: '申请参保时间',
        autoFill: 'today',
        source: 'manual',
      },
    ],
    materials: [
      '本人社会保障卡或居民身份证；他人代办的，同时提供代办人社会保障卡或居民身份证。',
    ],
  },
  {
    id: 'form-social-162',
    code: '162',
    matterName: '企业职工基本养老保险关系转移接续申请',
    category: '社保',
    aliases: ['转社保', '养老转移', '跨省转养老', '关系转移', '外省转回'],
    summary: '适用于流动就业人员将原参保地企业职工养老保险关系转入新参保地。',
    applicantIdentities: ['申请人本人', '单位申办人', '代办人'],
    signatureLabel: '申请单位（人）签章（签字）：',
    layout: 'list',
    fields: [
      { key: 'personalCode', label: '个人社保编号', source: 'system' },
      { key: 'name', label: '姓名', autoFill: 'name', source: 'manual' },
      {
        key: 'idCard',
        label: '社会保障号码',
        autoFill: 'idCard',
        source: 'manual',
      },
      { key: 'unitCode', label: '单位社保编号', source: 'optional' },
      { key: 'unitName', label: '参保单位全称', source: 'optional' },
      { key: 'identity', label: '个人身份', source: 'manual' },
      { key: 'hukouPlace', label: '户籍地', source: 'manual' },
      {
        key: 'origType',
        label: '原参保地养老保险险种',
        options: ['企业养老保险', '机关养老保险', '机关养老试点'],
        source: 'manual',
      },
      { key: 'origArea', label: '原参保地名称', source: 'manual' },
      {
        key: 'origRegionCode',
        label: '原参保地行政区划代码',
        source: 'optional',
      },
      { key: 'origAgency', label: '原参保地经办机构名称', source: 'manual' },
      { key: 'origAddress', label: '原参保地经办机构地址', source: 'optional' },
      { key: 'origTel', label: '原参保地经办机构电话', source: 'optional' },
      {
        key: 'origPersonalCode',
        label: '原参保地个人社保编号',
        source: 'optional',
      },
      { key: 'lastPayMonth', label: '原参保地最后缴费期别', source: 'manual' },
    ],
    materials: [
      '1. 单位办事时，提供单位申办人社会保障卡或居民身份证。个人办事时，提供本人社会保障卡或居民身份证；他人代办的，同时提供代办人社会保障卡或居民身份证。',
      '2. 业务申请单（单位办事时）。',
    ],
  },
  {
    id: 'form-social-130',
    code: '130',
    matterName: '职工正常退休（职）申请',
    category: '社保',
    aliases: ['办退休', '正常退休', '退休办理', '领取养老金', '退休审批'],
    summary: '适用于达到法定退休年龄且缴费满规定年限的参保职工申办退休。',
    applicantIdentities: ['申请人本人', '单位申办人', '代办人'],
    signatureLabel: '申请单位（人）签章（签字）：',
    layout: 'list',
    fields: [
      {
        key: 'retireDate',
        label: '申请退休日期',
        autoFill: 'today',
        source: 'manual',
      },
      { key: 'retireCategory', label: '申请退休类别', source: 'manual' },
      { key: 'unitCode', label: '单位社保编号', source: 'optional' },
      { key: 'unitName', label: '单位名称', source: 'optional' },
      { key: 'personalCode', label: '个人社保编号', source: 'system' },
      { key: 'name', label: '姓名', autoFill: 'name', source: 'manual' },
      { key: 'gender', label: '性别', autoFill: 'gender', source: 'system' },
      {
        key: 'idCard',
        label: '公民身份号码',
        autoFill: 'idCard',
        source: 'manual',
      },
      {
        key: 'birthDate',
        label: '认定出生日期',
        autoFill: 'birthDate',
        source: 'system',
      },
      { key: 'hukouAddress', label: '户籍地址', source: 'manual' },
      { key: 'hukouType', label: '户口性质', source: 'manual' },
      { key: 'identity', label: '个人身份', source: 'manual' },
      { key: 'workStartDate', label: '认定参加工作日期', source: 'system' },
      { key: 'deemedYears', label: '认定视同缴费年限', source: 'system' },
      { key: 'firstInsureDate', label: '首次参保日期', source: 'system' },
      { key: 'benefitArea', label: '申请待遇领取地', source: 'manual' },
      {
        key: 'phone',
        label: '参保人手机号码',
        autoFill: 'phone',
        source: 'manual',
      },
      { key: 'address', label: '参保人居住地址', source: 'manual' },
      { key: 'contactName', label: '家庭联系人姓名', source: 'manual' },
      { key: 'contactPhone', label: '联系人手机号码', source: 'manual' },
    ],
    materials: [
      '1. 单位办事时，提供单位申办人社会保障卡或居民身份证。个人办事时，提供本人社会保障卡或居民身份证；他人代办的，同时提供代办人社会保障卡或居民身份证。',
      '2. 业务申请单（单位办事时）。',
      '3. 附件材料：（1）需退休待遇条件认定的，提供《企业参保人员退休待遇条件认定表》（参保人签字）。（2）无需退休待遇条件认定的，提供参保人本人签字的《申领退休待遇承诺书》。',
    ],
  },
  {
    id: 'form-social-210',
    code: '210',
    matterName: '失业保险金申领',
    category: '社保',
    aliases: ['失业金', '领失业金', '失业保险金', '非本人意愿离职'],
    summary: '适用于参保缴费满 1 年且非因本人意愿中断就业人员申领失业保险金。',
    applicantIdentities: ['申请人本人'],
    signatureLabel: '申请人签字：',
    layout: 'list',
    fields: [
      { key: 'personalCode', label: '个人社保编号', source: 'system' },
      { key: 'name', label: '参保人姓名', autoFill: 'name', source: 'manual' },
      {
        key: 'idCard',
        label: '参保人社会保障号码',
        autoFill: 'idCard',
        source: 'manual',
      },
      {
        key: 'phone',
        label: '参保人手机号码',
        autoFill: 'phone',
        source: 'manual',
      },
      {
        key: 'terminateDate',
        label: '终止解除劳动合同日期',
        source: 'manual',
      },
      {
        key: 'terminateReason',
        label: '终止解除劳动合同原因',
        source: 'manual',
      },
      {
        key: 'receiveMode',
        label: '失业金领取方式',
        options: ['按月', '一次性'],
        source: 'manual',
      },
    ],
    materials: ['本人社会保障卡或居民身份证。'],
  },
  {
    id: 'form-social-90',
    code: '90',
    matterName: '养老保险待遇发放账户维护申请',
    category: '社保',
    aliases: ['换银行卡', '养老金发放账户', '社保卡账号变更', '待遇发放账户'],
    summary: '适用于退休人员维护或变更养老金发放银行卡、开户行或户名信息。',
    applicantIdentities: ['申请人本人', '单位申办人', '代办人'],
    signatureLabel: '申请单位（人）签章（签字）：',
    layout: 'list',
    fields: [
      {
        key: 'personalCode',
        label: '个人社保编号',
        hint: '必填项，据实填报',
        source: 'manual',
      },
      {
        key: 'name',
        label: '参保人姓名',
        hint: '必填项，据实填报',
        autoFill: 'name',
        source: 'manual',
      },
      {
        key: 'idCard',
        label: '参保人社会保障号码',
        hint: '必填项，据实填报',
        autoFill: 'idCard',
        source: 'manual',
      },
      {
        key: 'unitCode',
        label: '单位社保编号',
        hint: '必填项，据实填报',
        source: 'manual',
      },
      {
        key: 'unitName',
        label: '参保单位名称',
        hint: '必填项，据实填报',
        source: 'manual',
      },
      {
        key: 'changeReason',
        label: '变更原因',
        hint: '必填项，据实填报',
        source: 'manual',
      },
      {
        key: 'changeTime',
        label: '变更时间',
        hint: '必填项，据实填报',
        autoFill: 'today',
        source: 'manual',
      },
      {
        key: 'changeItem',
        label: '变更项目',
        hint: '必填项，据实填报',
        options: [
          '银行行别',
          '开户支行',
          '户名',
          '账号',
          '证件类型',
          '证件号码',
          '联系电话',
        ],
        source: 'manual',
      },
      {
        key: 'beforeValue',
        label: '变更前',
        hint: '必填项，据实填报',
        source: 'manual',
      },
      {
        key: 'afterValue',
        label: '变更后',
        hint: '必填项，据实填报',
        source: 'manual',
      },
    ],
    materials: [
      '1. 单位办事时，提供单位申办人社会保障卡或居民身份证。个人办事时，提供本人社会保障卡或居民身份证；他人代办的，同时提供代办人社会保障卡或居民身份证。',
      '2. 业务申请单（单位办事时）。',
      '3. 附件材料：（1）银行账号发生变化，提供参保人社会保障卡或本人其他银行卡。（2）银行账号由于录入错误需要维护的，提供参保人社会保障卡或本人其他银行卡。（3）本人无社会保障卡或其他银行卡需要他人代领的，提供代领人社保卡或居民身份证、代领关系承诺书。',
    ],
  },
  {
    id: 'form-social-89',
    code: '89',
    matterName: '个人基本信息变更',
    category: '社保',
    aliases: ['信息变更', '改手机号', '改姓名', '修改身份证', '户籍变更'],
    summary:
      '【明细表版式】适用于变更参保人证件号码、姓名、户口性质、手机号等基础登记信息。',
    applicantIdentities: ['申请人本人', '单位申办人', '代办人'],
    signatureLabel: '申请单位（人）签章（签字）：',
    layout: 'table',
    fields: [
      { key: 'personalCode', label: '个人社保编号', source: 'system' },
      { key: 'name', label: '参保人姓名', autoFill: 'name', source: 'manual' },
      {
        key: 'idType',
        label: '证件类型',
        autoFill: 'idType',
        source: 'manual',
      },
      {
        key: 'idCard',
        label: '证件号码',
        autoFill: 'idCard',
        source: 'manual',
      },
    ],
    tableColumns: [
      '序号',
      '变更时间',
      '变更原因',
      '变更险种',
      '变更登记项目',
      '变更前',
      '变更后',
    ],
    presetRows: [
      ['1', '', '', '', '证件类型', '', ''],
      ['2', '', '', '', '证件号码', '', ''],
      ['3', '', '', '', '姓名', '', ''],
      ['4', '', '', '', '户口性质', '', ''],
      ['5', '', '', '', '户籍地', '', ''],
      ['6', '', '', '', '所属乡镇街道', '', ''],
      ['7', '', '', '', '所属村居社区', '', ''],
      ['8', '', '', '', '手机号码', '', ''],
    ],
    materials: [
      '1. 单位办事时，提供单位申办人社会保障卡或居民身份证。个人办事时，提供本人社会保障卡或居民身份证；他人代办的，同时提供代办人社会保障卡或居民身份证。',
      '2. 业务申请单（单位办事时）。',
      '3. 附件材料：（1）身份证信息、户口簿信息发生变化的，提供公安部门相关变更手续。（2）身份证信息、户口簿信息需要维护更正的，提供社会保障卡（并输入密码）和原参保手续。（3）特殊人群信息发生变化的，提供相关部门变更手续。（4）联系电话、居住地址等信息变更的无需提供材料。',
    ],
  },
  {
    id: 'form-social-80',
    code: '80',
    matterName: '城乡居民养老保险参保登记',
    category: '社保',
    aliases: ['城乡居民养老', '农保', '居民养老参保', '社区居民养老'],
    summary: '【明细表版式】适用于城乡居民按乡镇街道、村居社区申报养老保险参保登记。',
    applicantIdentities: ['申请人本人', '代办人'],
    signatureLabel: '申请人签字：',
    layout: 'table',
    fields: [
      { key: 'township', label: '乡镇（街道）名称', source: 'manual' },
      { key: 'community', label: '村居（社区）名称', source: 'manual' },
      { key: 'period', label: '业务期别', source: 'manual' },
    ],
    tableTitle: '申报参保人员明细如下：',
    tableColumns: [
      '序号',
      '姓名',
      '性别',
      '公民身份号码',
      '户口性质',
      '个人身份',
      '特殊人群',
      '手机号码',
      '参保日期',
    ],
    presetRows: [
      ['1', '', '', '', '', '', '', '', ''],
      ['2', '', '', '', '', '', '', '', ''],
      ['3', '', '', '', '', '', '', '', ''],
    ],
    materials: [
      '1. 本人社会保障卡或居民身份证；他人代办的，同时提供代办人社会保障卡或居民身份证。',
      '2. 附件材料：（1）参保人户口簿原件（无法通过数据共享的提供）。（2）重度残疾人应同时提供《中华人民共和国残疾人证》原件（无法通过数据共享的提供）。（3）其他特殊群体应同时提供相关证明材料原件（无法通过数据共享的提供）。',
    ],
  },
  {
    id: 'form-job-5',
    code: '5',
    matterName: '就业困难人员认定',
    category: '就业',
    aliases: ['4050认定', '大龄失业', '就业困难', '零就业家庭'],
    summary: '适用于城镇登记大龄失业人员（4050）、低保或零就业家庭成员认定。',
    applicantIdentities: ['申请人本人'],
    signatureLabel: '申请人签字：',
    layout: 'list',
    fields: [
      {
        key: 'idCard',
        label: '证件号码',
        hint: '必填项，据实录入',
        autoFill: 'idCard',
        source: 'manual',
      },
      {
        key: 'name',
        label: '姓名',
        hint: '必填项，系统提取',
        autoFill: 'name',
        source: 'system',
      },
      {
        key: 'gender',
        label: '性别',
        hint: '必填项，系统提取',
        autoFill: 'gender',
        source: 'system',
      },
      {
        key: 'birthDate',
        label: '出生日期',
        hint: '必填项，系统提取',
        autoFill: 'birthDate',
        source: 'system',
      },
      {
        key: 'phone',
        label: '联系电话',
        hint: '必填项，据实录入',
        autoFill: 'phone',
        source: 'manual',
      },
      {
        key: 'certNo',
        label: '就业创业证号码',
        hint: '必填项，系统提取',
        source: 'system',
      },
      {
        key: 'residence',
        label: '居住地',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'hukouPlace',
        label: '户籍地',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'usualPlace',
        label: '常住地',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'applyDate',
        label: '认定时间',
        hint: '必填项，据实录入',
        autoFill: 'today',
        source: 'manual',
      },
      {
        key: 'reason',
        label: '认定原因',
        hint: '必填项，据实录入',
        source: 'manual',
      },
    ],
    materials: [
      '1. 本人社会保障卡或居民身份证。',
      '2. 附件材料：享受城镇居民低保的长期失业人员、城镇登记大龄失业人员、城镇零就业家庭成员、失地失业人员、符合相关规定的残疾城镇登记失业人员的证明材料（无法通过数据共享的提供）。',
    ],
  },
  {
    id: 'form-job-4',
    code: '4',
    matterName: '灵活就业人员社会保险补贴申领',
    category: '就业',
    aliases: ['4050补贴', '灵活就业补贴', '社保补贴', '社保返还'],
    summary: '适用于经认定的就业困难人员或离校 2 年内高校毕业生申领灵活就业社保补贴。',
    applicantIdentities: ['申请人本人'],
    signatureLabel: '申请人签字：',
    layout: 'list',
    fields: [
      {
        key: 'idCard',
        label: '证件号码',
        hint: '必填项，据实录入',
        autoFill: 'idCard',
        source: 'manual',
      },
      {
        key: 'name',
        label: '姓名',
        hint: '必填项，系统提取',
        autoFill: 'name',
        source: 'system',
      },
      {
        key: 'gender',
        label: '性别',
        hint: '必填项，系统提取',
        autoFill: 'gender',
        source: 'system',
      },
      {
        key: 'birthDate',
        label: '出生日期',
        hint: '必填项，系统提取',
        autoFill: 'birthDate',
        source: 'system',
      },
      {
        key: 'phone',
        label: '联系电话',
        hint: '必填项，据实录入',
        autoFill: 'phone',
        source: 'manual',
      },
      {
        key: 'certNo',
        label: '就业创业证号码',
        hint: '必填项，系统提取',
        source: 'system',
      },
      {
        key: 'applyTime',
        label: '申请时间',
        hint: '必填项，据实录入',
        autoFill: 'today',
        source: 'manual',
      },
      {
        key: 'startTime',
        label: '补贴开始时间',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'endTime',
        label: '补贴结束时间',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'pensionAmount',
        label: '养老保险金额',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'medicalAmount',
        label: '医疗保险金额',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'totalSubsidy',
        label: '补贴总额',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'bankAccountName',
        label: '银行户名',
        hint: '必填项，系统提取',
        autoFill: 'name',
        source: 'system',
      },
      {
        key: 'bankAccountNo',
        label: '银行账号',
        hint: '必填项，系统提取',
        source: 'system',
      },
    ],
    materials: [
      '1. 本人社会保障卡或居民身份证。',
      '2. 附件材料：（1）毕业 2 年高校毕业生提供毕业证（无法通过数据共享的提供）。（2）就业困难人员须先办理就业困难人员认定（无法通过数据共享的提供）。（3）社保缴费凭证、医保缴费凭证（无法通过数据共享的提供）。',
    ],
  },
  {
    id: 'form-job-1',
    code: '1',
    matterName: '创业补贴申领',
    category: '就业',
    aliases: ['创业补贴', '一次性创业补贴', '高校毕业生创业', '创业扶持'],
    summary: '适用于高校毕业生、就业困难人员等群体初次创办企业稳定经营满 6 个月申领补贴。',
    applicantIdentities: ['申请人本人'],
    signatureLabel: '申请人签字：',
    layout: 'list',
    fields: [
      {
        key: 'idCard',
        label: '证件号码',
        hint: '必填项，据实录入',
        autoFill: 'idCard',
        source: 'manual',
      },
      {
        key: 'name',
        label: '姓名',
        hint: '必填项，系统提取',
        autoFill: 'name',
        source: 'system',
      },
      {
        key: 'gender',
        label: '性别',
        hint: '必填项，系统提取',
        autoFill: 'gender',
        source: 'system',
      },
      {
        key: 'birthDate',
        label: '出生日期',
        hint: '必填项，系统提取',
        autoFill: 'birthDate',
        source: 'system',
      },
      {
        key: 'phone',
        label: '联系电话',
        hint: '必填项，据实录入',
        autoFill: 'phone',
        source: 'manual',
      },
      {
        key: 'certNo',
        label: '就业创业证号码',
        hint: '必填项，系统提取',
        source: 'system',
      },
      {
        key: 'companyName',
        label: '单位名称',
        hint: '必填项，系统提取',
        source: 'system',
      },
      {
        key: 'creditCode',
        label: '统一社会信用代码',
        hint: '必填项，系统提取',
        source: 'system',
      },
      {
        key: 'foundDate',
        label: '企业创办时间',
        hint: '必填项，系统提取',
        source: 'system',
      },
      {
        key: 'bankAccountName',
        label: '银行户名',
        hint: '必填项，系统提取',
        autoFill: 'name',
        source: 'system',
      },
      {
        key: 'bankAccountNo',
        label: '银行账号',
        hint: '必填项，系统提取',
        source: 'system',
      },
      {
        key: 'personType',
        label: '人员类别',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'subsidyAmount',
        label: '补贴金额',
        hint: '必填项，系统提取',
        source: 'system',
      },
    ],
    materials: [
      '1. 本人社会保障卡或居民身份证。',
      '2. 附件材料：（1）营业执照（无法通过数据共享的提供）。（2）高校毕业生提供毕业证（在校学生提供学生证）（无法通过数据共享的提供）。（3）已认定就业困难人员、脱贫劳动力提供相应材料（无法通过数据共享的提供）。（4）稳定经营 6 个月的佐证材料（如报税单、工资单）。',
    ],
  },
  {
    id: 'form-job-43',
    code: '43',
    matterName: '失业登记',
    category: '就业',
    aliases: ['失业登记', '办失业证', '离职登记', '求职登记'],
    summary: '适用于法定劳动年龄内、有劳动能力和就业愿望的失业人员办理失业登记。',
    applicantIdentities: ['申请人本人'],
    signatureLabel: '申请人签字：',
    layout: 'list',
    fields: [
      {
        key: 'name',
        label: '姓名',
        hint: '必填项，系统提取',
        autoFill: 'name',
        source: 'system',
      },
      {
        key: 'gender',
        label: '性别',
        hint: '必填项，系统提取',
        autoFill: 'gender',
        source: 'system',
      },
      {
        key: 'nation',
        label: '民族',
        hint: '必填项，系统提取',
        source: 'system',
      },
      {
        key: 'health',
        label: '健康状况',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'education',
        label: '文化程度',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'idType',
        label: '证件类型',
        hint: '必填项，据实录入',
        autoFill: 'idType',
        source: 'manual',
      },
      {
        key: 'idCard',
        label: '证件号码',
        hint: '必填项，据实录入',
        autoFill: 'idCard',
        source: 'manual',
      },
      {
        key: 'hukouAddress',
        label: '户籍地址',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'usualAddress',
        label: '常住地址',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'phone',
        label: '联系方式',
        hint: '必填项，据实录入',
        autoFill: 'phone',
        source: 'manual',
      },
      {
        key: 'unempTime',
        label: '失业时间',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'regPlace',
        label: '登记失业地',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'unempReason',
        label: '失业原因',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'applyBenefit',
        label: '是否申领失业保险金',
        hint: '必填项，系统提取',
        options: ['是', '否'],
        source: 'system',
      },
      {
        key: 'jobLocation',
        label: '就业地点',
        hint: '必填项，据实录入',
        source: 'manual',
      },
      {
        key: 'jobIntention',
        label: '求职意向',
        hint: '非必填项',
        source: 'optional',
      },
    ],
    materials: ['本人社会保障卡或居民身份证。'],
  },
  {
    id: 'form-other-223',
    code: '223',
    matterName: '企业退休人员社会化管理服务（社区登记）',
    category: '其他',
    aliases: ['社区登记', '退休人员社会化管理', '退休移交社区'],
    summary: '适用于企业退休人员办理社区社会化管理服务移交与居住地信息登记。',
    applicantIdentities: ['申请人本人'],
    signatureLabel: '申请人签字：',
    defaultRegionCode: '139900',
    layout: 'list',
    fields: [
      { key: 'personalCode', label: '个人社保编号', source: 'system' },
      { key: 'name', label: '姓名', autoFill: 'name', source: 'manual' },
      {
        key: 'idCard',
        label: '社会保障号码',
        autoFill: 'idCard',
        source: 'manual',
      },
      { key: 'nation', label: '民族', source: 'manual' },
      { key: 'retireCategory', label: '退休类别', source: 'manual' },
      { key: 'retireDate', label: '退休日期', source: 'manual' },
      { key: 'hukouType', label: '户口性质', source: 'manual' },
      { key: 'hukouPlace', label: '户籍所在地', source: 'manual' },
      { key: 'address', label: '居住地址', source: 'manual' },
      { key: 'zipCode', label: '邮编', source: 'optional' },
      {
        key: 'phone',
        label: '联系电话',
        autoFill: 'phone',
        source: 'manual',
      },
      { key: 'contact', label: '联系人', source: 'manual' },
      {
        key: 'regDate',
        label: '社区登记日期',
        autoFill: 'today',
        source: 'manual',
      },
    ],
    materials: ['本人社会保障卡或居民身份证。'],
  },
];

export function matchTemplatesFromContext(
  texts: string[],
  businessType?: string,
): OfficialFormTemplate[] {
  const joined = texts.join(' ').toLowerCase();
  const biz = (businessType || '').toLowerCase();

  const scored = OFFICIAL_FORM_TEMPLATES.map((tpl) => {
    let score = 0;
    const targets = [tpl.matterName, ...tpl.aliases];
    targets.forEach((word) => {
      if (joined.includes(word.toLowerCase())) {
        score += 10;
      }
    });
    if (/转移|外省/.test(joined) && tpl.id === 'form-social-162') score += 12;
    if (/退休/.test(joined) && tpl.id === 'form-social-130') score += 10;
    if (/灵活就业.*参保|选档/.test(joined) && tpl.id === 'form-social-79')
      score += 12;
    if (/失业保险金|失业金/.test(joined) && tpl.id === 'form-social-210')
      score += 12;
    if (/就业困难|4050/.test(joined) && tpl.id === 'form-job-5') score += 12;
    if (/社保补贴|4050.*补贴/.test(joined) && tpl.id === 'form-job-4')
      score += 12;
    if (/创业补贴/.test(joined) && tpl.id === 'form-job-1') score += 12;
    if (/失业登记/.test(joined) && tpl.id === 'form-job-43') score += 10;
    if (/银行卡|发放账户/.test(joined) && tpl.id === 'form-social-90')
      score += 12;
    if (/信息变更|改手机号/.test(joined) && tpl.id === 'form-social-89')
      score += 12;
    if (/城乡居民.*养老|农保/.test(joined) && tpl.id === 'form-social-80')
      score += 12;
    if (/社区登记|社会化管理/.test(joined) && tpl.id === 'form-other-223')
      score += 12;

    if (/employment|job|就业/.test(biz) && tpl.category === '就业') score += 3;
    if (/social|medical|社保|医保/.test(biz) && tpl.category === '社保')
      score += 3;

    return { tpl, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.tpl);
}
