import React from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { BRAND_VIDEOS, PROCESS_STEPS } from '../data/defaults';
import { useApp } from '../context/AppContext';
import { SafeImage } from '../components/SafeImage';

export const AboutPage: React.FC = () => {
  const { siteSettings, openProjectAssistant, navigate } = useApp();

  return (
    <div className="bg-white">
      {/* Intro & Portrait Split */}
      <section className="border-b border-[#E8EDF4] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-semibold tracking-[0.12em] text-[#168BFF] uppercase">
                About SOLMONIX TECHNOLOGY
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#071B3B] leading-[1.1] text-balance">
                {siteSettings.aboutHeadline}
              </h1>
              <p className="text-base sm:text-lg text-[#111827]/80 leading-relaxed">
                {siteSettings.aboutBio}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-6 border-t border-[#E8EDF4]">
                <div>
                  <p className="text-2xl font-extrabold text-[#071B3B] font-mono tabular-nums">
                    4 Years
                  </p>
                  <p className="text-xs text-[#111827]/65 mt-1">
                    Professional Experience
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#071B3B] font-mono tabular-nums">
                    7 Disciplines
                  </p>
                  <p className="text-xs text-[#111827]/65 mt-1">
                    Creative &amp; Technical Scope
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-2xl font-extrabold text-[#071B3B]">
                    Direct
                  </p>
                  <p className="text-xs text-[#111827]/65 mt-1">
                    Independent Specialist Focus
                  </p>
                </div>
              </div>

              <div className="pt-4 flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={() => openProjectAssistant()}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors"
                >
                  Start a Project
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/projects')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#E8EDF4] text-[#071B3B] text-sm font-semibold hover:border-[#168BFF] transition-colors"
                >
                  View Portfolio
                </button>
              </div>
            </div>

            {/* Right Portrait */}
            <div className="lg:col-span-5">
              <div className="max-w-sm lg:max-w-[380px] mx-auto lg:ml-auto rounded-2xl overflow-hidden border border-[#E8EDF4] bg-[#071B3B] shadow-xl">
                <div className="aspect-[4/5] w-full overflow-hidden">
                  <SafeImage
                    src={siteSettings.founderPortraitUrl}
                    alt="Founder and Digital Solutions Specialist at SOLMONIX TECHNOLOGY"
                    className="w-full h-full object-cover object-top"
                    fallbackTitle="Founder Portrait — SOLMONIX TECHNOLOGY"
                  />
                </div>
                <div className="p-5 bg-[#071B3B] text-white border-t border-white/10">
                  <p className="text-sm font-bold">
                    Lead Specialist · SOLMONIX TECHNOLOGY
                  </p>
                  <p className="text-xs text-[#DCEEFF]/75 mt-1">
                    Digital Solutions Specialist · Creative Designer · Technology Professional
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Philosophy & Approach */}
      <section className="bg-[#E8EDF4]/40 py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-8 sm:p-10 space-y-4">
              <p className="text-xs font-semibold text-[#168BFF] uppercase tracking-[0.1em]">
                01. Creative Philosophy
              </p>
              <h2 className="text-2xl font-bold text-[#071B3B]">
                Clarity Over Noise
              </h2>
              <p className="text-sm sm:text-base text-[#111827]/75 leading-relaxed">
                {siteSettings.aboutPhilosophy}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#E8EDF4] p-8 sm:p-10 space-y-4">
              <p className="text-xs font-semibold text-[#168BFF] uppercase tracking-[0.1em]">
                02. Problem-Solving Approach
              </p>
              <h2 className="text-2xl font-bold text-[#071B3B]">
                Business Outcomes First
              </h2>
              <p className="text-sm sm:text-base text-[#111827]/75 leading-relaxed">
                {siteSettings.aboutApproach}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Introduction Video */}
      <section className="bg-white py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase">
                Studio Introduction
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#071B3B] text-balance leading-tight">
                Meet the Mind Behind SOLMONIX TECHNOLOGY
              </h2>
              <p className="text-sm sm:text-base text-[#111827]/75 leading-relaxed">
                A brief introduction to how I approach design, full-stack web
                engineering, AI automation, data clarity, and visual storytelling for
                founders and growing businesses.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => openProjectAssistant()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                >
                  Discuss Your Project
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl overflow-hidden border border-[#E8EDF4] bg-[#071B3B] shadow-xl">
                <div className="aspect-video w-full bg-black">
                  <video
                    src={BRAND_VIDEOS.studioIntro}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                    aria-label="SOLMONIX TECHNOLOGY Studio Portfolio Introduction Video"
                  >
                    Your browser does not support video playback.
                  </video>
                </div>
                <div className="px-5 py-3.5 flex items-center justify-between gap-4 border-t border-white/10 text-xs text-[#DCEEFF]/80">
                  <span className="font-semibold text-white">
                    Founder Portfolio Overview · SOLMONIX TECHNOLOGY
                  </span>
                  <span className="font-mono tabular-nums text-[#E8EDF4]/65 shrink-0">
                    HD 16:9
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Technical & Creative Expertise + Tools */}
      <section className="py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase">
                Expertise
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#071B3B]">
                Technical &amp; Creative Capabilities
              </h2>
              <p className="text-sm sm:text-base text-[#111827]/75 leading-relaxed">
                Working independently means every layer of your project is aligned. I
                design interfaces that feel authoritative, write the code that powers
                them, connect the AI automations behind them, and craft the brand
                visuals and videos that launch them.
              </p>
              <ul className="space-y-3 pt-2">
                {siteSettings.services.map((svc) => (
                  <li
                    key={svc.id}
                    className="flex items-start gap-3 text-sm text-[#111827]/85"
                  >
                    <Check className="w-4 h-4 text-[#168BFF] mt-0.5 shrink-0" />
                    <span>
                      <strong className="text-[#071B3B]">{svc.title}:</strong>{' '}
                      {svc.shortDesc}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#071B3B] text-white p-8 sm:p-10 h-full flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase mb-2">
                    Stack &amp; Ecosystem
                  </p>
                  <h3 className="text-2xl font-bold text-white mb-6">
                    Tools &amp; Technologies
                  </h3>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-3.5">
                    {siteSettings.toolsAndTech.map((tool) => (
                      <div
                        key={tool}
                        className="py-2 border-b border-white/10 text-sm text-[#E8EDF4]/90 font-medium"
                      >
                        {tool}
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#DCEEFF]/70 mt-8">
                  Stack selection is always tailored to your project&rsquo;s maintainability,
                  budget, and performance goals.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Working Process */}
      <section className="bg-[#E8EDF4]/30 py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase mb-2">
              Workflow
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#071B3B]">
              Five-Stage Working Process
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {PROCESS_STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-2xl bg-white border border-[#E8EDF4] p-6"
              >
                <p className="text-xs font-mono font-semibold text-[#168BFF] tabular-nums">
                  {s.step}
                </p>
                <h3 className="text-lg font-bold text-[#071B3B] mt-2 mb-2">
                  {s.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#111827]/75 leading-relaxed">
                  {s.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-bold text-[#071B3B] text-balance">
            Ready to collaborate directly on your next project?
          </h2>
          <p className="text-sm sm:text-base text-[#111827]/75 max-w-xl mx-auto">
            Use the guided project assistant to share your vision in minutes, or reach
            out directly via email or WhatsApp.
          </p>
          <button
            type="button"
            onClick={() => openProjectAssistant()}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
          >
            Start a Project
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
