// UI strings shipped with the app, and helpers for host-written text.
// Host-written text (Event names, details…) lives in *_i18n JSON columns; see docs/data-model.md.

import { fr } from "./locales/fr.ts";
import { ms } from "./locales/ms.ts";
import { tr } from "./locales/tr.ts";
import { ur } from "./locales/ur.ts";

const en = {
  pageTitle: "Your invitation",
  greeting: "Assalamu alaikum, {name}",
  intro: "You're invited to the following. Please reply by each deadline.",
  nothing: "There's nothing to reply to right now.",
  accept: "Joyfully accept",
  decline: "Regretfully decline",
  whoComing: "Who's coming?",
  cardAlt: "Invitation card",
  printReplyBy: "Kindly reply by {date}",
  printScan: "Scan the code with your phone's camera to reply.",
  adultsCount: "Adults",
  childrenCount: "Children",
  adult: "Adult {n}",
  child: "Child {n}",
  coming: "Coming",
  name: "Name (optional)",
  infant: "Under 2, sits on a lap",
  dietary: "Dietary needs",
  vegetarian: "Vegetarian",
  nuts: "Nut allergy",
  gluten: "Gluten-free",
  dietaryNote: "Other allergies or notes",
  message: "Message to the couple (optional)",
  consent: "I agree that dietary notes are shared with the caterer only and deleted 30 days after the last event.",
  send: "Send reply",
  saved: "Thank you, your reply has been saved. You can change it until the reply deadline.",
  fixErrors: "Please fix the highlighted fields.",
  errPickOne: "Choose how many are coming, or choose decline.",
  errNameForDiet: "Add a name to record dietary needs.",
  errConsent: "Tick this box to save dietary notes.",
  errTooLong: "This is too long.",
  replyBy: "Reply by {date}",
  closed: "Replies are closed. To change anything, please contact the hosts.",
  statusComing: "Your reply: coming",
  statusDeclined: "Your reply: not coming",
  statusPending: "Not answered yet",
  seatsLine: "Adults: {adults} · Children: {children}",
  reconfirm: "Details have changed. Please confirm your reply again.",
  maps: "Open in Maps",
  update: "Update",
  gift: "Send a gift",
  notFoundTitle: "Link not found",
  notFoundBody: "This invitation link isn't valid. Please check the link you were sent, or contact the hosts.",
  welcomeTitle: "Welcome",
  welcomeBody: "This site is for invited guests. Please open the personal link you were sent.",
  welcomeHint: "Can't find your link? Ask the person who invited you to send it again.",
  pageNotFoundTitle: "Page not found",
  privacyLine: "Private: only the hosts see your reply. No ads, no trackers, no cookies.",
  privacyDeleted: "Your details are deleted on {date}.",
  privacyLink: "How your details are handled",
  privacyTitle: "Your privacy",
  privacyIntro: "This invitation site is run by the couple who invited you, using RSVP-I. This is what happens to your details.",
  pWhoH: "Who sees your reply",
  pWho: "Only the hosts: the couple and anyone they've asked to help. The caterer gets head counts and, only if you agree, dietary notes with the attendee's name. Never your phone number.",
  pWhatH: "What is kept",
  pWhat: "Your name and phone number as the hosts entered them, your replies, the names of those coming if you add them, and any dietary notes you choose to share.",
  pNotH: "What never happens",
  pNot: "No ads, no tracking, no analytics and no cookies. These pages load nothing from other websites. Your details are never sold or shared. When your link is previewed in a chat, it shows only the couple's invitation card, never your name.",
  pWhereH: "Where it's stored",
  pWhere: "With Cloudflare, in its data centres in Europe.",
  pWhenH: "When it's deleted",
  pWhen: "Everything about you is deleted 30 days after the wedding's last event. Only anonymous totals, such as how many came, are kept. Our host keeps short technical logs for a few days to keep the site running.",
  pLinkH: "Your personal link",
  pLink: "Your link works like a key: anyone who has it can see and change your reply. Please don't forward it.",
  pAskH: "Questions, or deletion sooner",
  pAsk: "Ask the hosts who invited you. They can change or delete your details at any time.",
  pricingTitle: "Pricing",
  pricingIntro: "One payment per wedding. Every event and every feature included. No subscription.",
  planSmall: "Small",
  planWedding: "Wedding",
  planLarge: "Large wedding",
  planHouseholds: "Up to {n} households",
  planFree: "Free",
  planOnce: "paid once for the whole wedding",
  pricingHouseholds: "You pay by household, not by guest. A family of six counts once, and seats released at the reply deadline cost nothing.",
  pricingIncluded: "Every plan includes all your events (nikah, both walimah halls, mehndi), guest pages in six languages, invitation designs, printed invitations with QR codes, the reserve list and the caterer's export.",
  pricingPrivacy: "Your guests see no ads and are never tracked. Their details are never sold, and are deleted 30 days after your last event.",
  pricingRefund: "Full refund until you send your first invitation.",
  pricingTax: "Prices include VAT in the UK and the EU. Elsewhere, any sales tax is added at checkout.",
  pricingSoon: "Sign-ups aren't open yet. RSVP-I is in use for its first wedding.",
  pricingCurrency: "Currency",
};

