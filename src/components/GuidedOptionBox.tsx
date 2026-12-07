import React from 'react';

export interface GuidedOptionItem {
  label: string;
  onClick: () => void;
}

interface GuidedOptionBoxProps {
  prompt?: string;
  options: GuidedOptionItem[];
  className?: string;
}

/**
 * 常见问题 / 追问引导选项框（严格参照用户提供的圆角全宽堆叠按钮样式）
 */
export const GuidedOptionBox: React.FC<GuidedOptionBoxProps> = ({
  prompt,
  options,
  className = '',
}) => {
  if (!options.length) return null;

  return (
    <div className={className}>
      {prompt && (
        <p className="text-sm text-[#0E2A47] leading-relaxed mb-3 font-medium">{prompt}</p>
      )}
      <div className="rounded-2xl border border-[#C9DCEF] bg-[#F7FBFF] p-3 sm:p-4 space-y-2.5 shadow-xs">
        {options.map((opt, idx) => (
          <button
            key={`${opt.label}-${idx}`}
            type="button"
            onClick={opt.onClick}
            className="w-full text-left px-4 py-3 rounded-xl bg-white hover:bg-[#EAF4FD] border border-[#D4E4F4] hover:border-[#4A9FE0] text-sm sm:text-base text-[#132E4A] hover:text-[#1558A0] font-normal transition cursor-pointer shadow-[0_1px_2px_rgba(21,101,192,0.04)] active:scale-[0.995]"
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};
