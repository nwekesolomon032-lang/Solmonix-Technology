import React, { useState } from 'react';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { SERVICE_CATEGORIES } from '../data/defaults';
import { useApp } from '../context/AppContext';
import { ServiceCategory } from '../types/solmonix';
import { SafeImage } from '../components/SafeImage';
import { LiveWebsiteHeroFrame } from '../components/LiveWebsiteHeroFrame';

type FilterOption = 'All Projects' | ServiceCategory;

const FILTER_OPTIONS: FilterOption[] = [
  'All Projects',
  ...SERVICE_CATEGORIES,
];

export const ProjectsPage: React.FC = () => {
  const { projects, openCaseStudy, openProjectAssistant } = useApp();
  const [selectedCategory, setSelectedCategory] =
    useState<FilterOption>('All Projects');

  const filteredProjects =
    selectedCategory === 'All Projects'
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <section className="bg-[#071B3B] text-white py-16 sm:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#168BFF] uppercase mb-3">
              Portfolio &amp; Case Studies
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white text-balance leading-tight mb-5">
              Work Crafted Across Design, Code, Automation, Data, and Video.
            </h1>
            <p className="text-base text-[#E8EDF4]/80 leading-relaxed">
              Explore interactive case studies detailing challenge, architecture, tools,
              and outcomes. Demonstration showcases are clearly labeled as demo work.
            </p>
          </div>
        </div>
      </section>

      {/* Filter Bar & Gallery */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Interactive Segmented Category Filter */}
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#E8EDF4]/60 border border-[#E8EDF4]"
          >
            {FILTER_OPTIONS.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#071B3B] text-white shadow-sm'
                      : 'text-[#111827]/75 hover:text-[#071B3B] hover:bg-white/70'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Projects Grid */}
          {filteredProjects.length === 0 ? (
            <div className="rounded-2xl border border-[#E8EDF4] p-12 text-center space-y-4">
              <p className="text-lg font-bold text-[#071B3B]">
                No projects published in {selectedCategory} yet
              </p>
              <p className="text-sm text-[#111827]/70 max-w-md mx-auto">
                Looking for work in this discipline? Start a conversation and I can walk
                you through relevant capabilities and build a tailored plan.
              </p>
              <button
                type="button"
                onClick={() =>
                  openProjectAssistant(
                    selectedCategory === 'All Projects'
                      ? undefined
                      : selectedCategory
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#168BFF] text-white text-sm font-semibold"
              >
                Start a {selectedCategory} Project
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredProjects.map((project) => {
                const hasValidLiveUrl =
                  Boolean(project.liveUrl) &&
                  /^https?:\/\//i.test(project.liveUrl.trim());
                return (
                  <article
                    key={project.id}
                    className="group rounded-2xl border border-[#E8EDF4] bg-white overflow-hidden flex flex-col justify-between hover:border-[#168BFF]/55 transition-colors"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => openCaseStudy(project)}
                        className="block w-full aspect-[16/9.5] bg-[#071B3B] overflow-hidden text-left"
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
                            className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                            fallbackTitle={project.title}
                          />
                        )}
                      </button>

                      <div className="p-6">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#111827]/60 mb-2">
                          <span className="font-semibold text-[#168BFF]">
                            {project.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {project.isDemo ? 'Demo Case Study' : 'Completed Work'}
                          </span>
                        </div>

                        <h2 className="text-lg font-bold text-[#071B3B] mb-2">
                          {project.title}
                        </h2>
                        <p className="text-sm text-[#111827]/75 leading-relaxed">
                          {project.shortDescription}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-3 border-t border-[#E8EDF4] flex items-center justify-between gap-3">
                      <span className="text-xs text-[#111827]/55 truncate">
                        {project.tools.slice(0, 2).join(' · ')}
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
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
          )}
        </div>
      </section>
    </div>
  );
};
