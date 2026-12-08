import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  Paperclip,
  Phone,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  BUDGET_OPTIONS,
  SERVICE_CATEGORIES,
  TIMELINE_OPTIONS,
} from '../data/defaults';
import { useApp } from '../context/AppContext';
import {
  BackendUnavailableError,
  extractReadableError,
  submitClientInquiry,
  uploadFileToServer,
} from '../services/firestoreService';

interface SubmittedBriefSnapshot {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  serviceRequired: string;
  budget: string;
  timeline: string;
  description: string;
  attachmentName: string;
}

function buildContactWhatsAppHref(
  whatsappDigits: string,
  brief: Partial<SubmittedBriefSnapshot>
): string {
  const digits = whatsappDigits || '2349161407826';
  const lines = [
    'Hello SOLMONIX TECHNOLOGY, here is my project inquiry:',
    brief.id ? `Reference ID: ${brief.id}` : '',
    brief.fullName ? `Name: ${brief.fullName}` : '',
    brief.businessName ? `Business / Org: ${brief.businessName}` : '',
    brief.email ? `Email: ${brief.email}` : '',
    brief.phone ? `Phone: ${brief.phone}` : '',
    brief.serviceRequired ? `Service: ${brief.serviceRequired}` : '',
    brief.budget ? `Budget: ${brief.budget}` : '',
    brief.timeline ? `Timeline: ${brief.timeline}` : '',
    brief.description ? `Requirements: ${brief.description}` : '',
    brief.attachmentName ? `Attachment: ${brief.attachmentName}` : '',
  ].filter(Boolean);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export const ContactPage: React.FC = () => {
  const { siteSettings, openProjectAssistant } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [serviceRequired, setServiceRequired] = useState<string>(
    SERVICE_CATEGORIES[0]
  );
  const [budget, setBudget] = useState<string>(BUDGET_OPTIONS[1]);
  const [timeline, setTimeline] = useState<string>(TIMELINE_OPTIONS[1]);
  const [description, setDescription] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentNotice, setAttachmentNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitFailed, setSubmitFailed] = useState(false);
  const [submittedBrief, setSubmittedBrief] = useState<SubmittedBriefSnapshot | null>(
    null
  );

  const whatsappDigits = siteSettings.whatsappNumber.replace(/\D/g, '');
  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    'Hello SOLMONIX TECHNOLOGY, I would like to discuss a project.'
  )}`;

  const currentDraftWhatsAppHref = useMemo(
    () =>
      buildContactWhatsAppHref(whatsappDigits, {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        businessName: businessName.trim(),
        serviceRequired,
        budget,
        timeline,
        description: description.trim(),
        attachmentName,
      }),
    [
      whatsappDigits,
      fullName,
      email,
      phone,
      businessName,
      serviceRequired,
      budget,
      timeline,
      description,
      attachmentName,
    ]
  );

  const submittedWhatsAppHref = useMemo(() => {
    if (!submittedBrief) return whatsappHref;
    return buildContactWhatsAppHref(whatsappDigits, submittedBrief);
  }, [whatsappDigits, whatsappHref, submittedBrief]);

  const clearError = () => {
    if (errorMsg) setErrorMsg('');
    if (submitFailed) setSubmitFailed(false);
  };

  const processFileUpload = async (file: File) => {
    setErrorMsg('');
    setAttachmentNotice('');
    setUploading(true);
    try {
      const uploaded = await uploadFileToServer(file);
      setAttachmentName(uploaded.filename);
      setAttachmentUrl(uploaded.url);
    } catch (err) {
      if (err instanceof BackendUnavailableError) {
        setAttachmentName(file.name.slice(0, 120));
        setAttachmentUrl('');
        setAttachmentNotice(
          `Attached "${file.name}" by name for your brief. File binary upload requires the live Node server; you can still submit your brief or share files via WhatsApp.`
        );
      } else {
        setErrorMsg(
          extractReadableError(err, 'Failed to upload attachment.')
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    await processFileUpload(file);
  };

  const handleFileDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processFileUpload(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploading) return;
    setErrorMsg('');
    setSubmitFailed(false);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please provide a valid email address.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phone.trim().length < 5 || phoneDigits.length < 7) {
      setErrorMsg(
        'Please provide a valid telephone or WhatsApp number (at least 7 digits).'
      );
      return;
    }
    if (description.trim().length < 10) {
      setErrorMsg('Please describe your project (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const snapshot: Omit<SubmittedBriefSnapshot, 'id'> = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        businessName: businessName.trim(),
        serviceRequired,
        budget,
        timeline,
        description: description.trim(),
        attachmentName: attachmentName.trim(),
      };
      const id = await submitClientInquiry({
        ...snapshot,
        attachmentUrl,
        source: 'contact_form',
      });
      setSubmittedBrief({ id, ...snapshot });
      setFullName('');
      setEmail('');
      setPhone('');
      setBusinessName('');
      setDescription('');
      setAttachmentName('');
      setAttachmentUrl('');
      setAttachmentNotice('');
    } catch (err) {
      setSubmitFailed(true);
      setErrorMsg(
        extractReadableError(
          err,
          'Could not submit inquiry right now. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="bg-[#071B3B] text-white py-16 sm:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#168BFF] uppercase mb-3">
              Contact SOLMONIX TECHNOLOGY
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white text-balance leading-tight mb-5">
              Let&rsquo;s Build Something Exceptional.
            </h1>
            <p className="text-base sm:text-lg text-[#E8EDF4]/80 leading-relaxed">
              Have a project in mind? Tell me what you&rsquo;re planning, and let&rsquo;s
              explore how we can bring your vision to life.
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Contact Info + Form */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Left Info Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl border border-[#E8EDF4] bg-[#E8EDF4]/30 p-7 space-y-5">
                <h2 className="text-xl font-bold text-[#071B3B]">
                  Direct Communication Channels
                </h2>

                <div className="space-y-4 text-sm">
                  <a
                    href={`mailto:${siteSettings.contactEmail}`}
                    className="flex items-start gap-3.5 text-[#111827] hover:text-[#168BFF] transition-colors"
                  >
                    <Mail className="w-5 h-5 text-[#168BFF] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-[#111827]/60">Email</p>
                      <p className="font-semibold">{siteSettings.contactEmail}</p>
                    </div>
                  </a>

                  <a
                    href={`tel:${siteSettings.primaryPhone.replace(/\s+/g, '')}`}
                    className="flex items-start gap-3.5 text-[#111827] hover:text-[#168BFF] transition-colors"
                  >
                    <Phone className="w-5 h-5 text-[#168BFF] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-[#111827]/60">
                        Primary Telephone
                      </p>
                      <p className="font-semibold font-mono">
                        {siteSettings.primaryPhone}
                      </p>
                    </div>
                  </a>

                  {siteSettings.altPhone && (
                    <a
                      href={`tel:${siteSettings.altPhone.replace(/\s+/g, '')}`}
                      className="flex items-start gap-3.5 text-[#111827] hover:text-[#168BFF] transition-colors"
                    >
                      <Phone className="w-5 h-5 text-[#071B3B]/60 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-[#111827]/60">
                          Alternative Telephone
                        </p>
                        <p className="font-semibold font-mono">
                          {siteSettings.altPhone}
                        </p>
                      </div>
                    </a>
                  )}

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-3.5 text-[#111827] hover:text-[#168BFF] transition-colors"
                  >
                    <MessageSquare className="w-5 h-5 text-[#168BFF] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-[#111827]/60">WhatsApp</p>
                      <p className="font-semibold font-mono">
                        {siteSettings.whatsappNumber}
                      </p>
                    </div>
                  </a>
                </div>
              </div>

              {/* Guided Interactive Assistant Card */}
              <div className="rounded-2xl bg-[#071B3B] text-white p-7 space-y-4">
                <div className="flex items-center gap-2 text-[#168BFF] text-xs font-semibold">
                  <Sparkles className="w-4 h-4" />
                  <span>Guided Project Scoping</span>
                </div>
                <h3 className="text-xl font-bold">
                  Prefer a Step-by-Step Guided Brief?
                </h3>
                <p className="text-sm text-[#E8EDF4]/75 leading-relaxed">
                  Launch the Interactive Client Project Assistant to walk through
                  service selection, budget, timeline, and optional AI scoping advice
                  step by step.
                </p>
                <button
                  type="button"
                  onClick={() => openProjectAssistant()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-white hover:text-[#071B3B] transition-colors"
                >
                  Open Project Assistant
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Inquiry Form Column */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#E8EDF4] bg-white p-7 sm:p-10">
                <h2 className="text-2xl font-bold text-[#071B3B] mb-2">
                  Project Inquiry Form
                </h2>
                <p className="text-sm text-[#111827]/70 mb-7">
                  Complete the brief below and I will respond with next steps.
                </p>

                {submittedBrief ? (
                  <div className="rounded-2xl bg-[#DCEEFF]/45 border border-[#168BFF]/25 p-8 text-center space-y-4">
                    <CheckCircle2 className="w-10 h-10 text-[#168BFF] mx-auto" />
                    <h3 className="text-xl font-bold text-[#071B3B]">
                      Inquiry Submitted Successfully
                    </h3>
                    <p className="text-sm text-[#111827]/75 max-w-md mx-auto">
                      Thank you, {submittedBrief.fullName}. Your brief for{' '}
                      <strong className="text-[#071B3B]">
                        {submittedBrief.serviceRequired}
                      </strong>{' '}
                      has been recorded and I will follow up shortly.
                    </p>
                    <p className="text-xs font-mono text-[#111827]/55">
                      Reference: {submittedBrief.id}
                    </p>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                      <a
                        href={submittedWhatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#168BFF] text-white text-sm font-semibold hover:bg-[#071B3B] transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Send Copy on WhatsApp
                      </a>
                      <button
                        type="button"
                        onClick={() => setSubmittedBrief(null)}
                        className="px-5 py-2.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors"
                      >
                        Send Another Inquiry
                      </button>
                    </div>
                  </div>
                ) : (
                  <form noValidate onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="contact-fullname"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Full Name *
                        </label>
                        <input
                          id="contact-fullname"
                          type="text"
                          required
                          maxLength={120}
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            clearError();
                          }}
                          placeholder="Your full name"
                          className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Email Address *
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          maxLength={160}
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            clearError();
                          }}
                          placeholder="name@company.com"
                          className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="contact-phone"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Phone Number *
                        </label>
                        <input
                          id="contact-phone"
                          type="tel"
                          required
                          maxLength={40}
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            clearError();
                          }}
                          placeholder="+234..."
                          className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-business"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Business / Organization Name
                        </label>
                        <input
                          id="contact-business"
                          type="text"
                          maxLength={140}
                          value={businessName}
                          onChange={(e) => {
                            setBusinessName(e.target.value);
                            clearError();
                          }}
                          placeholder="Company or personal brand"
                          className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                      <div>
                        <label
                          htmlFor="contact-service"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Service Required *
                        </label>
                        <select
                          id="contact-service"
                          value={serviceRequired}
                          onChange={(e) => {
                            setServiceRequired(e.target.value);
                            clearError();
                          }}
                          className="w-full px-3.5 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm bg-white"
                        >
                          {SERVICE_CATEGORIES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="contact-budget"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Estimated Budget *
                        </label>
                        <select
                          id="contact-budget"
                          value={budget}
                          onChange={(e) => {
                            setBudget(e.target.value);
                            clearError();
                          }}
                          className="w-full px-3.5 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm bg-white"
                        >
                          {BUDGET_OPTIONS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="contact-timeline"
                          className="block text-xs font-semibold text-[#071B3B] mb-1.5"
                        >
                          Project Timeline *
                        </label>
                        <select
                          id="contact-timeline"
                          value={timeline}
                          onChange={(e) => {
                            setTimeline(e.target.value);
                            clearError();
                          }}
                          className="w-full px-3.5 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm bg-white"
                        >
                          {TIMELINE_OPTIONS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="contact-description"
                          className="block text-xs font-semibold text-[#071B3B]"
                        >
                          Project Description *
                        </label>
                        <span className="text-[11px] font-mono text-[#111827]/50">
                          {description.trim().length}/4000
                        </span>
                      </div>
                      <textarea
                        id="contact-description"
                        rows={5}
                        required
                        maxLength={4000}
                        value={description}
                        onChange={(e) => {
                          setDescription(e.target.value);
                          clearError();
                        }}
                        placeholder="Describe your objectives, scope, reference inspirations, and any key deliverables..."
                        className="w-full px-4 py-3 rounded-xl border border-[#E8EDF4] focus:border-[#168BFF] focus:outline-none text-sm leading-relaxed"
                      />
                    </div>

                    {/* File Attachment */}
                    <div>
                      <span className="block text-xs font-semibold text-[#071B3B] mb-1.5">
                        File Attachment (Optional, up to 8 MB)
                      </span>
                      <div className="flex items-center gap-2">
                        <label
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (!uploading) setDragActive(true);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragActive(false);
                          }}
                          onDrop={handleFileDrop}
                          className={`flex-1 flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed transition-colors min-w-0 ${
                            uploading
                              ? 'border-[#168BFF] bg-[#DCEEFF]/20 cursor-wait'
                              : dragActive
                                ? 'border-[#168BFF] bg-[#DCEEFF]/35 cursor-pointer'
                                : 'border-[#E8EDF4] hover:border-[#168BFF] cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 text-sm text-[#111827]/75 truncate">
                            {uploading ? (
                              <Loader2 className="w-4 h-4 text-[#168BFF] shrink-0 animate-spin" />
                            ) : (
                              <Upload className="w-4 h-4 text-[#168BFF] shrink-0" />
                            )}
                            <span className="truncate">
                              {uploading
                                ? 'Uploading file...'
                                : attachmentName ||
                                  'Attach or drop brief, PDF, or reference visual'}
                            </span>
                          </div>
                          <input
                            type="file"
                            disabled={uploading}
                            onChange={handleFileUpload}
                            className="sr-only"
                            accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.mp4,.webm,.txt,.docx"
                          />
                          {attachmentName && (
                            <Paperclip className="w-4 h-4 text-[#168BFF] shrink-0" />
                          )}
                        </label>
                        {attachmentName && (
                          <button
                            type="button"
                            onClick={() => {
                              setAttachmentName('');
                              setAttachmentUrl('');
                              setAttachmentNotice('');
                            }}
                            className="px-3 py-3 rounded-xl border border-[#E8EDF4] text-xs font-semibold text-red-600 hover:bg-red-50 shrink-0"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      {attachmentNotice && (
                        <p className="mt-2 text-xs text-[#071B3B] bg-[#DCEEFF]/55 border border-[#168BFF]/25 rounded-xl px-4 py-2.5 leading-relaxed">
                          {attachmentNotice}
                        </p>
                      )}
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 space-y-2"
                      >
                        <p>{errorMsg}</p>
                        {submitFailed && (
                          <div>
                            <a
                              href={currentDraftWhatsAppHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#071B3B] underline hover:text-[#168BFF]"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Send your inquiry directly via WhatsApp instead
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || uploading}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#071B3B] text-white text-sm font-semibold hover:bg-[#168BFF] transition-colors disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Submitting Inquiry...
                        </>
                      ) : (
                        <>
                          Submit Inquiry
                          <Send className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
