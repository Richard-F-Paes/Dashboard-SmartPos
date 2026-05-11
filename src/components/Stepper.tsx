import React from 'react';
import { Check } from 'lucide-react';

interface StepperProps {
  currentStep: number;
  totalSteps: number;
  steps: string[];
  isDarkMode?: boolean;
}

export const Stepper: React.FC<StepperProps> = ({ currentStep, totalSteps, steps, isDarkMode = true }) => {
  const activeColor = isDarkMode ? '#C1FF72' : '#0ea5e9'; // Lime for Dark, Teal for Light
  const bgColor = isDarkMode ? '#080808' : '#ffffff';
  const borderColor = isDarkMode ? '#1e1e1e' : '#e2e8f0';
  const textColor = isDarkMode ? '#333' : '#94a3b8';
  const labelColor = isDarkMode ? 'text-white' : 'text-slate-900';

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-12 transition-all duration-500">
      <div className="relative flex items-center justify-between">
        {/* Progress Line Background */}
        <div className={`absolute top-1/2 left-0 w-full h-0.5 -translate-y-1/2 z-0 transition-colors ${
          isDarkMode ? 'bg-[#1e1e1e]' : 'bg-slate-100'
        }`}></div>
        
        {/* Active Progress Line */}
        <div 
          className="absolute top-1/2 left-0 h-0.5 transition-all duration-700 ease-in-out z-0"
          style={{ 
            width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%`,
            backgroundColor: activeColor,
            boxShadow: isDarkMode ? `0 0 10px ${activeColor}80` : 'none'
          }}
        ></div>

        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isActive = stepNumber <= currentStep;
          const isCurrent = stepNumber === currentStep;

          return (
            <div key={index} className="relative flex flex-col items-center z-10">
              <div 
                className="w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all duration-500"
                style={{
                  backgroundColor: bgColor,
                  borderColor: isActive ? activeColor : borderColor,
                  color: isActive ? activeColor : textColor,
                  boxShadow: (isDarkMode && isActive) ? `0 0 15px ${activeColor}4d` : 'none',
                  transform: isCurrent ? 'scale(1.25)' : 'scale(1)'
                }}
              >
                {stepNumber < currentStep ? (
                  <Check size={20} strokeWidth={3} />
                ) : (
                  <span className="text-sm font-black font-mono">{stepNumber}</span>
                )}
              </div>
              <div className="absolute -bottom-10 whitespace-nowrap text-center">
                <span className={`text-[10px] font-black uppercase tracking-widest transition-colors duration-300 ${
                  isActive ? labelColor : textColor
                }`}>
                  {step}
                </span>
                {isCurrent && (
                   <div className="w-1 h-1 rounded-full mx-auto mt-1 animate-pulse" style={{ backgroundColor: activeColor }}></div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
