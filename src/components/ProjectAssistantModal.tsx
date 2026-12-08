import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Paperclip,
  Pencil,
  Send,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  BUDGET_OPTIONS,
  OFFICIAL_LOGO_URL,
  SERVICE_CATEGORIES,
  TIMELINE_OPTIONS,
} from '../data/defaults';
import { useApp } from '../context/AppContext';
import {
  BackendUnavailableError,
  extractReadableError,
  sendAssistantChat,
  submitClientInquiry,
  uploadFileToServer,
} from '../services/firestoreService';

const TOTAL_STEPS = 9;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

function buildWhatsAppBriefHref(
  whatsappNumber: string,
  brief: {
    id?: string;
    serviceRequired: string;
    businessName: string;
    budget: string;
    timeline: string;
    fullName: string;
    email: string;
    phone: string;
    description: string;
    attachmentName?: string;
  }
): string {
  const digits = whatsappNumber.replace(/\D/g, '') || '2349161407826';
  const lines = [
    'Hello SOLMONIX TECHNOLOGY, here is my project brief:',
    brief.id ? `Reference ID: ${brief.id}` : '',
    `Name: ${brief.fullName.trim()}`,
    `Business / Org: ${brief.businessName.trim() || 'Personal Project'}`,
    `Email: ${brief.email.trim()}`,
    `Phone: ${brief.phone.trim()}`,
    `Service: ${brief.serviceRequired}`,
    `Budget: ${brief.budget}`,
    `Timeline: ${brief.timeline}`,
    `Requirements: ${brief.description.trim()}`,
    brief.attachmentName ? `Attachment: ${brief.attachmentName}` : '',
  ].filter(Boolean);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export const ProjectAssistantModal: React.FC = () => {
  const {
    assistantOpen,
    preselectedService,
    closeProjectAssistant,
    siteSettings,
  } = useApp();

  const [step, setStep] = useState<number>(1);
  const [serviceRequired, setServiceRequired] = useState<string>('');
  const [businessName, setBusinessName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [budget, setBudget] = useState<string>('');
  const [timeline, setTimeline] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');
  const [attachmentNotice, setAttachmentNotice] = useState<string>('');
  const [uploadingFile, setUploadingFile] = useState<boolean>(false);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');

  const [validationError, setValidationError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedId, setSubmittedId] = useState<string>('');
  const [submitFailed, setSubmitFailed] = useState<boolean>(false);

  // Optional Gemini AI Advisor Drawer
  const [showAiAdvisor, setShowAiAdvisor] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! Welcome to SOLMONIX TECHNOLOGY. Ask me anything about our 7 services, ideal deliverables, or how to scope your project.',
    },
  ]);

  const resetAssistant = (serviceOverride?: string | null) => {
    setStep(1);
    setServiceRequired(serviceOverride ?? preselectedService ?? '');
    setBusinessName('');
    setDescription('');
    setBudget('');
    setTimeline('');
    setAttachmentName('');
    setAttachmentUrl('');
    setAttachmentNotice('');
    setUploadingFile(false);
    setDragActive(false);
    setFullName('');
    setEmail('');
    setPhone('');
    setValidationError('');
    setSubmittedId('');
    setSubmitFailed(false);
  };

  useEffect(() => {
    if (!assistantOpen) return;
    setValidationError('');
    setSubmitFailed(false);
    // If previous inquiry was completed and user closed via X, start fresh on next open
    if (step === 9 || submittedId) {
      resetAssistant(preselectedService);
      return;
    }
    if (preselectedService) {
      setServiceRequired(preselectedService);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assistantOpen, preselectedService]);

  useEffect(() => {
    if (!assistantOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeProjectAssistant();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [assistantOpen, closeProjectAssistant]);

  const whatsappBriefUrl = useMemo(
    () =>
      buildWhatsAppBriefHref(siteSettings.whatsappNumber, {
        id: submittedId || undefined,
        serviceRequired,
        businessName,
        budget,
        timeline,
        fullName,
        email,
        phone,
        description,
        attachmentName,
      }),
    [
      siteSettings.whatsappNumber,
      submittedId,
      serviceRequired,
      businessName,
      budget,
      timeline,
      fullName,
      email,
      phone,
      description,
      attachmentName,
    ]
  );

  if (!assistantOpen) return null;

  const hasTypedDraft = Boolean(
    businessName.trim() || description.trim() || fullName.trim() || email.trim() || phone.trim()
  );

  const handleBackdropClick = () => {
    // Avoid accidentally losing a multi-step typed brief from a stray click outside
    if (step === 1 || step === 9 || !hasTypedDraft) {
      closeProjectAssistant();
    }
  };

  const validateCurrentStep = (): boolean => {
    setValidationError('');
    if (step === 1 && !serviceRequired) {
      setValidationError('Please select a service to continue.');
      return false;
    }
    if (step === 2 && businessName.trim().length < 2) {
      setValidationError(
        'Please tell us your business, brand, or organization name (or click "Personal Project").'
      );
      return false;
    }
    if (step === 3 && description.trim().length < 10) {
      setValidationError(
        'Please share at least a brief 10-character overview of your project requirements.'
      );
      return false;
    }
    if (step === 4 && !budget) {
      setValidationError('Please choose an estimated budget range.');
      return false;
    }
    if (step === 5 && !timeline) {
      setValidationError('Please choose your preferred timeline.');
      return false;
    }
    if (step === 7) {
      if (fullName.trim().length < 2) {
        setValidationError('Please enter your full name.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setValidationError('Please enter a valid email address.');
        return false;
      }
      const digits = phone.replace(/\D/g, '');
      if (phone.trim().length < 5 || digits.length < 7) {
        setValidationError(
          'Please enter a valid telephone or WhatsApp number (at least 7 digits).'
        );
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (uploadingFile) return;
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const handleBack = () => {
    setValidationError('');
    setSubmitFailed(false);
    setStep((s) => Math.max(1, s - 1));
  };

  const processUploadedFile = async (file: File) => {
    setValidationError('');
    setAttachmentNotice('');
    setUploadingFile(true);
    try {
      const uploaded = await uploadFileToServer(file);
      setAttachmentName(uploaded.filename);
      setAttachmentUrl(uploaded.url);
    } catch (err) {
      if (err instanceof BackendUnavailableError) {
        setAttachmentName(file.name.slice(0, 120));
        setAttachmentUrl('');
        setAttachmentNotice(
          `Attached "${file.name}" by name to your project brief. Direct binary upload requires the live Node server; you can still submit your brief or share large files directly via WhatsApp.`
        );
      } else {
        setValidationError(
          extractReadableError(err, 'File upload failed. Please try another file.')
        );
      }
    } finally {
      setUploadingFile(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    await processUploadedFile(file);
  };

  const handleFileDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (uploadingFile) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processUploadedFile(file);
  };

  const handleFinalSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setValidationError('');
    setSubmitFailed(false);
    try {
      const id = await submitClientInquiry({
        fullName,
        email,
        phone,
        businessName,
        serviceRequired,
        budget,
        timeline,
        description,
        attachmentName,
        attachmentUrl,
        source: 'project_assistant',
      });
      setSubmittedId(id);
      setStep(9);
    } catch (err) {
      setSubmitFailed(true);
      setValidationError(
        extractReadableError(
          err,
          'Could not submit your inquiry right now. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 8) {
      handleNext();
    } else if (step === 8) {
      handleFinalSubmit();
    }
  };

  const handleAskAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatLoading) return;
    const nextHistory: ChatMessage[] = [
      ...chatMessages,
      { role: 'user', content: trimmed },
    ];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatError('');
    setChatLoading(true);
    try {
      const reply = await sendAssistantChat(nextHistory, {
        service: serviceRequired,
        businessName,
        budget,
        timeline,
      });
      setChatMessages([...nextHistory, { role: 'assistant', content: reply }]);
    } catch (err) {
      setChatError(
        extractReadableError(err, 'AI advisor is currently unavailable.')
      );
    } finally {
      setChatLoading(false);
    }
  };

  const progressPercent = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3B]/80 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-assistant-title"
      onClick={handleBackdropClick}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl border border-[#E8EDF4] shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="bg-[#071B3B] text-white px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-black flex items-center justify-center overflow-hidden border border-white/15 shrink-0">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="SOLMONIX TECHNOLOGY"
                className="w-8 h-8 object-contain"
                referrerPolicy="no-referrer"
              />
            </span>
            <div className="min-w-0">
              <h2
                id="project-assistant-title"
                className="text-sm sm:text-base font-bold truncate"
              >
                Interactive Client Project Assistant
              </h2>
              <p className="text-xs text-[#DCEEFF]/75 font-mono tabular-nums">
                Step {step} of {TOTAL_STEPS} · {progressPercent}% complete
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAiAdvisor((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                showAiAdvisor
                  ? 'bg-[#168BFF] text-white'
                  : 'bg-white/10 text-[#DCEEFF] hover:bg-white/20'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {showAiAdvisor ? 'Hide AI Advisor' : 'Ask AI Advisor'}
              </span>
            </button>
            <button
              type="button"
              onClick={closeProjectAssistant}
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
              aria-label="Close Project Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-[#E8EDF4] w-full shrink-0">
          <div
            className="h-full bg-[#168BFF] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Guided 9-Step Form */}
          <form
            noValidate
            onSubmit={handleFormSubmit}
            className={`p-6 sm:p-8 flex flex-col justify-between ${
              showAiAdvisor
                ? 'lg:col-span-7 border-b lg:border-b-0 lg:border-r border-[#E8EDF4]'
                : 'lg:col-span-12'
            }`}
          >
            <div>
              {/* Welcome Banner on Step 1 */}
              {step === 1 && (
                <div className="mb-6 rounded-xl bg-[#DCEEFF]/45 border border-[#168BFF]/20 p-4 text-sm text-[#071B3B] leading-relaxed">
                  &ldquo;Hello! Welcome to SOLMONIX TECHNOLOGY. I&rsquo;m here to
                  help you get started with your next digital project. Tell me what
                  you have in mind.&rdquo;
                </div>
              )}

              {/* STEP 1: Service */}
              {step === 1 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-[#071B3B]">
                    1. Which service do you need?
                  </h3>
                  <p className="text-sm text-[#111827]/70">
                    Select the primary discipline for your project. You can elaborate on
                    multi-service needs in Step 3.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {SERVICE_CATEGORIES.map((svc) => {
                      const active = serviceRequired === svc;
                      return (
                        <button
                          key={svc}
                          type="button"
                          onClick={() => {
                            setServiceRequired(svc);
                            setValidationError('');
                          }}
                          className={`text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition-all ${
                            active
                              ? 'border-[#168BFF] bg-[#DCEEFF]/50 text-[#071B3B] shadow-sm'
                              : 'border-[#E8EDF4] bg-white text-[#111827] hover:border-[#168BFF]/50'
                          }`}
                        >
                          {svc}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: Business / Organization */}
              {step === 2 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-[#071B3B]">
                    2. Tell me about your business or organization
                  </h3>
                  <p className="text-sm text-[#111827]/70">
                    Share your company, startup, or personal brand name so I can tailor
                    the solution to your market.
                  </p>
                  <div>
                    <label
                      htmlFor="pa-business"
                      className="block text-xs font-semibold text-[#071B3B] mb-2"
                    >
                      Business / Organization Name
                    </label>
                    <input
                      id="pa-business"
                      type="text"
                      autoFocus
                      maxLength={140}
                      value={businessName}
                      onChange={(e) => {
                        setBusinessName(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      placeholder="e.g., Meridian Ventures Ltd or Personal Brand"
                      className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm text-[#111827]"
                    />
                    <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-[#111827]/55">Quick option:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setBusinessName('Personal Project');
                          setValidationError('');
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E8EDF4] text-xs font-medium text-[#071B3B] hover:border-[#168BFF] hover:bg-[#DCEEFF]/40 transition-colors"
                      >
                        Personal Project
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Project Requirements */}
              {step === 3 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-[#071B3B]">
                    3. Describe your project requirements
                  </h3>
                  <p className="text-sm text-[#111827]/70">
                    What problem are you solving, what features or deliverables do you
                    envision, and who is your target audience?
                  </p>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label
                        htmlFor="pa-desc"
                        className="block text-xs font-semibold text-[#071B3B]"
                      >
                        Project Goals &amp; Requirements
                      </label>
                      <span className="text-[11px] font-mono text-[#111827]/50">
                        {description.trim().length}/4000
                      </span>
                    </div>
                    <textarea
                      id="pa-desc"
                      rows={5}
                      autoFocus
                      maxLength={4000}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                          e.preventDefault();
                          handleNext();
                        }
                      }}
                      placeholder="Outline your goals, key pages/features, automation needs, or brand direction..."
                      className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm text-[#111827] leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {/* STEP 4: Estimated Budget */}
              {step === 4 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-[#071B3B]">
                    4. What is your estimated budget?
                  </h3>
                  <p className="text-sm text-[#111827]/70">
                    This helps recommend the right technical scope and phase structure.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {BUDGET_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setBudget(opt);
                          setValidationError('');
                        }}
                        className={`text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition-all ${
                          budget === opt
                            ? 'border-[#168BFF] bg-[#DCEEFF]/50 text-[#071B3B]'
                            : 'border-[#E8EDF4] bg-white text-[#111827] hover:border-[#168BFF]/50'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 5: Preferred Timeline */}
              {step === 5 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-[#071B3B]">
                    5. What is your preferred timeline?
                  </h3>
                  <p className="text-sm text-[#111827]/70">
                    Let me know when you would like to kick off or launch.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {TIMELINE_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setTimeline(opt);
                          setValidationError('');
                        }}
                        className={`text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition-all ${
                          timeline === opt
                            ? 'border-[#168BFF] bg-[#DCEEFF]/50 text-[#071B3B]'
                            : 'border-[#E8EDF4] bg-white text-[#111827] hover:border-[#168BFF]/50'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 6: Reference Files */}
              {step === 6 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-[#071B3B]">
                    6. Upload reference files or documents (Optional)
                  </h3>
                  <p className="text-sm text-[#111827]/70">
                    Attach a project brief, brand guide, wireframe, or sample visual
                    (PNG, JPG, PDF, DOCX, MP4 up to 8 MB).
                  </p>

                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!uploadingFile) setDragActive(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragActive(false);
                    }}
                    onDrop={handleFileDrop}
                    className={`block border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                      uploadingFile
                        ? 'border-[#168BFF] bg-[#DCEEFF]/20 cursor-wait'
                        : dragActive
                          ? 'border-[#168BFF] bg-[#DCEEFF]/35 cursor-pointer'
                          : 'border-[#E8EDF4] hover:border-[#168BFF] cursor-pointer'
                    }`}
                  >
                    <input
                      type="file"
                      disabled={uploadingFile}
                      onChange={handleFileChange}
                      className="sr-only"
                      accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.mp4,.webm,.txt,.docx"
                    />
                    {uploadingFile ? (
                      <Loader2 className="w-7 h-7 text-[#168BFF] mx-auto mb-2 animate-spin" />
                    ) : (
                      <Upload className="w-7 h-7 text-[#168BFF] mx-auto mb-2" />
                    )}
                    <p className="text-sm font-semibold text-[#071B3B]">
                      {uploadingFile
                        ? 'Uploading file securely...'
                        : 'Click to attach or drag & drop a reference file'}
                    </p>
                    <p className="text-xs text-[#111827]/60 mt-1">
                      Optional — you can also skip and continue
                    </p>
                  </label>

                  {attachmentName && (
                    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#DCEEFF]/40 border border-[#168BFF]/25 text-sm">
                      <div className="flex items-center gap-2 text-[#071B3B] font-medium truncate">
                        <Paperclip className="w-4 h-4 text-[#168BFF] shrink-0" />
                        <span className="truncate">{attachmentName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachmentName('');
                          setAttachmentUrl('');
                          setAttachmentNotice('');
                        }}
                        className="text-xs font-semibold text-red-600 hover:underline shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {attachmentNotice && (
                    <p className="text-xs text-[#071B3B] bg-[#DCEEFF]/55 border border-[#168BFF]/25 rounded-xl px-4 py-2.5 leading-relaxed">
                      {attachmentNotice}
                    </p>
                  )}
                </div>
              )}

              {/* STEP 7: Contact Information */}
              {step === 7 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-[#071B3B]">
                    7. Your contact details
                  </h3>
                  <p className="text-sm text-[#111827]/70">
                    Where should I send your tailored proposal and follow-up?
                  </p>
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="pa-name"
                        className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="pa-name"
                        type="text"
                        autoFocus
                        maxLength={120}
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (validationError) setValidationError('');
                        }}
                        placeholder="Your full name"
                        className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="pa-email"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Email Address *
                        </label>
                        <input
                          id="pa-email"
                          type="email"
                          maxLength={160}
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (validationError) setValidationError('');
                          }}
                          placeholder="you@company.com"
                          className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="pa-phone"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Telephone / WhatsApp *
                        </label>
                        <input
                          id="pa-phone"
                          type="tel"
                          maxLength={40}
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (validationError) setValidationError('');
                          }}
                          placeholder="+234..."
                          className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 8: Complete Summary Review */}
              {step === 8 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-[#071B3B]">
                    8. Review your project summary
                  </h3>
                  <p className="text-sm text-[#111827]/70">
                    Confirm your details before submitting to SOLMONIX TECHNOLOGY.
                  </p>
                  <div className="rounded-xl border border-[#E8EDF4] divide-y divide-[#E8EDF4] text-sm">
                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <span className="text-[#111827]/60 shrink-0">Service</span>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-semibold text-[#071B3B] text-right truncate">
                          {serviceRequired}
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="text-xs font-semibold text-[#168BFF] hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      </div>
                    </div>
                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <span className="text-[#111827]/60 shrink-0">Business / Org</span>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-semibold text-[#071B3B] text-right truncate">
                          {businessName}
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-xs font-semibold text-[#168BFF] hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      </div>
                    </div>
                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <span className="text-[#111827]/60 shrink-0">Budget &amp; Timeline</span>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-semibold text-[#071B3B] text-right">
                          {budget} · {timeline}
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(4)}
                          className="text-xs font-semibold text-[#168BFF] hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      </div>
                    </div>
                    <div className="p-3.5 flex items-center justify-between gap-4">
                      <span className="text-[#111827]/60 shrink-0">Contact</span>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-semibold text-[#071B3B] text-right break-all">
                          {fullName} ({email} · {phone})
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(7)}
                          className="text-xs font-semibold text-[#168BFF] hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      </div>
                    </div>
                    <div className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#111827]/60">Requirements</span>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="text-xs font-semibold text-[#168BFF] hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      </div>
                      <p className="text-[#111827] leading-relaxed whitespace-pre-line">
                        {description}
                      </p>
                    </div>
                    {attachmentName && (
                      <div className="p-3.5 flex items-center justify-between gap-4">
                        <span className="text-[#111827]/60 shrink-0">Attachment</span>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-medium text-[#168BFF] truncate">
                            {attachmentName}
                          </span>
                          <button
                            type="button"
                            onClick={() => setStep(6)}
                            className="text-xs font-semibold text-[#168BFF] hover:underline inline-flex items-center gap-1 shrink-0"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 9: Confirmation */}
              {step === 9 && (
                <div className="py-6 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#DCEEFF] text-[#168BFF] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#071B3B]">
                    Project Inquiry Received
                  </h3>
                  <p className="text-sm text-[#111827]/75 max-w-md mx-auto leading-relaxed">
                    Thank you, {fullName}. Your brief for{' '}
                    <strong className="text-[#071B3B]">{serviceRequired}</strong> has
                    been saved securely. I will review your requirements and reach out
                    via email or WhatsApp promptly.
                  </p>
                  {submittedId && (
                    <p className="text-xs font-mono text-[#111827]/55">
                      Reference ID: {submittedId}
                    </p>
                  )}
                  <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={whatsappBriefUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Send Copy on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        resetAssistant(null);
                        closeProjectAssistant();
                      }}
                      className="px-5 py-2.5 rounded-lg bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                    >
                      Done
                    </button>
                    <button
                      type="button"
                      onClick={() => resetAssistant(null)}
                      className="px-5 py-2.5 rounded-lg border border-[#E8EDF4] text-[#071B3B] text-sm font-semibold hover:bg-[#E8EDF4]/50 transition-colors"
                    >
                      Submit Another Brief
                    </button>
                  </div>
                </div>
              )}

              {validationError && (
                <div
                  role="alert"
                  className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 space-y-2"
                >
                  <p>{validationError}</p>
                  {submitFailed && step === 8 && (
                    <div>
                      <a
                        href={whatsappBriefUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#071B3B] underline hover:text-[#168BFF]"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Or send your completed brief directly via WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step Navigation Footer */}
            {step < 9 && (
              <div className="flex items-center justify-between gap-4 pt-6 mt-6 border-t border-[#E8EDF4]">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={step === 1 || submitting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E8EDF4] text-sm font-semibold text-[#071B3B] disabled:opacity-40 hover:bg-[#E8EDF4]/50 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>

                {step < 8 ? (
                  <button
                    type="submit"
                    disabled={uploadingFile}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors disabled:opacity-50"
                  >
                    {step === 6 && !attachmentName ? 'Skip / Continue' : 'Continue'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Submitting Inquiry...
                      </>
                    ) : (
                      <>
                        Submit Project Inquiry
                        <Send className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </form>

          {/* Optional AI Service Advisor Panel */}
          {showAiAdvisor && (
            <div className="lg:col-span-5 bg-[#E8EDF4]/35 p-5 flex flex-col justify-between min-h-[380px]">
              <div className="space-y-3 overflow-y-auto max-h-[380px] pr-1">
                <div className="flex items-center gap-2 pb-2 border-b border-[#E8EDF4]">
                  <Bot className="w-4 h-4 text-[#168BFF]" />
                  <span className="text-xs font-bold text-[#071B3B]">
                    SOLMONIX AI Service Advisor
                  </span>
                </div>

                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#071B3B] text-white ml-6'
                        : 'bg-white border border-[#E8EDF4] text-[#111827] mr-4'
                    }`}
                  >
                    {msg.content}
                  </div>
                ))}

                {chatLoading && (
                  <div className="bg-white border border-[#E8EDF4] text-[#111827]/60 rounded-xl px-3.5 py-2.5 text-xs mr-4">
                    Thinking...
                  </div>
                )}

                {chatError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
                    {chatError}
                  </p>
                )}
              </div>

              <form onSubmit={handleAskAdvisor} className="pt-3 mt-3 border-t border-[#E8EDF4] flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask about services or scope..."
                  className="flex-1 px-3 py-2 rounded-lg border border-[#E8EDF4] bg-white text-xs focus:border-[#168BFF] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="px-3.5 py-2 rounded-lg bg-[#168BFF] text-white text-xs font-semibold hover:bg-[#071B3B] transition-colors disabled:opacity-50"
                >
                  Send
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