type Key = keyof typeof en;

const ar: Record<Key, string> = {
  pageTitle: "دعوتكم",
  greeting: "السلام عليكم، {name}",
  intro: "يسعدنا دعوتكم إلى ما يلي. نرجو الرد قبل الموعد المحدد لكل مناسبة.",
  nothing: "لا توجد دعوات للرد عليها حاليًا.",
  accept: "نتشرف بالحضور",
  decline: "نعتذر عن الحضور",
  whoComing: "من سيحضر؟",
  cardAlt: "بطاقة الدعوة",
  printReplyBy: "نرجو التكرم بالرد قبل {date}",
  printScan: "امسحوا الرمز بكاميرا الهاتف للرد.",
  adultsCount: "البالغون",
  childrenCount: "الأطفال",
  adult: "بالغ {n}",
  child: "طفل {n}",
  coming: "سيحضر",
  name: "الاسم (اختياري)",
  infant: "دون السنتين، يجلس في الحضن",
  dietary: "احتياجات غذائية",
  vegetarian: "نباتي",
  nuts: "حساسية المكسرات",
  gluten: "خالٍ من الغلوتين",
  dietaryNote: "حساسية أو ملاحظات أخرى",
  message: "رسالة إلى العروسين (اختياري)",
  consent: "أوافق على مشاركة الملاحظات الغذائية مع متعهد الطعام فقط، وحذفها بعد ٣٠ يومًا من آخر مناسبة.",
  send: "إرسال الرد",
  saved: "شكرًا لكم، تم حفظ ردكم. يمكنكم تعديله حتى موعد انتهاء الرد.",
  fixErrors: "يرجى تصحيح الحقول المحددة.",
  errPickOne: "اختاروا عدد الحضور، أو اختاروا الاعتذار.",
  errNameForDiet: "أضيفوا الاسم لتسجيل الاحتياجات الغذائية.",
  errConsent: "يرجى الموافقة لحفظ الملاحظات الغذائية.",
  errTooLong: "النص طويل جدًا.",
  replyBy: "يرجى الرد قبل {date}",
  closed: "انتهت فترة الرد. للتعديل، يرجى التواصل مع أهل الدعوة.",
  statusComing: "ردكم: سنحضر",
  statusDeclined: "ردكم: نعتذر عن الحضور",
  statusPending: "لم يتم الرد بعد",
  seatsLine: "البالغون: {adults} · الأطفال: {children}",
  reconfirm: "تغيّرت التفاصيل. يرجى تأكيد ردكم مجددًا.",
  maps: "افتح في الخرائط",
  update: "تحديث",
  gift: "إرسال هدية",
  notFoundTitle: "الرابط غير صالح",
  notFoundBody: "رابط الدعوة هذا غير صالح. يرجى التحقق من الرابط المرسل إليكم أو التواصل مع أهل الدعوة.",
  welcomeTitle: "أهلًا وسهلًا",
  welcomeBody: "هذا الموقع مخصص للضيوف المدعوين. يرجى فتح الرابط الشخصي الذي أُرسل إليكم.",
  welcomeHint: "لم تجدوا الرابط؟ اطلبوا ممن دعاكم إعادة إرساله.",
  pageNotFoundTitle: "الصفحة غير موجودة",
  privacyLine: "خاص: لا يرى ردّكم إلا أصحاب الدعوة. بلا إعلانات ولا تتبّع ولا ملفات تعريف الارتباط.",
  privacyDeleted: "تُحذف بياناتكم في {date}.",
  privacyLink: "كيف نتعامل مع بياناتكم",
  privacyTitle: "خصوصيتكم",
  privacyIntro: "يدير موقع الدعوة هذا العروسان اللذان دعواكم، باستخدام RSVP-I. وهذا ما يحدث لبياناتكم.",
  pWhoH: "من يرى ردّكم",
  pWho: "أصحاب الدعوة فقط: العروسان ومن طلبا مساعدته. يحصل متعهّد الطعام على أعداد الحضور، وعلى ملاحظات الطعام مع اسم الضيف فقط إن وافقتم. ولا يحصل أبدًا على رقم هاتفكم.",
  pWhatH: "ما الذي نحتفظ به",
  pWhat: "اسمكم ورقم هاتفكم كما أدخلهما أصحاب الدعوة، وردودكم، وأسماء الحاضرين إن أضفتموها، وأي ملاحظات طعام تختارون مشاركتها.",
  pNotH: "ما لا يحدث أبدًا",
  pNot: "لا إعلانات ولا تتبّع ولا إحصاءات ولا ملفات تعريف الارتباط. لا تحمّل هذه الصفحات أي شيء من مواقع أخرى. لا تُباع بياناتكم ولا تُشارَك أبدًا. وعند معاينة رابطكم في محادثة، تظهر بطاقة الدعوة فقط، لا اسمكم.",
  pWhereH: "أين تُحفظ",
  pWhere: "لدى Cloudflare، في مراكز بياناتها في أوروبا.",
  pWhenH: "متى تُحذف",
  pWhen: "تُحذف كل بياناتكم بعد 30 يومًا من آخر مناسبة في الزفاف. ولا يبقى إلا مجاميع لا تدلّ على أحد، مثل عدد الحاضرين. ويحتفظ مزوّد الاستضافة بسجلات تقنية قصيرة لبضعة أيام لتشغيل الموقع.",
  pLinkH: "رابطكم الخاص",
  pLink: "رابطكم مثل المفتاح: من يملكه يستطيع رؤية ردّكم وتغييره. نرجو عدم إعادة إرساله.",
  pAskH: "أسئلة، أو الحذف قبل ذلك",
  pAsk: "تواصلوا مع أصحاب الدعوة. يمكنهم تعديل بياناتكم أو حذفها في أي وقت.",
  pricingTitle: "الأسعار",
  pricingIntro: "دفعة واحدة لكل زفاف، تشمل كل المناسبات وكل الميزات، بلا اشتراك.",
  planSmall: "صغير",
  planWedding: "زفاف",
  planLarge: "زفاف كبير",
  planHouseholds: "حتى {n} أسرة",
  planFree: "مجاني",
  planOnce: "تُدفع مرة واحدة للزفاف كله",
  pricingHouseholds: "تدفعون حسب عدد الأسر لا عدد الضيوف. الأسرة المكوّنة من ستة أفراد تُحسب مرة واحدة، والمقاعد التي تُحرَّر عند انتهاء موعد الرد لا تكلّف شيئًا.",
  pricingIncluded: "كل باقة تشمل جميع مناسباتكم (عقد القران، وقاعتَي الوليمة، والحناء)، وصفحات الضيوف بست لغات، وتصاميم الدعوة، والدعوات المطبوعة برمز QR، وقائمة الاحتياط، وملف متعهّد الطعام.",
  pricingPrivacy: "لا يرى ضيوفكم أي إعلانات ولا يُتتبَّعون. لا تُباع بياناتهم أبدًا، وتُحذف بعد 30 يومًا من آخر مناسبة.",
  pricingRefund: "استرداد كامل للمبلغ حتى ترسلوا أول دعوة.",
  pricingTax: "تشمل الأسعار ضريبة القيمة المضافة في المملكة المتحدة والاتحاد الأوروبي. وفي غيرها، تُضاف ضريبة المبيعات عند الدفع إن وُجدت.",
  pricingSoon: "التسجيل غير متاح بعد. يُستخدم RSVP-I الآن لأول زفاف.",
  pricingCurrency: "العملة",
};

