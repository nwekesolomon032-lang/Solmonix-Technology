import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Code2,
  ExternalLink,
  Film,
  Layers,
  Layout,
  Palette,
  PenTool,
} from 'lucide-react';
import {
  BRAND_VIDEOS,
  OFFICIAL_LOGO_URL,
  PROCESS_STEPS,
  WHY_WORK_WITH_ME,
} from '../data/defaults';
import { useApp } from '../context/AppContext';
import { ServiceCategory } from '../types/solmonix';
import { HeroVisualComposition } from '../components/HeroVisualComposition';
import { SafeImage } from '../components/SafeImage';
import { LiveWebsiteHeroFrame } from '../components/LiveWebsiteHeroFrame';

function getServiceIcon(category: ServiceCategory) {
  switch (category) {
    case 'Website Design':
      return Layout;
    case 'Website Development':
      return Code2;
    case 'Graphic Design':
      return Layers;
    case 'Logo & Branding':
      return PenTool;
    case 'AI Automation':
      return Bot;
    case 'Data Analysis':
      return BarChart3;
    case 'Video Editing':
      return Film;
    default:
      return Palette;
  }
}

export const HomePage: React.FC = () => {
  const {
    siteSettings,
    projects,
    testimonials,
    navigate,
    openProjectAssistant,
    openCaseStudy,
  } = useApp();

  const featuredProjects = projects.filter((p) => p.featured).slice(0, 6);

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative bg-white border-b border-[#E8EDF4] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-stretch">
            {/* Left Side */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-[0.12em] text-[#168BFF] uppercase mb-4">
                {siteSettings.heroLabel}
              </p>

              <h1 className="text-[clamp(2.25rem,4vw,3.65rem)] font-extrabold text-[#071B3B] leading-[1.08] tracking-tight text-balance mb-6">
                {siteSettings.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-[#111827]/75 leading-relaxed max-w-xl mb-8">
                {siteSettings.heroSubheadline}
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-8">
                <button
                  type="button"
                  onClick={() => openProjectAssistant()}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors shadow-sm"
                >
                  Start a Project
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/projects')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#E8EDF4] bg-white text-[#071B3B] text-sm font-semibold hover:border-[#168BFF] hover:bg-[#DCEEFF]/30 transition-colors"
                >
                  Explore My Work
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Subtle Availability Indicator */}
              <div className="pt-5 border-t border-[#E8EDF4] flex items-center gap-3 text-xs font-medium text-[#111827]/70">
                <span className="w-5 h-px bg-[#168BFF]" aria-hidden="true" />
                <span>{siteSettings.availabilityText}</span>
              </div>
            </div>

            {/* Right Side */}
            <div className="lg:col-span-6 flex items-center">
              <HeroVisualComposition />
            </div>
          </div>
        </div>
      </section>

      {/* A. PROFESSIONAL STATISTICS */}
      <section className="bg-[#071B3B] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
            {siteSettings.stats.slice(0, 4).map((stat, idx) => (
              <div
                key={`${stat.label}-${idx}`}
                className={idx > 0 ? 'pt-6 sm:pt-0 sm:pl-8' : ''}
              >
                <p className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
                  {stat.value}
                </p>
                <p className="text-sm font-semibold text-[#DCEEFF] mt-1">
                  {stat.label}
                </p>
                <p className="text-xs text-[#E8EDF4]/65 mt-1 leading-relaxed">
                  {stat.context}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* B. INTRODUCTION & BRAND FILM */}
      <section className="bg-white py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#071B3B] text-white border border-[#071B3B] overflow-hidden shadow-xl">
                <div className="aspect-video w-full bg-black">
                  <video
                    src={BRAND_VIDEOS.studioIntro}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                    aria-label="SOLMONIX TECHNOLOGY Studio Introduction Video"
                  >
                    Your browser does not support video playback.
                  </video>
                </div>
                <div className="px-6 py-4 flex items-center justify-between gap-4 border-t border-white/10">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-black flex items-center justify-center border border-white/15 shrink-0">
                      <img
                        src={OFFICIAL_LOGO_URL}
                        alt="SOLMONIX TECHNOLOGY Official Emblem"
                        className="w-7 h-7 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold tracking-tight truncate">
                        SOLMONIX TECHNOLOGY · Studio Intro
                      </p>
                      <p className="text-xs text-[#DCEEFF]/75 truncate">
                        Design · Code · Automation · Data · Video
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/about')}
                    className="text-xs font-semibold text-white hover:text-[#168BFF] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    Read Profile
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase">
                About the Practice
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#071B3B] text-balance leading-tight">
                {siteSettings.introHeadline}
              </h2>
              <p className="text-base text-[#111827]/75 leading-relaxed">
                {siteSettings.introBody}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#071B3B] hover:text-[#168BFF] transition-colors"
                >
                  Learn more about SOLMONIX TECHNOLOGY
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. SERVICES OVERVIEW */}
      <section className="bg-[#E8EDF4]/40 py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase mb-2">
                Capabilities
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#071B3B] text-balance">
                Seven Integrated Digital Disciplines
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#071B3B] hover:text-[#168BFF] transition-colors shrink-0"
            >
              Explore Full Service Breakdown
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {siteSettings.services.map((service, index) => {
              const Icon = getServiceIcon(service.title);
              const isWide = index === 0;
              return (
                <div
                  key={service.id}
                  className={`rounded-2xl bg-white border border-[#E8EDF4] p-7 flex flex-col justify-between hover:border-[#168BFF]/50 transition-colors ${
                    isWide ? 'md:col-span-2 lg:col-span-2' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-5">
                      <div className="w-11 h-11 rounded-xl bg-[#DCEEFF]/70 text-[#071B3B] flex items-center justify-center">
                        <Icon className="w-5 h-5 text-[#168BFF]" />
                      </div>
                      <span className="text-xs font-mono text-[#111827]/45 tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#071B3B] mb-2.5">
                      {service.title}
                    </h3>
                    <p className="text-sm text-[#111827]/75 leading-relaxed mb-6">
                      {service.shortDesc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E8EDF4] flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => openProjectAssistant(service.title)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#168BFF] hover:text-[#071B3B] transition-colors"
                    >
                      Request Service
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/services')}
                      className="text-xs font-medium text-[#111827]/60 hover:text-[#071B3B] transition-colors"
                    >
                      Deliverables
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* D. FEATURED PROJECTS */}
      <section className="bg-white py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase mb-2">
                Selected Work
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#071B3B] text-balance">
                Featured Case Studies &amp; Demonstrations
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/projects')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#071B3B] hover:text-[#168BFF] transition-colors shrink-0"
            >
              View All Projects
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featuredProjects.map((project, idx) => {
              const isFlagshipSpan =
                featuredProjects.length % 2 === 1 && idx === 0;
              const hasValidLiveUrl =
                Boolean(project.liveUrl) &&
                /^https?:\/\//i.test(project.liveUrl.trim());
              return (
                <article
                  key={project.id}
                  className={`group rounded-2xl border border-[#E8EDF4] bg-white overflow-hidden flex flex-col justify-between hover:border-[#168BFF]/50 transition-colors ${
                    isFlagshipSpan ? 'md:col-span-2' : ''
                  }`}
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => openCaseStudy(project)}
                      className={`block w-full bg-[#071B3B] overflow-hidden text-left ${
                        isFlagshipSpan ? 'aspect-[16/9.5]' : 'aspect-[16/9.5]'
                      }`}
                    >
                      {hasValidLiveUrl ? (
                        <LiveWebsiteHeroFrame
                          liveUrl={project.liveUrl}
                          fallbackImageUrl={project.thumbnailUrl}
                          title={project.title}
                          className="group-hover:scale-[1.01] transition-transform duration-300"
                        />
                      ) : (
                        <SafeImage
                          src={project.thumbnailUrl}
                          alt={project.title}
                          className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                          fallbackTitle={project.title}
                        />
                      )}
                    </button>
                    <div className="p-7">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#111827]/60 mb-2">
                        <span className="font-semibold text-[#168BFF]">
                          {project.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {project.isDemo ? 'Demo Case Study' : 'Completed Work'}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-[#071B3B] mb-2.5">
                        {project.title}
                      </h3>
                      <p className="text-sm text-[#111827]/75 leading-relaxed">
                        {project.shortDescription}
                      </p>
                    </div>
                  </div>

                  <div className="px-7 pb-6 pt-3 border-t border-[#E8EDF4] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#111827]/55 truncate pr-4">
                      {project.tools.slice(0, 3).join(' · ')}
                    </span>
                    <div className="flex items-center gap-4 shrink-0">
                      {hasValidLiveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#168BFF] hover:text-[#071B3B] transition-colors whitespace-nowrap"
                        >
                          View Full Website
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openCaseStudy(project)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#071B3B] hover:text-[#168BFF] transition-colors whitespace-nowrap"
                      >
                        View Project
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. WHY WORK WITH ME */}
      <section className="bg-[#071B3B] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase mb-2">
              Why SOLMONIX TECHNOLOGY
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-white text-balance">
              Precision, Accountability, and Craft Across Every Deliverable
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_WORK_WITH_ME.map((item, idx) => (
              <div
                key={item.title}
                className="rounded-2xl bg-white/5 border border-white/10 p-7"
              >
                <p className="text-xs font-mono text-[#168BFF] mb-3 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </p>
                <h3 className="text-lg font-bold text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#E8EDF4]/75 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* F. WORKING PROCESS */}
      <section className="bg-white py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase mb-2">
              Working Process
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#071B3B] text-balance">
              A Structured Path From Idea to Launch
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[#E8EDF4] bg-[#E8EDF4]/25 p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-mono font-semibold text-[#168BFF] tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="text-lg font-bold text-[#071B3B] mt-2 mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#111827]/75 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* G. TESTIMONIALS */}
      <section className="bg-[#E8EDF4]/40 py-20 border-b border-[#E8EDF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#168BFF] uppercase mb-2">
              Client Feedback
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#071B3B] text-balance">
              Client Perspectives &amp; Verified Outcomes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-[#E8EDF4] p-7 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#111827]/55 mb-4">
                    {item.isPlaceholder
                      ? `Editable Placeholder · ${item.projectType}`
                      : `Verified Client · ${item.projectType}`}
                  </p>
                  <blockquote className="text-sm text-[#111827]/85 leading-relaxed mb-6">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>
                <div className="pt-4 border-t border-[#E8EDF4]">
                  <p className="text-sm font-bold text-[#071B3B]">
                    {item.clientName}
                  </p>
                  <p className="text-xs text-[#111827]/60 mt-0.5">
                    {item.role} · {item.company}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* H. FINAL CTA */}
      <section className="bg-white py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-[#071B3B] via-[#0B2552] to-[#071B3B] text-white p-8 sm:p-14 text-center border border-[#071B3B]">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#DCEEFF] uppercase mb-3">
              Start Your Next Engagement
            </p>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white text-balance mb-5">
              Have an Idea? Let&rsquo;s Make It Extraordinary.
            </h2>
            <p className="text-base text-[#E8EDF4]/80 max-w-2xl mx-auto mb-8 leading-relaxed">
              Share your vision through our guided interactive project assistant or reach
              out directly to discuss scope, timelines, and deliverables.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => openProjectAssistant()}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-white hover:text-[#071B3B] transition-colors"
              >
                Discuss Your Project
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                Go to Contact Page
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
