import React from 'react';
import { useTranslation } from 'react-i18next';

interface OpacitySliderProps {
  /** Current opacity value (0-100) */
  value: number;
  /** Callback when opacity changes */
  onChange: (value: number) => void;
  /** Optional label override */
  label?: string;
}

/**
 * Opacity slider styled with Horus brand colors.
 *
 * Track uses --border color, thumb uses --gold accent.
 * Range input is 0-100 representing percentage.
 */
function OpacitySlider({ value, onChange, label }: OpacitySliderProps) {
  const { t } = useTranslation('Horus');

  return (
    <div className="flex flex-col gap-1 px-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">{label || t('opacity')}</span>
        <span className="text-xs text-gray-500 tabular-nums">{Math.round(value)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="horus-opacity-slider w-full h-1.5 rounded-full appearance-none cursor-pointer"
        style={{
          background: `linear-gradient(to right, hsl(45, 100%, 50%) ${value}%, hsl(0, 0%, 15%) ${value}%)`,
        }}
      />
    </div>
  );
}

export default OpacitySlider;
