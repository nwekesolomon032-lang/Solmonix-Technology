import React, { useEffect, useState } from 'react';
import { X, ExternalLink, ArrowUpRight, Play } from 'lucide-react';
import { ProjectItem } from '../types/solmonix';
import { SafeImage } from './SafeImage';
import { LiveWebsiteHeroFrame } from './LiveWebsiteHeroFrame';
import { useApp } from '../context/AppContext';

interface ProjectCaseStudyModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeVideoUrl(url: string): boolean {
  if (url.startsWith('/assets/') || url.startsWith('/uploads/')) {
    return true;
  }
  return isSafeExternalUrl(url);
}

function isDirectVideoFile(url: string): boolean {
  const cleanPath = url.split('?')[0].split('#')[0].toLowerCase();
  return (
    cleanPath.endsWith('.mp4') ||
    cleanPath.endsWith('.webm') ||
    cleanPath.endsWith('.mov') ||
    cleanPath.endsWith('.m4v')
  );
}

export const ProjectCaseStudyModal: React.FC<ProjectCaseStudyModalProps> = ({
  project,
  onClose,
}) => {
  const { openProjectAssistant } = useApp();
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (project) {
      setActiveImage(project.thumbnailUrl || project.screenshots?.[0] || '');
    }
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const gallery = Array.from(
    new Set(
      [project.thumbnailUrl, ...(project.screenshots || [])].filter(Boolean)
    )
  );

  const hasValidLiveUrl = project.liveUrl && isSafeExternalUrl(project.liveUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3B]/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl border border-[#E8EDF4] shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E8EDF4] bg-white shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#111827]/65 mb-1.5">
              <span className="font-semibold text-[#168BFF]">{project.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#071B3B]">
                {project.isDemo ? 'Demonstration Case Study' : 'Completed Work'}
              </span>
              {project.clientIndustry && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{project.clientIndustry}</span>
                </>
              )}
            </div>
            <h2
              id="case-study-title"
              className="text-xl sm:text-2xl font-bold text-[#071B3B] text-balance"
            >
              {project.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-lg border border-[#E8EDF4] flex items-center justify-center text-[#111827]/70 hover:text-[#071B3B] hover:bg-[#E8EDF4]/60 transition-colors shrink-0"
            aria-label="Close case study"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Case Study Content */}
        <div className="overflow-y-auto p-6 sm:p-8 space-y-8">
          {/* Primary Media Viewer */}
          <div className="space-y-3">
            <div className="aspect-[16/9.5] w-full rounded-xl overflow-hidden bg-[#071B3B] border border-[#E8EDF4]">
              {hasValidLiveUrl ? (
                <LiveWebsiteHeroFrame
                  liveUrl={project.liveUrl}
                  fallbackImageUrl={activeImage || project.thumbnailUrl}
                  title={project.title}
                />
              ) : (
                <SafeImage
                  src={activeImage || project.thumbnailUrl}
                  alt={project.title}
                  className="w-full h-full object-cover object-top"
                  fallbackTitle={project.title}
                />
              )}
            </div>

            {hasValidLiveUrl && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#E8EDF4]/45 border border-[#E8EDF4] px-4 py-3 text-xs">
                <span className="text-[#111827]/75">
                  Showing hero section preview of the uploaded website.
                </span>
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#168BFF] hover:text-[#071B3B] transition-colors shrink-0"
                >
                  View Full Website
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {gallery.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(imgUrl)}
                    className={`w-24 aspect-[16/10] rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                      activeImage === imgUrl
                        ? 'border-[#168BFF]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={imgUrl}
                      alt={`${project.title} screenshot ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {project.videoUrl && isSafeVideoUrl(project.videoUrl) && (
              isDirectVideoFile(project.videoUrl) ? (
                <div className="rounded-xl overflow-hidden border border-[#E8EDF4] bg-[#071B3B]">
                  <video
                    src={project.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full aspect-video bg-black"
                  >
                    Your browser does not support embedded video playback.
                  </video>
                  <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#E8EDF4]/80 border-t border-white/10">
                    <span className="inline-flex items-center gap-2 font-medium text-white">
                      <Play className="w-3.5 h-3.5 text-[#168BFF]" />
                      Project Video Walkthrough / Reel
                    </span>
                    <a
                      href={project.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#DCEEFF] hover:text-white transition-colors"
                    >
                      Open in tab
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E8EDF4] bg-[#E8EDF4]/40 p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 text-sm text-[#071B3B] font-medium">
                    <Play className="w-4 h-4 text-[#168BFF]" />
                    <span>Video walkthrough / reel attached</span>
                  </div>
                  <a
                    href={project.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#168BFF] hover:underline"
                  >
                    Open Video
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )
            )}
          </div>

          {/* Case Study Narrative Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2 border-t border-[#E8EDF4]">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#071B3B]">
                01. Project Overview
              </h3>
              <p className="text-sm text-[#111827]/80 leading-relaxed">
                {project.overview || project.shortDescription}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#071B3B]">
                02. Client Challenge
              </h3>
              <p className="text-sm text-[#111827]/80 leading-relaxed">
                {project.challenge}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#071B3B]">
                03. SOLMONIX Solution
              </h3>
              <p className="text-sm text-[#111827]/80 leading-relaxed">
                {project.solution}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#071B3B]">
                04. Final Outcome
              </h3>
              <p className="text-sm text-[#111827]/80 leading-relaxed">
                {project.outcome}
              </p>
            </div>
          </div>

          {/* Technologies & Tools */}
          {project.tools && project.tools.length > 0 && (
            <div className="pt-6 border-t border-[#E8EDF4]">
              <h3 className="text-sm font-semibold text-[#071B3B] mb-2.5">
                Technologies &amp; Tools Used
              </h3>
              <p className="text-sm text-[#111827]/75 font-medium">
                {project.tools.join(' · ')}
              </p>
            </div>
          )}

          {project.isDemo && (
            <div className="rounded-xl bg-[#DCEEFF]/50 border border-[#168BFF]/20 px-4 py-3 text-xs text-[#071B3B]">
              Note: This showcase is clearly presented as a SOLMONIX TECHNOLOGY
              demonstration case study illustrating design quality and technical execution.
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-t border-[#E8EDF4] bg-[#E8EDF4]/30 shrink-0">
          {hasValidLiveUrl ? (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#071B3B] hover:text-[#168BFF] transition-colors"
            >
              View Full Website
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <span className="text-xs text-[#111827]/60">
              Interested in a solution like this?
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              const cat = project.category;
              onClose();
              openProjectAssistant(cat);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors"
          >
            Request Similar Solution
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
