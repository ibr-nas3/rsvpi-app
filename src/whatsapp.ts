// Tap-to-send WhatsApp links: open WhatsApp on the host's phone with the message ready to send.

import { pick } from "./i18n.ts";

const FALLBACK = "Assalamu alaikum {name}! Please reply to our invitation here: {link}";

/** The Wedding's invite message in the Contact's language, with {name} and {link} filled in. */
export function inviteText(messageI18n: string | null, lang: string, fallbackLang: string, name: string, link: string): string {
  const tpl = pick(messageI18n, lang, fallbackLang) ?? FALLBACK;
  return tpl.replaceAll("{name}", name).replaceAll("{link}", link);
}

export function whatsappLink(phone: string, message: string): string {
  return `https://wa.me/${phone.replace(/^\+/, "")}?text=${encodeURIComponent(message)}`;
}
