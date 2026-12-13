/* TAM Black Friday 2026 — /foundation page.
   Wires the application form (contact + tag) and the booking calendar. */
import { wireCalendar } from "./calendar";
import { TAM_FUNNEL as cfg } from "./config";
import { IS_PREVIEW } from "./preview";
import { fireFoundationApplication } from "./tracking";
import { WFK } from "./wfk/config";
import { readBuyer } from "./wfk/v2/buyer";

/* Kit funnel buyers (sent here by the Accelerator step, which sets this mark) go back to the KIT thank-you page,
   not the retired /thank-you (which sends to the portal login and has no Local Pages download), and find the
   application prefilled with the name, email and phone from their kit checkout. */
const FUNNEL_MARK = "tam.wfk.funnel.v1";
function fromKitFunnel(): boolean {
  try {
    return window.sessionStorage.getItem(FUNNEL_MARK) === "1";
  } catch {
    return false;
  }
}

function wireKitFunnel(form: HTMLFormElement) {
  for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href="/thank-you"]'))
    a.setAttribute("href", WFK.PATHS.THANK_YOU);
  const b = readBuyer();
  if (!b) return;
  const [first = "", ...rest] = b.fullName.split(/\s+/).filter(Boolean);
  const fill = (sel: string, v: string) => {
    const el = form.querySelector<HTMLInputElement>(sel);
    if (el && !el.value && v) el.value = v;
  };
  fill("#af-first", first);
  fill("#af-last", rest.join(" "));
  fill("#af-email", b.email);
  fill("#af-phone", b.phone);
}

// Custom field IDs registered for the 5 application questions.
const FIELD_IDS = {
  q1: { id: "tUf1i14Gl2wwCGlWvZTW", label: "What does your business do, and who do you serve?" },
  q2: { id: "HKNiujPZzxF0DXeDwB0s", label: "What revenue do you want to hit in the next 90 days?" },
  q3: { id: "bEyPAN6yjZuoiiXLg74W", label: "What takes the most time in your week right now?" },
  q4: { id: "VT7CFHJMF068hPUwddAd", label: "Where do your documents and SOPs live today?" },
  q5: { id: "T3emr8bmKRTyx1j5rKMk", label: "When would you like to start?" },
} as const;

/* Click to load YouTube (same behaviour as the kit page LiteYouTube): nothing loads from YouTube until the click. */
function ytEmbed(id: string, title: string, autoplay = true): HTMLIFrameElement {
  const f = document.createElement("iframe");
  f.src = `https://www.youtube-nocookie.com/embed/${id}?${autoplay ? "autoplay=1&" : ""}rel=0&playsinline=1`;
  f.title = title;
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin";
  return f;
}

function wireLiteYouTube(root: ParentNode) {
  for (const box of root.querySelectorAll<HTMLElement>("[data-yt]")) {
    const btn = box.querySelector<HTMLButtonElement>(".v2-yt__btn");
    const id = box.dataset["yt"];
    if (!btn || !id) continue;
    btn.addEventListener(
      "click",
      () => box.replaceChildren(ytEmbed(id, box.dataset["ytTitle"] || "Video")),
      { once: true },
    );
  }
}

function youTubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

/* Foundation VSL slot: hidden until cfg.FOUNDATION_VSL_URL is set (YouTube link or direct video file). */
function wireVsl(root: ParentNode) {
  const slot = root.querySelector<HTMLElement>("[data-fd-vsl]");
  const url = cfg.FOUNDATION_VSL_URL;
  if (!slot || !url) return;
  const frame = document.createElement("div");
  frame.className = "v2-yt";
  const id = youTubeId(url);
  if (id) {
    frame.append(ytEmbed(id, "The AI Growth Foundation, from Chris", false));
  } else {
    const v = document.createElement("video");
    v.src = url;
    v.controls = true;
    v.playsInline = true;
    v.preload = "metadata";
    frame.append(v);
  }
  slot.replaceChildren(frame);
  slot.hidden = false;
}

const val = (root: ParentNode, sel: string) =>
  root.querySelector<HTMLInputElement | HTMLTextAreaElement>(sel)?.value?.trim() || "";

export function initFoundation() {
  wireLiteYouTube(document);
  wireVsl(document);
  const form = document.getElementById("apply-form") as HTMLFormElement | null;
  const formCard = document.getElementById("apply-card");
  const calendarSection = document.getElementById("apply-calendar");
  if (!form) return;
  const kitFunnel = fromKitFunnel();
  if (kitFunnel) wireKitFunnel(form);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const firstName = val(form, "#af-first");
    const lastName = val(form, "#af-last");
    const email = val(form, "#af-email");
    const phone = val(form, "#af-phone");

    const note = form.querySelector<HTMLElement>("[data-apply-note]");
    if (!firstName || !lastName || !email || !phone) {
      if (note) {
        note.hidden = false;
        note.textContent = "Please add your name, email and phone so we can follow up.";
      }
      return;
    }

    if (IS_PREVIEW) {
      // Static preview build: no application is sent and no call is booked.
      if (note) {
        note.hidden = false;
        note.textContent =
          "Preview build. The application form is not connected yet, so nothing was sent.";
      }
      return;
    }

    const answers: Record<string, { value: string; label: string }> = {};
    (Object.keys(FIELD_IDS) as (keyof typeof FIELD_IDS)[]).forEach((k) => {
      answers[FIELD_IDS[k].id] = { value: val(form, `#af-${k}`), label: FIELD_IDS[k].label };
    });

    // Fire the tracking event (creates/updates contact, CRM tags foundation-applicant).
    fireFoundationApplication({ firstName, lastName, email, phone, answers });

    // Show the booking calendar.
    if (formCard) formCard.hidden = true;
    if (calendarSection) {
      calendarSection.hidden = false;
      calendarSection.scrollIntoView({ behavior: "smooth" });
      const booker = calendarSection.querySelector<HTMLElement>("#booker");
      if (booker) {
        void wireCalendar({
          container: booker,
          calendarId: cfg.CALENDAR_ID,
          locationId: cfg.LOCATION_ID,
          getContact: () => ({ firstName, lastName, email, phone }),
          onBooked: () => {
            setTimeout(() => {
              window.location.href = kitFunnel ? WFK.PATHS.THANK_YOU : "/thank-you";
            }, 2500);
          },
        });
      }
    }
  });
}
