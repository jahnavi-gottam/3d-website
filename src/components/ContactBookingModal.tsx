import { CheckCircle2, Mail, MapPin, Phone, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { ApartmentUnit } from '../data/residences';

interface ContactBookingModalProps {
  preselectedApartment: ApartmentUnit | null;
  selectedTowerName: string;
  selectedLevel: number;
  onClose: () => void;
}

interface BookingResponse {
  ok: boolean;
  referenceCode?: string;
  emailDispatched?: boolean;
  confirmationSent?: boolean;
  notice?: string;
  error?: string;
}

export function ContactBookingModal({
  preselectedApartment,
  selectedTowerName,
  selectedLevel,
  onClose,
}: ContactBookingModalProps) {
  const defaultInterest = useMemo(() => {
    if (preselectedApartment) {
      return `${preselectedApartment.towerName} · Level ${preselectedApartment.level} · Unit ${preselectedApartment.unitCode} (${preselectedApartment.type})`;
    }
    return `${selectedTowerName} · Level ${selectedLevel} Residences`;
  }, [preselectedApartment, selectedTowerName, selectedLevel]);

  const minDate = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState(minDate);
  const [residenceInterest, setResidenceInterest] = useState(defaultInterest);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<BookingResponse | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/book-viewing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          preferredDate,
          residenceInterest: residenceInterest.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as BookingResponse;
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'Unable to submit booking request. Please verify your details.');
      } else {
        setResult(data);
      }
    } catch {
      setErrorMsg('Network error reaching the gallery concierge service. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090B0E]/88 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#12161C] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-[#C8A26B]">Private Sales Gallery</p>
            <h2 id="booking-modal-title" className="font-display text-2xl font-medium text-[#F4F1EA] sm:text-3xl">
              Book a Private Viewing
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-[#1A2028] text-[#D7D1C6] hover:bg-[#252D38] hover:text-white"
            aria-label="Close booking modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Left Gallery Info Column */}
          <div className="flex flex-col justify-between border-b border-white/10 bg-[#161B22] p-6 md:col-span-5 md:border-r md:border-b-0">
            <div>
              <h3 className="font-display text-xl font-medium text-[#F4F1EA]">
                Waterfront Pavilion
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#B8B2A6]">
                Meet privately with a senior architectural advisor to review bespoke finish
                boards, scale models, and residence availability.
              </p>

              <div className="mt-6 space-y-4 text-xs text-[#D6D0C4]">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A26B]" />
                  <div>
                    <p className="font-medium text-[#F4F1EA]">18 Harbor Promenade</p>
                    <p className="text-[#9E988E]">Marina Waterfront District</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A26B]" />
                  <div>
                    <p className="font-mono-tabular font-medium text-[#F4F1EA]">+1 (305) 555-0194</p>
                    <p className="text-[#9E988E]">Daily 09:00 – 19:00</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A26B]" />
                  <div>
                    <p className="font-medium text-[#F4F1EA]">concierge@vesperaresidences.com</p>
                    <p className="text-[#9E988E]">Private appointments & floor dossiers</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-white/10 pt-4 text-[11px] text-[#9E988E]">
              An automatic confirmation summary will be emailed upon booking when SMTP is active.
            </div>
          </div>

          {/* Right Form or Success Confirmation */}
          <div className="p-6 md:col-span-7">
            {result ? (
              <div className="flex h-full flex-col justify-center py-6">
                <CheckCircle2 className="h-10 w-10 text-emerald-400" />
                <h3 className="font-display mt-4 text-2xl font-medium text-[#F4F1EA]">
                  Viewing Request Confirmed
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C8C2B8]">
                  Thank you, <span className="font-medium text-[#F4F1EA]">{name}</span>. Your
                  private appointment request for{' '}
                  <span className="text-[#E8C897]">{preferredDate}</span> has been registered.
                </p>

                <div className="mt-5 rounded-xl border border-white/10 bg-[#171C23] p-4 text-xs">
                  <div className="flex items-center justify-between py-1">
                    <span className="text-[#9E988E]">Reference Code</span>
                    <span className="font-mono-tabular font-semibold text-[#C8A26B]">
                      {result.referenceCode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-[#9E988E]">Residence</span>
                    <span className="text-right font-medium text-[#F4F1EA]">
                      {residenceInterest}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-[#9E988E]">Confirmation Email</span>
                    <span className="text-[#D6D0C4]">
                      {result.confirmationSent ? `Sent to ${email}` : 'Recorded on server'}
                    </span>
                  </div>
                </div>

                {result.notice && (
                  <p className="mt-3 text-xs leading-relaxed text-[#9E988E]">{result.notice}</p>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 min-h-[44px] w-full rounded-lg bg-[#C8A26B] px-4 py-2.5 text-sm font-semibold text-[#0D1015] hover:bg-[#D7B685]"
                >
                  Return to 3D Experience
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="booking-name" className="block text-xs font-medium text-[#C8C2B8]">
                    Full Name *
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Elena Vance"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#171C23] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder-[#6E6A63] focus:border-[#C8A26B] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="booking-email" className="block text-xs font-medium text-[#C8C2B8]">
                      Email Address *
                    </label>
                    <input
                      id="booking-email"
                      type="email"
                      required
                      maxLength={120}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="elena@example.com"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#171C23] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder-[#6E6A63] focus:border-[#C8A26B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="booking-phone" className="block text-xs font-medium text-[#C8C2B8]">
                      Phone Number *
                    </label>
                    <input
                      id="booking-phone"
                      type="tel"
                      required
                      maxLength={40}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (305) 555-0142"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#171C23] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder-[#6E6A63] focus:border-[#C8A26B] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="booking-date" className="block text-xs font-medium text-[#C8C2B8]">
                      Preferred Date *
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      required
                      min={minDate}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="font-mono-tabular mt-1.5 w-full rounded-lg border border-white/15 bg-[#171C23] px-3.5 py-2.5 text-sm text-[#F4F1EA] focus:border-[#C8A26B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="booking-residence" className="block text-xs font-medium text-[#C8C2B8]">
                      Residence of Interest
                    </label>
                    <input
                      id="booking-residence"
                      type="text"
                      maxLength={140}
                      value={residenceInterest}
                      onChange={(e) => setResidenceInterest(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#171C23] px-3.5 py-2.5 text-sm text-[#F4F1EA] focus:border-[#C8A26B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="booking-message" className="block text-xs font-medium text-[#C8C2B8]">
                    Message / Viewing Preferences
                  </label>
                  <textarea
                    id="booking-message"
                    rows={3}
                    maxLength={1200}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Preferred time of day, specific floor plan questions, or private transfer notes..."
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#171C23] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder-[#6E6A63] focus:border-[#C8A26B] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200" role="alert">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] w-full rounded-lg bg-[#C8A26B] px-5 py-3 text-sm font-semibold text-[#0D1015] transition-colors hover:bg-[#D7B685] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Sending Request...' : 'Confirm Private Viewing'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
