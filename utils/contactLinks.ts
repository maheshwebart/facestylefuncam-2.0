const DEFAULT_WHATSAPP_NUMBER = '918925626029';
const DEFAULT_WHATSAPP_MESSAGE = "Hi FaceStyle.fun team! I'd like to confirm a style preview.";
const DEFAULT_CONTACT_EMAIL = 'facestylefun@gmail.com';

const sanitizeNumber = (value?: string): string => {
  if (!value) {
    return '';
  }
  return value.replace(/[^\d]/g, '');
};

export const CONTACT_EMAIL = ((import.meta as any).env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || DEFAULT_CONTACT_EMAIL;

const buildDefaultContactEndpoint = (): string => {
  const encodedEmail = encodeURIComponent(CONTACT_EMAIL);
  return `https://formsubmit.co/ajax/${encodedEmail}`;
};

export const CONTACT_FORM_ENDPOINT =
  ((import.meta as any).env.VITE_CONTACT_FORM_ENDPOINT as string | undefined)?.trim() || buildDefaultContactEndpoint();

export const getWhatsAppNumber = (): string => {
  const raw = ((import.meta as any).env.VITE_WHATSAPP_NUMBER as string | undefined)?.trim() || DEFAULT_WHATSAPP_NUMBER;
  return sanitizeNumber(raw);
};

const getWhatsAppMessage = (): string => {
  const customMessage = ((import.meta as any).env.VITE_WHATSAPP_MESSAGE as string | undefined)?.trim();
  return encodeURIComponent(customMessage && customMessage.length > 0 ? customMessage : DEFAULT_WHATSAPP_MESSAGE);
};

export const getWhatsAppLink = (): string => {
  const overrideLink = ((import.meta as any).env.VITE_WHATSAPP_LINK as string | undefined)?.trim();
  if (overrideLink) {
    return overrideLink;
  }
  const number = getWhatsAppNumber();
  const message = getWhatsAppMessage();
  if (number) {
    return `https://wa.me/${number}?text=${message}`;
  }
  return `https://api.whatsapp.com/send?text=${message}`;
};

export const getWhatsAppDisplayNumber = (): string => {
  const number = getWhatsAppNumber();
  if (!number) {
    return '';
  }
  if (number.startsWith('91') && number.length === 12) {
    return `+${number.slice(0, 2)} ${number.slice(2, 7)} ${number.slice(7)}`;
  }
  return `+${number}`;
};

export const buildMailtoLink = (subject: string, body: string): string => {
  const mailSubject = encodeURIComponent(subject);
  const mailBody = encodeURIComponent(body);
  return `mailto:${CONTACT_EMAIL}?subject=${mailSubject}&body=${mailBody}`;
};
