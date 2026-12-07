import type {
  TopicKey,
  PolicyItem,
  PolicyFileItem,
  ConsultationRecord,
  TeamMember,
  FollowUpOption,
} from '../types';

export interface TopicFaqConfig {
  key: TopicKey;
  name: string;
  intro: string;
  questions: string[];
}

export const TOPIC_FAQS: Record<TopicKey, TopicFaqConfig> = {
  social: {
    key: 'social',
    name: '社保服务',
    intro: '以下为您整理的社保服务常见咨询问题，请直接点击需要了解的事项：',
    questions: [
      '我想了解灵活就业人员养老保险缴费标准',
      '我想进一步了解退休办理条件与所需材料',
      '我想进一步了解养老金待遇怎么测算',
      '我想了解社保关系跨省转移怎么办理',
      '我想办理社保卡申领或挂失补办',
    ],
  },
  medical: {
    key: 'medical',
    name: '医保服务',
    intro: '以下为您整理的医保服务常见咨询问题，请直接点击需要了解的事项：',
    questions: [
      '我想了解外地看病如何办理异地就医备案',
      '我想进一步了解门诊与住院报销比例',
      '我想了解城乡居民医保缴费时间与标准',
      '我想了解生育津贴申领条件与流程',
      '我想了解职工医保个人账户家庭共济怎么绑定',
    ],
  },
  job: {
    key: 'job',
    name: '就业创业',
    intro: '以下为您整理的就业创业常见咨询问题，请直接点击需要了解的事项：',
    questions: [
      '我想了解失业保险金可以领几个月、怎么申请',
      '我想进一步了解高校毕业生就业创业补贴',
      '我想了解免费职业技能培训怎么报名',
      '我想办理失业登记与就业困难人员认定',
      '我想了解创业担保贷款申请条件与材料',
    ],
  },
};

export interface GuideItem {
  id: string;
  title: string;
  topic: TopicKey;
  materials: string;
  whereToGo: string;
  askQuestion: string;
}

export const COMMUNITY_GUIDES: GuideItem[] = [
  {
    id: 'g-1',
    title: '1. 企业职工与灵活就业退休审批',
    topic: 'social',
    materials: '本人身份证、社保卡、人事档案（存档机构调档）、一寸免冠照 2 张',
    whereToGo: '社区便民服务站初核或区政务服务中心人社窗口',
    askQuestion: '我想进一步了解退休办理条件与所需材料',
  },
  {
    id: 'g-2',
    title: '2. 跨省/省内异地就医直接结算备案',
    topic: 'medical',
    materials: '身份证或医保电子凭证、社保卡、异地就医备案承诺书（线上免纸质）',
    whereToGo: '“国家医保服务平台”APP、“河北智慧医保”小程序或社区窗口',
    askQuestion: '我想了解外地看病如何办理异地就医备案',
  },
  {
    id: 'g-3',
    title: '3. 失业保险金线上申领',
    topic: 'job',
    materials: '本人身份证、已激活金融功能的第三代社会保障卡',
    whereToGo: '“河北人社”APP、国家社会保险公共服务平台或社区窗口',
    askQuestion: '我想了解失业保险金可以领几个月、怎么申请',
  },
  {
    id: 'g-4',
    title: '4. 灵活就业人员参保登记与缴费',
    topic: 'social',
    materials: '本人身份证、户口本或居住证（非本市户籍）',
    whereToGo: '社区服务站办理登记，“河北税务”微信公众号自主选档缴费',
    askQuestion: '我想了解灵活就业人员养老保险缴费标准',
  },
];

