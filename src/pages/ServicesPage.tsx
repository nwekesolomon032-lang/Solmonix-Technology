import React from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { GENERATED_ASSETS } from '../data/defaults';
import { useApp } from '../context/AppContext';
import { ServiceCategory } from '../types/solmonix';
import { SafeImage } from '../components/SafeImage';

function getServiceVisual(category: ServiceCategory): string {
  switch (category) {
    case 'Website Design':
      return GENERATED_ASSETS.heroComposition;
    case 'Website Development':
      return GENERATED_ASSETS.fintechWeb;
    case 'Graphic Design':
    case 'Logo & Branding':
      return GENERATED_ASSETS.brandIdentity;
    case 'AI Automation':
    case 'Data Analysis':
      return GENERATED_ASSETS.aiAutomation;
    case 'Video Editing':
      return GENERATED_ASSETS.videoEditing;
    default:
      return GENERATED_ASSETS.heroComposition;
  }
}

export const ServicesPage: React.FC = () => {
  const { siteSettings, projects, openProjectAssistant, openCaseStudy } = useApp();

  return (
    <div className="bg-white">
      {/* Page Header */}
      <section className="bg-[#071B3B] text-white py-16 sm:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#168BFF] uppercase mb-3">
              Services &amp; Capabilities
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white text-balance leading-tight mb-5">
              End-to-End Digital Solutions Engineered for Clarity and Growth.
            </h1>
            <p className="text-base sm:text-lg text-[#E8EDF4]/80 leading-relaxed">
              Every service is designed to solve concrete operational, brand, or
              conversion challenges—delivered directly with precision and zero agency bloat.
            </p>
          </div>
        </div>
      </section>

      {/* Seven Services Detailed Sections */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {siteSettings.services.map((service, idx) => {
            const matchingProjects = projects.filter(
              (p) => p.category === service.title
            );
            const visualUrl =
              matchingProjects[0]?.thumbnailUrl || getServiceVisual(service.title);

            return (
              <article
                key={service.id}
                className="rounded-3xl border border-[#E8EDF4] bg-white overflow-hidden"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Visual Column */}
                  <div className="lg:col-span-5 bg-[#071B3B] relative min-h-[260px]">
                    <SafeImage
                      src={visualUrl}
                      alt={`${service.title} visual showcase`}
                      className="w-full h-full object-cover"
                      fallbackTitle={service.title}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#071B3B]/80 via-[#071B3B]/20 to-transparent"
                    />
                    <div className="absolute bottom-5 left-6 right-6 text-white">
                      <p className="text-xs font-mono text-[#DCEEFF] tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · Service Discipline
                      </p>
                      <h2 className="text-2xl font-bold mt-1">{service.title}</h2>
                    </div>
                  </div>

                  {/* Content Column */}
                  <div className="lg:col-span-7 p-7 sm:p-10 space-y-6">
                    <div>
                      <p className="text-base sm:text-lg font-medium text-[#071B3B] leading-relaxed">
                        {service.fullDesc}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#E8EDF4]/45 p-4 border border-[#E8EDF4]">
                      <p className="text-xs font-semibold text-[#071B3B] mb-1">
                        Problems It Solves
                      </p>
                      <p className="text-sm text-[#111827]/80 leading-relaxed">
                        {service.problemsSolved}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#168BFF] mb-3">
                          Key Deliverables
                        </h3>
                        <ul className="space-y-2">
                          {service.deliverables.map((d) => (
                            <li
                              key={d}
                              className="flex items-start gap-2.5 text-sm text-[#111827]/80"
                            >
                              <CheckCircle2 className="w-4 h-4 text-[#168BFF] mt-0.5 shrink-0" />
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#071B3B] mb-3">
                          Business Benefits
                        </h3>
                        <ul className="space-y-2">
                          {service.benefits.map((b) => (
                            <li
                              key={b}
                              className="flex items-start gap-2.5 text-sm text-[#111827]/80"
                            >
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-[#071B3B] mt-2 shrink-0"
                              />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Relevant Portfolio Examples + CTA */}
                    <div className="pt-5 border-t border-[#E8EDF4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="text-xs text-[#111827]/65">
                        {matchingProjects.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#071B3B]">
                              Example:
                            </span>
                            {matchingProjects.slice(0, 2).map((proj) => (
                              <button
                                key={proj.id}
                                type="button"
                                onClick={() => openCaseStudy(proj)}
                                className="text-[#168BFF] font-medium hover:underline"
                              >
                                {proj.title}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span>Custom scope tailored to your business brief</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openProjectAssistant(service.title)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors whitespace-nowrap shrink-0"
                      >
                        Request This Service
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
