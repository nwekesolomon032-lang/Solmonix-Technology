import React from 'react';
import { motion } from 'motion/react';
import { OFFICIAL_LOGO_URL, GENERATED_ASSETS } from '../data/defaults';
import { SafeImage } from './SafeImage';

export const HeroVisualComposition: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full h-full flex flex-col justify-center"
    >
      {/* Main Studio Composition Frame */}
      <div className="relative rounded-2xl overflow-hidden bg-[#071B3B] border border-[#071B3B]/15 shadow-2xl">
        <div className="aspect-[16/10] w-full relative">
          <SafeImage
            src={GENERATED_ASSETS.heroComposition}
            alt="SOLMONIX TECHNOLOGY desktop web platform and mobile UI mockup composition"
            className="w-full h-full object-cover"
            fallbackTitle="Desktop & Mobile Digital Showcase"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#071B3B]/75 via-transparent to-transparent"
          />

          {/* Bottom Editorial Caption Inside Frame */}
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#DCEEFF]/80">
                Web Systems · Branding · AI Workflows · Video
              </p>
              <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                Multi-discipline execution under one specialist studio
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-2.5 bg-black/80 backdrop-blur-md border border-white/15 rounded-lg px-3 py-2 shrink-0">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="SOLMONIX Emblem"
                className="w-5 h-5 object-contain"
                referrerPolicy="no-referrer"
              />
              <span className="text-xs font-semibold text-white whitespace-nowrap">
                SOLMONIX
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Supporting Showcase Strip (Brand, Analytics, Automation) */}
      <div className="grid grid-cols-3 gap-3 mt-3">
        {/* Card 1: Brand Identity Preview */}
        <div className="rounded-xl border border-[#E8EDF4] bg-white p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-semibold text-[#071B3B] truncate">
              Brand System
            </span>
            <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#071B3B]" />
              <span className="w-2.5 h-2.5 rounded-sm bg-[#168BFF]" />
              <span className="w-2.5 h-2.5 rounded-sm bg-[#E8EDF4]" />
            </div>
          </div>
          <div className="aspect-[16/10] rounded-lg overflow-hidden bg-[#E8EDF4]">
            <SafeImage
              src={GENERATED_ASSETS.brandIdentity}
              alt="Brand identity stationery mockup"
              className="w-full h-full object-cover"
              fallbackTitle="Brand Identity"
            />
          </div>
        </div>

        {/* Card 2: AI Automation Preview */}
        <div className="rounded-xl border border-[#E8EDF4] bg-white p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-semibold text-[#071B3B] truncate">
              AI Automation
            </span>
            <span className="text-[11px] font-mono text-[#168BFF] tabular-nums">
              API
            </span>
          </div>
          <div className="aspect-[16/10] rounded-lg overflow-hidden bg-[#071B3B]">
            <SafeImage
              src={GENERATED_ASSETS.aiAutomation}
              alt="AI automation workflow diagram mockup"
              className="w-full h-full object-cover"
              fallbackTitle="AI Automation"
            />
          </div>
        </div>

        {/* Card 3: Analytics & Video Preview */}
        <div className="rounded-xl border border-[#E8EDF4] bg-white p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-semibold text-[#071B3B] truncate">
              Data &amp; Media
            </span>
            <span className="text-[11px] font-mono text-[#111827]/60 tabular-nums">
              16:9
            </span>
          </div>
          <div className="aspect-[16/10] rounded-lg overflow-hidden bg-[#071B3B]">
            <SafeImage
              src={GENERATED_ASSETS.videoEditing}
              alt="Video editing and color grading suite mockup"
              className="w-full h-full object-cover"
              fallbackTitle="Video & Media"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
};