const dictionaries: Record<string, Record<Key, string>> = { en, ar, ur, ms, tr, fr };
const RTL = new Set(["ar", "fa", "he", "ur"]);

export type { Key as StringKey };

/** UI string in `lang`, falling back to English when the app has no dictionary for it. */
export function t(lang: string, key: Key, vars: Record<string, string | number> = {}): string {
  const s = (dictionaries[lang] ?? en)[key];
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

export function dir(lang: string): "rtl" | "ltr" {
  return RTL.has(lang) ? "rtl" : "ltr";
}

export function languageName(code: string): string {
  try {
    return new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export type I18nEntry = { text?: string; status?: string };
export type I18nMap = Record<string, I18nEntry>;

/** Like pick(), for a map that's already parsed (e.g. Wording inside a Design). */
export function pickMap(map: I18nMap | null | undefined, lang: string, fallback: string): string | null {
  if (!map) return null;
  const ok = (e?: I18nEntry) => (e && e.status === "published" && e.text ? e.text : null);
  return ok(map[lang]) ?? ok(map[fallback]) ?? Object.values(map).map(ok).find((x) => x) ?? null;
}

/** Published host text in `lang`, else in the Wedding's default language, else any published text. */
export function pick(json: string | null | undefined, lang: string, fallback: string): string | null {
  if (!json) return null;
  let parsed: Record<string, I18nEntry>;
  try {
    parsed = JSON.parse(json) as Record<string, I18nEntry>;
  } catch {
    return null;
  }
  const ok = (e?: I18nEntry) => (e && e.status === "published" && e.text ? e.text : null);
  return ok(parsed[lang]) ?? ok(parsed[fallback]) ?? Object.values(parsed).map(ok).find((x) => x) ?? null;
}