export const INITIAL_POLICIES: PolicyItem[] = [
  {
    id: 'pol-1',
    title: '关于公布2026年度企业职工基本养老保险缴费基数上下限的通知',
    docNo: '邢人社发〔2026〕8号',
    topic: 'social',
    topicName: '社保服务',
    chunks: 42,
    status: 'active',
    effectiveDate: '2026-07-01',
    summary: '明确灵活就业人员可在全口径社平工资 60% 至 300% 间自主选档，按 20% 比例缴纳基本养老保险（其中 8% 记入个人账户）。',
    excerpt: '第三条：无雇工的个体工商户、未在用人单位参加基本养老保险的非全日制从业人员以及其他灵活就业人员，可在全省全口径城镇单位就业人员平均工资的 60% 至 300% 之间选择适当的缴费基数，按 20% 比例缴费。',
    sourceFileId: 'file-1',
  },
  {
    id: 'pol-2',
    title: '邢台市跨省及省内异地就医直接结算经办规程',
    docNo: '邢医保发〔2025〕21号',
    topic: 'medical',
    topicName: '医保服务',
    chunks: 31,
    status: 'active',
    effectiveDate: '2025-11-15',
    summary: '规范异地长期居住与临时外出就医备案路径，支持线上即时备案并持社保卡或医保码直接结算住院及普通门诊费用。',
    excerpt: '第二章第五条：参保人员可通过国家医保服务平台APP、河北智慧医保小程序或社区医保便民窗口办理异地就医备案，实行承诺制即时生效。',
    sourceFileId: 'file-2',
  },
  {
    id: 'pol-3',
    title: '关于调整邢台市失业保险金标准的通知',
    docNo: '邢人社发〔2026〕14号',
    topic: 'job',
    topicName: '就业创业',
    chunks: 19,
    status: 'active',
    effectiveDate: '2026-03-01',
    summary: '明确失业保险金按当地最低工资标准 90% 执行，累计缴费满 1 年不满 5 年最长领 12 个月，5–10 年最长 18 个月，10 年以上最长 24 个月。',
    excerpt: '第一条：非因本人意愿中断就业、已参保缴费满 1 年并办理失业登记的人员，可按规定申领失业保险金并同步代缴职工基本医疗保险。',
    sourceFileId: 'file-3',
  },
  {
    id: 'pol-4',
    title: '邢台市企业职工退休审批及待遇核定便民指引',
    docNo: '邢人社办〔2026〕5号',
    topic: 'social',
    topicName: '社保服务',
    chunks: 27,
    status: 'active',
    effectiveDate: '2026-01-10',
    summary: '细化退休前 1 个月档案核验、身份证与社保卡准备及社区便民服务站帮办代办流程。',
    excerpt: '第二条：临近法定退休年龄的参保人员，可提前 1 个月携带身份证、社保卡及档案材料至所属社区服务站进行预审。',
  },
  {
    id: 'pol-5',
    title: '关于公布2024年度企业职工养老缴费基数的通知（已被2026新规替代）',
    docNo: '邢人社发〔2024〕9号',
    topic: 'social',
    topicName: '社保服务',
    chunks: 38,
    status: 'deprecated',
    effectiveDate: '2024-07-01',
    summary: '2024 年度历史缴费基数标准，已由 2026 年度新文件替代作废，系统检索时自动隔离不再引用。',
    excerpt: '（历史作废条文）本文件自 2025 年 7 月起停止执行。',
  },
];

export const INITIAL_FILES: PolicyFileItem[] = [
  {
    id: 'file-1',
    fileName: '邢人社发〔2026〕8号_养老保险缴费基数上下限通知.pdf',
    docNo: '邢人社发〔2026〕8号',
    topic: 'social',
    topicName: '社保服务',
    sizeText: '1.8 MB',
    uploadedAt: '2026-07-02',
    chunks: 42,
    status: 'active',
    linkedPolicyId: 'pol-1',
  },
  {
    id: 'file-2',
    fileName: '邢医保发〔2025〕21号_异地就医直接结算经办规程.docx',
    docNo: '邢医保发〔2025〕21号',
    topic: 'medical',
    topicName: '医保服务',
    sizeText: '920 KB',
    uploadedAt: '2025-11-18',
    chunks: 31,
    status: 'active',
    linkedPolicyId: 'pol-2',
  },
  {
    id: 'file-3',
    fileName: '邢台市2026年度失业保险金标准测算对照表.xlsx',
    docNo: '邢人社发〔2026〕14号',
    topic: 'job',
    topicName: '就业创业',
    sizeText: '340 KB',
    uploadedAt: '2026-03-04',
    chunks: 19,
    status: 'linked-calc',
    linkedPolicyId: 'pol-3',
  },
];

export const INITIAL_RECORDS: ConsultationRecord[] = [
  {
    id: 'rec-1',
    code: 'XT-20261201-038',
    sessionId: 'sess-init-1',
    topic: 'social',
    inputMode: 'voice',
    question: '我今年58岁灵活就业交满15年，手机号138****5201，明年退休大概怎么办理？',
    answer: '根据邢台市现行政策，灵活就业人员达到法定退休年龄且累计缴费满规定年限的，请提前 1 个月携带身份证、社保卡及人事档案至社区便民服务站或政务大厅人社窗口核验办理退休审批。',
    citationDocNo: '邢人社办〔2026〕5号',
    citationTitle: '邢台市企业职工退休审批及待遇核定便民指引',
    maskedPrivacyTag: '隐私已保护 138****5201',
    stationName: '清风社区便民服务站',
    createdAt: '2026-12-01 10:42',
  },
  {
    id: 'rec-2',
    code: 'XT-20261201-031',
    sessionId: 'sess-init-2',
    topic: 'medical',
    inputMode: 'text',
    question: '去石家庄住院看病，医保怎么备案才能直接结算？',
    answer: '参保人可通过“国家医保服务平台”APP、“河北智慧医保”小程序或携带身份证/社保卡到社区便民服务窗口办理异地就医备案，实行承诺制即时生效，持卡或医保码即可在就医地直接结算。',
    citationDocNo: '邢医保发〔2025〕21号',
    citationTitle: '邢台市跨省及省内异地就医直接结算经办规程',
    maskedPrivacyTag: '隐私已保护',
    stationName: '清风社区便民服务站',
    createdAt: '2026-12-01 09:15',
  },
  {
    id: 'rec-3',
    code: 'XT-20261130-112',
    sessionId: 'sess-init-3',
    topic: 'job',
    inputMode: 'calc',
    question: '失业保险交了4年零3个月，身份证1305**********1234，能领几个月失业金？',
    answer: '按邢台市官方失业保险规则测算：累计缴费满 1 年不满 5 年，最长可领取 12 个月失业保险金（市区参考标准约 1,980 元/月，预计累计约 23,760 元），同时代缴职工基本医疗保险。',
    citationDocNo: '邢人社发〔2026〕14号',
    citationTitle: '关于调整邢台市失业保险金标准的通知',
    maskedPrivacyTag: '隐私已保护 1305**********1234',
    stationName: '清风社区便民服务站',
    createdAt: '2026-11-30 16:28',
  },
];

