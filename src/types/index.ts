export type TopicKey = 'social' | 'medical' | 'job';

export type UserRole = 'guest' | 'staff' | 'admin';

export interface UserAccount {
  id: string;
  name: string;
  account: string;
  email?: string;
  phone?: string;
  stationName: string;
  role: UserRole;
  password?: string;
}

export interface PolicyCitation {
  docId: string;
  docTitle: string;
  docNo: string;
  clause: string;
  status: 'active' | 'deprecated';
  excerpt: string;
}

export interface FollowUpOption {
  action: 'ask' | 'calc' | 'print' | 'records' | 'close';
  label: string;
  calcTab?: 'pension' | 'unemployment' | 'retire';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  inputMode?: 'text' | 'voice' | 'calc';
  citation?: PolicyCitation;
  followUpPrompt?: string;
  followUps?: FollowUpOption[];
  recordId?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  topic: TopicKey;
  createdAt: string;
  messages: ChatMessage[];
}

export interface PolicyItem {
  id: string;
  title: string;
  docNo: string;
  topic: TopicKey;
  topicName: string;
  chunks: number;
  status: 'active' | 'deprecated';
  effectiveDate: string;
  summary: string;
  excerpt: string;
  sourceFileId?: string;
}

export interface PolicyFileItem {
  id: string;
  fileName: string;
  docNo: string;
  topic: TopicKey;
  topicName: string;
  sizeText: string;
  uploadedAt: string;
  chunks: number;
  status: 'active' | 'linked-calc';
  linkedPolicyId?: string;
}

export interface ConsultationRecord {
  id: string;
  code: string;
  sessionId: string;
  topic: TopicKey;
  inputMode: 'text' | 'voice' | 'calc';
  question: string;
  answer: string;
  citationDocNo?: string;
  citationTitle?: string;
  maskedPrivacyTag: string;
  stationName: string;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  staffNo: string;
  position: string;
  maskedPhone: string;
  status: '在线值班' | '在岗' | '正常';
}
