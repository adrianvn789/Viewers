import React from 'react';
import { Icons } from '@ohif/ui-next';

interface HorusUploadFabProps {
  onClick: () => void;
  visible: boolean;
}

const HorusUploadFab: React.FC<HorusUploadFabProps> = ({ onClick, visible }) => {
  if (!visible) {
    return null;
  }

  return (
    <button
      onClick={onClick}
      aria-label="Upload DICOM files"
      className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#1A1A1A] border border-[#C5A55A] shadow-lg shadow-[#D4AF37]/10 transition-all duration-200 hover:bg-[#252525] hover:border-[#D4AF37] hover:shadow-[#D4AF37]/20"
    >
      <Icons.Add className="h-6 w-6 text-[#D4AF37]" />
    </button>
  );
};

export default HorusUploadFab;