export const INITIAL_TEAM: TeamMember[] = [
  { id: 'tm-1', name: '张明', staffNo: '0302', position: '站点负责人', maskedPhone: '138****8866', status: '在线值班' },
  { id: 'tm-2', name: '李红梅', staffNo: '0305', position: '窗口专员', maskedPhone: '139****2140', status: '在岗' },
  { id: 'tm-3', name: '王建国', staffNo: '0308', position: '窗口专员', maskedPhone: '150****6729', status: '正常' },
  { id: 'tm-4', name: '赵晓燕', staffNo: '0311', position: '政策专员', maskedPhone: '137****4912', status: '正常' },
];

/**
 * 结合当前「现行有效」政策库生成问答结果（真实响应知识库的作废状态）
 */
export function buildLocalRagAnswer(
  query: string,
  activePolicies: PolicyItem[],
  preferredTopic?: TopicKey
): {
  topic: TopicKey;
  answer: string;
  matchedPolicy?: PolicyItem;
  followUpPrompt: string;
  followUps: FollowUpOption[];
} {
  const q = query.trim();

  // 判断意图与专题
  let topic: TopicKey = preferredTopic || 'social';
  if (/医保|报销|住院|门诊|异地|生育|共济|看病/.test(q)) {
    topic = 'medical';
  } else if (/失业|就业|创业|补贴|培训|贷款|岗位/.test(q)) {
    topic = 'job';
  } else if (/养老|退休|社保|参保|缴费|转移|社保卡/.test(q)) {
    topic = 'social';
  }

  // 只从「现行有效」的政策中匹配（已作废旧政自动隔离不召回）
  const validByTopic = activePolicies.filter((p) => p.status === 'active' && p.topic === topic);

  if (topic === 'medical') {
    const pol = validByTopic[0];
    const answer = q.includes('共济')
      ? '职工医保个人账户家庭共济可通过“河北智慧医保”小程序进入“个人账户共济绑定”，添加配偶、父母或子女信息并签署承诺书即可生效，家庭成员在定点医院就医购药可直接共济支付个人负担部分。'
      : q.includes('生育')
      ? '参保女职工连续足额缴纳职工医保（含生育保险）满规定月数，分娩或实施计划生育手术后，可通过“河北智慧医保”小程序或社区窗口提交出院记录与出生医学证明申领生育津贴。'
      : '参保人可通过“国家医保服务平台”APP、“河北智慧医保”小程序或社区便民服务窗口办理异地就医备案（即时生效）。在定点医疗机构持社保卡或医保码即可直接结算；门诊与住院报销比例按医院级别及参保类型执行。';

    return {
      topic: 'medical',
      answer,
      matchedPolicy: pol,
      followUpPrompt: '以上为您整理的医保政策与办理指引。请问您接下来需要了解什么？',
      followUps: [
        { action: 'ask', label: '我想进一步了解门诊与住院报销比例' },
        { action: 'ask', label: '我想了解职工医保个人账户家庭共济怎么绑定' },
        { action: 'print', label: '打印本次咨询单带去窗口办理' },
        { action: 'close', label: '暂时不需要，谢谢' },
      ],
    };
  }

  if (topic === 'job') {
    const pol = validByTopic[0];
    const answer = q.includes('补贴') || q.includes('高校')
      ? '离校 2 年内未就业高校毕业生实现灵活就业并缴纳社会保险的，可申请最长不超过 2 年的灵活就业社保补贴；首次创办小微企业正常经营满 1 年的可申请一次性创业补贴，可携带身份证、毕业证及营业执照至社区服务站初核。'
      : q.includes('培训')
      ? '邢台市面向登记失业人员、农村转移就业劳动者及高校毕业生提供免费职业技能培训（含养老护理、家政、电商、电工等），凭身份证在社区登记即可就近安排定点培训机构。'
      : '非因本人意愿中断就业、已参保缴费满 1 年并办理失业登记的人员，可线上申领失业保险金：缴费满 1 年不满 5 年最长领 12 个月，满 5 年不满 10 年最长领 18 个月，满 10 年以上最长领 24 个月，领取期间由基金代缴职工基本医疗保险。';

    return {
      topic: 'job',
      answer,
      matchedPolicy: pol,
      followUpPrompt: '以上为您整理的就业创业与失业保险政策。请问您接下来需要：',
      followUps: [
        { action: 'calc', label: '使用官方公式精准测算失业金月数与金额', calcTab: 'unemployment' },
        { action: 'ask', label: '我想进一步了解高校毕业生就业创业补贴' },
        { action: 'print', label: '打印本次咨询单带去窗口办理' },
        { action: 'close', label: '暂时不需要，谢谢' },
      ],
    };
  }

  // 社保服务
  const retirePol = validByTopic.find((p) => p.title.includes('退休')) || validByTopic[0];
  const payPol = validByTopic.find((p) => p.title.includes('缴费')) || validByTopic[0];

  if (q.includes('退休') || q.includes('材料') || q.includes('参保登记')) {
    return {
      topic: 'social',
      answer:
        '达到法定退休年龄且累计缴费满规定年限的，请提前 1 个月准备：1）本人身份证及社会保障卡；2）人事档案（灵活就业人员由存档机构统一调档）；3）一寸免冠照 2 张，至所属社区便民服务站预审或区政务服务中心人社窗口核定养老金待遇。',
      matchedPolicy: retirePol,
      followUpPrompt: '以上是根据您的情况整理的办理条件与材料。请问您接下来需要：',
      followUps: [
        { action: 'calc', label: '核验法定退休年龄与最低缴费年限', calcTab: 'retire' },
        { action: 'ask', label: '我想进一步了解灵活就业人员养老保险缴费标准' },
        { action: 'print', label: '打印本次咨询单（含材料清单）' },
        { action: 'close', label: '暂时不需要，谢谢' },
      ],
    };
  }

  if (q.includes('转移')) {
    return {
      topic: 'social',
      answer:
        '跨省养老保险关系转移已实现“全程网办”：登录“国家社会保险公共服务平台”或“电子社保卡”小程序，选择【养老保险关系转移申请】，填写新参保地信息提交即可，无需回原参保地开具纸质凭证。',
      matchedPolicy: payPol,
      followUpPrompt: '以上为跨省社保转移办理指引。请问您接下来还需要了解什么？',
      followUps: [
        { action: 'ask', label: '我想了解灵活就业人员养老保险缴费标准' },
        { action: 'print', label: '打印本次咨询单' },
        { action: 'close', label: '暂时不需要，谢谢' },
      ],
    };
  }

  if (q.includes('社保卡') || q.includes('挂失')) {
    return {
      topic: 'social',
      answer:
        '申领或补换第三代社保卡，可本人持身份证前往就近合作银行“即时制卡网点”现场立等可取；如社保卡丢失，请先拨打 12333 或在“河北人社”APP 进行社保功能挂失，并同步联系发卡银行挂失金融账户。',
      matchedPolicy: payPol,
      followUpPrompt: '以上为社保卡办理与挂失说明。请问您接下来需要：',
      followUps: [
        { action: 'print', label: '打印本次咨询单' },
        { action: 'ask', label: '我想进一步了解退休办理条件与所需材料' },
        { action: 'close', label: '暂时不需要，谢谢' },
      ],
    };
  }

  // 默认：灵活就业养老缴费标准
  return {
    topic: 'social',
    answer: payPol
      ? '根据邢台市现行政策，灵活就业人员可在全口径社平工资的 60% 至 300% 之间自主选择缴费基数，养老保险缴费比例为 20%（其中 8% 记入个人账户）。按 60% 最低档测算，每月约需缴纳 816 元（具体以河北税务缴费系统核定为准）。'
      : '提示：当前知识库中【社保缴费】相关政策已全部标为作废，请联系管理员在「政策知识库」中恢复或上传最新有效政策文件后重新提问。',
    matchedPolicy: payPol,
    followUpPrompt: '以上是根据您的情况整理的缴费标准与参保说明。请问您是否需要进一步办理或了解？',
    followUps: [
      { action: 'ask', label: '是，我想了解如何办理参保登记与所需材料' },
      { action: 'calc', label: '使用官方公式精准测算不同档位缴费额', calcTab: 'pension' },
      { action: 'ask', label: '我想进一步了解退休办理条件与所需材料' },
      { action: 'print', label: '打印本次咨询单带去窗口办理' },
      { action: 'close', label: '暂时不需要，谢谢' },
    ],
  };
}
