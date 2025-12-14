import React, { useState } from 'react';
import { WhatsAppIcon } from './icons';
import {
  CONTACT_EMAIL,
  CONTACT_FORM_ENDPOINT,
  getWhatsAppLink,
  buildMailtoLink,
} from '../utils/contactLinks';

const initialFormState = {
  name: '',
  email: '',
  message: '',
};

const ContactPrompt: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialFormState);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const whatsappLink = getWhatsAppLink();
  const contactEndpoint = CONTACT_FORM_ENDPOINT;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please fill in every field so we can respond properly.');
      return;
    }

    setStatus('sending');

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      message: form.message.trim(),
      source: 'facestyle-contact-widget',
      _replyto: form.email.trim(),
      _subject: 'FaceStyle.fun contact request',
    };

    const fallbackMailto = () => {
      const subject = 'FaceStyle.fun contact request';
      const body = `Name: ${payload.name}\nEmail: ${payload.email}\n\nMessage:\n${payload.message}`;
      window.location.href = buildMailtoLink(subject, body);
      setStatus('success');
      setForm(initialFormState);
    };

    if (!contactEndpoint) {
      fallbackMailto();
      return;
    }

    try {
      const response = await fetch(contactEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('The contact form could not submit. Please try again.');
      }

      setStatus('success');
      setForm(initialFormState);
    } catch (submissionError) {
      console.error('Contact form submission failed:', submissionError);
      setStatus('error');
      setError('Message could not be sent automatically. Your email app will open instead.');
      fallbackMailto();
    }
  };

  return (
    <div className="fixed bottom-5 right-4 z-40">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/40 transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-cyan-300"
      >
        {open ? 'Close contact' : 'Need help?'}
      </button>
      {open && (
        <div className="mt-3 w-80 max-w-[90vw] rounded-2xl border border-slate-700/80 bg-slate-950/95 p-5 text-sm text-slate-200 shadow-2xl shadow-slate-950/60">
          <p className="text-xs uppercase tracking-wide text-cyan-300">Contact us</p>
          <p className="mt-1 text-slate-300 text-sm">
            Send us a note and we&apos;ll reply by email. Prefer chat? Use WhatsApp without seeing the number.
          </p>
          <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Your email"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            <textarea
              name="message"
              value={form.message}
              onChange={handleChange}
              placeholder="How can we help?"
              rows={4}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            {error && <p className="text-xs text-rose-300">{error}</p>}
            {status === 'success' && <p className="text-xs text-emerald-400">Message sent! Watch your inbox.</p>}
            <button
              type="submit"
              disabled={status === 'sending'}
              className="w-full rounded-xl bg-cyan-500 py-2 text-center font-semibold text-slate-900 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {status === 'sending' ? 'Sending...' : 'Send message'}
            </button>
          </form>
          <div className="mt-4 border-t border-slate-800 pt-4">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/10 px-4 py-2 font-semibold text-emerald-100 transition hover:border-emerald-300"
            >
              <WhatsAppIcon className="h-4 w-4 text-emerald-300" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactPrompt;
