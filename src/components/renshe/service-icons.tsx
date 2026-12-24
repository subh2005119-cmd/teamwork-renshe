import React from 'react';

export const IconChatBadge: React.FC = () => (
  <svg
    className="w-12 h-12 shrink-0 drop-shadow-xs"
    viewBox="0 0 48 48"
    fill="none"
  >
    <defs>
      <linearGradient id="icChat" x1="4" y1="4" x2="44" y2="44">
        <stop stopColor="#4AA3F0" />
        <stop offset="1" stopColor="#1565C0" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#icChat)" />
    <path
      d="M12 16C12 13.8 13.8 12 16 12H32C34.2 12 36 13.8 36 16V27C36 29.2 34.2 31 32 31H22L15 36.5V31H16C13.8 31 12 29.2 12 27V16Z"
      fill="white"
      fillOpacity="0.95"
    />
    <rect x="18" y="19" width="2.8" height="6" rx="1.4" fill="#2979C2" />
    <rect x="22.6" y="16" width="2.8" height="12" rx="1.4" fill="#1565C0" />
    <rect x="27.2" y="18.5" width="2.8" height="7" rx="1.4" fill="#4A9FE0" />
  </svg>
);

export const IconCalcBadge: React.FC = () => (
  <svg
    className="w-12 h-12 shrink-0 drop-shadow-xs"
    viewBox="0 0 48 48"
    fill="none"
  >
    <defs>
      <linearGradient id="icCalc" x1="4" y1="4" x2="44" y2="44">
        <stop stopColor="#38BDF8" />
        <stop offset="1" stopColor="#0369A1" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#icCalc)" />
    <rect
      x="12"
      y="10"
      width="24"
      height="28"
      rx="4.5"
      fill="white"
      fillOpacity="0.95"
    />
    <rect x="15.5" y="13.5" width="17" height="6" rx="2" fill="#BAE6FD" />
    <circle cx="18" cy="24.5" r="2" fill="#0284C7" />
    <circle cx="24" cy="24.5" r="2" fill="#0284C7" />
    <circle cx="30" cy="24.5" r="2" fill="#0284C7" />
    <circle cx="18" cy="31" r="2" fill="#0284C7" />
    <rect x="22" y="29" width="10" height="4" rx="2" fill="#0369A1" />
  </svg>
);

