import React from 'react';
import { Icons } from '@ohif/ui-next';

interface HorusStatsBarProps {
  totalStudies: number;
  isLoading: boolean;
}

const HorusStatsBar: React.FC<HorusStatsBarProps> = ({ totalStudies, isLoading }) => {
  return (
    <div className="flex w-full items-center bg-[#1A1A1A] px-6 py-1 border-b border-[#C5A55A]/30">
      {/* Total Studies */}
      <div className="flex items-center gap-1.5">
        <Icons.Search className="h-3 w-3 text-[#8A8A8A]" />
        <span className="text-xs font-montserrat tracking-wide text-[#8A8A8A]">
          <span className="text-[#E8E8E8]">{isLoading ? '...' : totalStudies}</span> studies
        </span>
      </div>

      {/* Gold separator */}
      <div className="mx-4 h-4 border-l border-[#C5A55A]" />

      {/* AI Pending placeholder */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-montserrat tracking-wide text-[#8A8A8A]">
          AI pending: <span className="text-[#E8E8E8]">--</span>
        </span>
      </div>

      {/* Gold separator */}
      <div className="mx-4 h-4 border-l border-[#C5A55A]" />

      {/* Recent placeholder */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-montserrat tracking-wide text-[#8A8A8A]">
          Recent: <span className="text-[#E8E8E8]">--</span>
        </span>
      </div>
    </div>
  );
};

export default HorusStatsBar;
