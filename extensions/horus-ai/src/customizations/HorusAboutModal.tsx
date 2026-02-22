import React from 'react';

const HorusAboutModal: React.FC = () => {
  return (
    <div className="flex flex-col items-center gap-6 p-6">
      {/* Eye of Horus logo - inline SVG matching the header logo */}
      <svg
        width="48"
        height="48"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-[#D4AF37]"
      >
        <path
          d="M4 32 C4 32 16 12 32 12 C48 12 60 32 60 32 C60 32 48 44 32 44 C16 44 4 32 4 32Z"
          stroke="currentColor"
          strokeWidth="2.5"
          fill="none"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="30" r="10" stroke="currentColor" strokeWidth="2" fill="none" />
        <circle cx="32" cy="30" r="4" fill="currentColor" />
        <path
          d="M32 44 C32 44 28 52 24 56"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M8 24 C8 24 20 8 36 8 C48 8 56 18 58 24"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      {/* Brand name */}
      <h2
        style={{ fontFamily: 'Montserrat, sans-serif' }}
        className="text-xl font-semibold tracking-wide text-[#E8E8E8]"
      >
        HORUS MEDICAL
      </h2>

      {/* Version and description */}
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm text-[#8A8A8A]">
          AI-Powered DICOM Viewer
        </p>
        <p className="text-xs text-[#6B6B6B]">
          Version 1.0.0-dev
        </p>
      </div>

      {/* Subtle gold divider */}
      <div className="h-px w-32 bg-[#C5A55A]/30" />

      {/* Brief description */}
      <p className="max-w-sm text-center text-xs leading-relaxed text-[#8A8A8A]">
        Intelligent measurement display and volumetric analysis for diagnostic imaging.
        Designed for radiologists who demand precision.
      </p>
    </div>
  );
};

// CustomizationService expects specific shape:
// - menuTitle: label in the dropdown menu
// - title: modal header text
// - containerClassName: Tailwind class for modal width
export default Object.assign(HorusAboutModal, {
  menuTitle: 'About',
  title: 'About Horus Medical',
  containerClassName: 'max-w-md',
});