export const IconGuideBadge: React.FC = () => (
  <svg
    className="w-12 h-12 shrink-0 drop-shadow-xs"
    viewBox="0 0 48 48"
    fill="none"
  >
    <defs>
      <linearGradient id="icGuide" x1="4" y1="4" x2="44" y2="44">
        <stop stopColor="#2DD4BF" />
        <stop offset="1" stopColor="#0F766E" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#icGuide)" />
    <rect
      x="12"
      y="11"
      width="21"
      height="26"
      rx="4"
      fill="white"
      fillOpacity="0.95"
    />
    <rect x="16" y="16" width="10" height="2.6" rx="1.3" fill="#0D9488" />
    <rect x="16" y="21.5" width="13" height="2.6" rx="1.3" fill="#99F6E4" />
    <rect x="16" y="27" width="9" height="2.6" rx="1.3" fill="#99F6E4" />
    <circle
      cx="32.5"
      cy="31.5"
      r="7.5"
      fill="#0F766E"
      stroke="white"
      strokeWidth="2"
    />
    <path
      d="M29.2 31.5L31.5 33.8L36 29.3"
      stroke="white"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconPrintBadge: React.FC = () => (
  <svg
    className="w-12 h-12 shrink-0 drop-shadow-xs"
    viewBox="0 0 48 48"
    fill="none"
  >
    <defs>
      <linearGradient id="icPrint" x1="4" y1="4" x2="44" y2="44">
        <stop stopColor="#818CF8" />
        <stop offset="1" stopColor="#3730A3" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#icPrint)" />
    <rect x="15" y="10" width="18" height="8" rx="2" fill="#E0E7FF" />
    <rect
      x="10"
      y="16"
      width="28"
      height="14"
      rx="4"
      fill="white"
      fillOpacity="0.96"
    />
    <circle cx="33" cy="21" r="1.8" fill="#4F46E5" />
    <rect
      x="15"
      y="25"
      width="18"
      height="13"
      rx="2.5"
      fill="#EEF2FF"
      stroke="#4338CA"
      strokeWidth="1.5"
    />
    <rect x="18.5" y="29" width="11" height="2" rx="1" fill="#4F46E5" />
    <rect x="18.5" y="33" width="8" height="2" rx="1" fill="#818CF8" />
  </svg>
);

export const IconSocialTopic: React.FC = () => (
  <svg className="w-11 h-11 shrink-0" viewBox="0 0 44 44" fill="none">
    <rect width="44" height="44" rx="12" fill="#D5E8FA" />
    <path
      d="M22 8L34 13V22.5C34 29.8 28.8 35.4 22 37.5C15.2 35.4 10 29.8 10 22.5V13L22 8Z"
      fill="#1E72C4"
    />
    <path
      d="M22 14.5L24 19L29 19.6L25.2 23L26.2 28L22 25.5L17.8 28L18.8 23L15 19.6L20 19L22 14.5Z"
      fill="#FDE047"
    />
  </svg>
);

export const IconMedicalTopic: React.FC = () => (
  <svg className="w-11 h-11 shrink-0" viewBox="0 0 44 44" fill="none">
    <rect width="44" height="44" rx="12" fill="#D0EEF6" />
    <path
      d="M22 35C22 35 10 27.6 10 18.2C10 14 13.3 11 17.2 11C19.6 11 21.1 12.2 22 13.8C22.9 12.2 24.4 11 26.8 11C30.7 11 34 14 34 18.2C34 27.6 22 35 22 35Z"
      fill="#0284C7"
    />
    <rect x="20" y="17.5" width="4" height="10" rx="1" fill="white" />
    <rect x="17" y="20.5" width="10" height="4" rx="1" fill="white" />
  </svg>
);

export const IconJobTopic: React.FC = () => (
  <svg className="w-11 h-11 shrink-0" viewBox="0 0 44 44" fill="none">
    <rect width="44" height="44" rx="12" fill="#D3EFE7" />
    <path
      d="M17 14V12C17 10.9 17.9 10 19 10H25C26.1 10 27 10.9 27 12V14"
      stroke="#0F766E"
      strokeWidth="2.4"
    />
    <rect x="9" y="14" width="26" height="20" rx="4" fill="#0D9488" />
    <path d="M9 22H35" stroke="#99F6E4" strokeWidth="2" />
    <rect x="19.5" y="20" width="5" height="4.5" rx="1.2" fill="white" />
  </svg>
);

export const IconKnowledgeAdmin: React.FC = () => (
  <svg className="w-11 h-11 shrink-0" viewBox="0 0 44 44" fill="none">
    <rect width="44" height="44" rx="12" fill="#FBEBC7" />
    <path
      d="M11 13C11 11.3 12.3 10 14 10H31C32.1 10 33 10.9 33 12V32C33 33.1 32.1 34 31 34H14C12.3 34 11 32.7 11 31V13Z"
      fill="#D97706"
    />
    <rect x="15" y="14" width="14" height="3" rx="1.5" fill="#FEF3C7" />
    <rect x="15" y="20" width="10" height="2.5" rx="1.2" fill="#FDE68A" />
    <path
      d="M11 29.5H33V32C33 33.1 32.1 34 31 34H14C12.3 34 11 32.7 11 31V29.5Z"
      fill="#FEF3C7"
    />
  </svg>
);

export const IconFilesAdmin: React.FC = () => (
  <svg className="w-11 h-11 shrink-0" viewBox="0 0 44 44" fill="none">
    <rect width="44" height="44" rx="12" fill="#D5E8FA" />
    <path
      d="M12 10H25L33 18V33C33 34.1 32.1 35 31 35H12C10.9 35 10 34.1 10 33V12C10 10.9 10.9 10 12 10Z"
      fill="#2979C2"
    />
    <path d="M25 10V18H33L25 10Z" fill="#93C5FD" />
    <rect x="15" y="21" width="13" height="2.4" rx="1.2" fill="white" />
    <rect x="15" y="26.5" width="9" height="2.4" rx="1.2" fill="#DBEAFE" />
  </svg>
);

export const IconRecordsAdmin: React.FC = () => (
  <svg className="w-11 h-11 shrink-0" viewBox="0 0 44 44" fill="none">
    <rect width="44" height="44" rx="12" fill="#E6DCF8" />
    <rect x="11" y="24" width="5" height="10" rx="2" fill="#9333EA" />
    <rect x="19.5" y="18" width="5" height="16" rx="2" fill="#7E22CE" />
    <rect x="28" y="12" width="5" height="22" rx="2" fill="#581C87" />
    <path
      d="M12 19L21 13L30 9.5"
      stroke="#A855F7"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);
