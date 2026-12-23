// UI strings shipped with the app, and helpers for host-written text.
// Host-written text (Event names, details…) lives in *_i18n JSON columns; see docs/data-model.md.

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
};

const dictionaries: Record<string, Record<Key, string>> = { en, ar };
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
