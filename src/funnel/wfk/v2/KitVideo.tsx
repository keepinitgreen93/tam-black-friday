/* Instant Authority Kit page video: the same branded player the Black Friday pages use (src/funnel/player.ts),
   mounted on a 16:9 slot that sits right under the headline and above the button.

   - Muted autoplay behind the "Click to watch with sound" overlay; a click unmutes and restarts from 0:00.
   - `mini` = the sticky mini player when the slot scrolls away while the video plays (sales page only).
   - Files live in the private R2 bucket tam-bf-2026-video and are served by the Pages Function /v/<file>
     (pages-preview/functions/v/[file].js). media.ts sends every name that is not in VIDEO_URLS there.
     Names: iak-<slug>_web.mp4, iak-<slug>_poster.jpg, iak-<slug>_captions.vtt. The captions are NOT burned
     in, so the English track is shown (captions: true).
   - The slot is an empty 16:9 box in the server HTML (.vsl), so nothing shifts when the player mounts. */
import { useEffect, useRef } from "react";

import { probeVideoFile, videoUrl } from "../../media";
import { mountPlayer } from "../../player";

type Props = {
  /** File slug, e.g. "iak-sales-vsl". */
  slug: string;
  /** Accessible title, read aloud by the player ("Watch: ..."). */
  label: string;
  /** Sticky mini player on scroll. */
  mini?: boolean;
  /** Show the caption track. False keeps the file attached but hidden (sales page: Chris, 2026-12-14). */
  captions?: boolean;
};

export function KitVideo({ slug, label, mini = false, captions = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const slot = ref.current;
    if (!slot) return undefined;
    slot.replaceChildren();
    slot.hidden = false;

    const video = document.createElement("video");
    video.muted = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("autoplay", "");
    video.setAttribute("preload", "auto");
    video.setAttribute("crossorigin", "anonymous"); // the caption track loads from the /v/ function origin
    video.setAttribute("aria-label", label);
    video.setAttribute("poster", videoUrl(`/v/${slug}_poster.jpg`));
    video.setAttribute("src", videoUrl(`/v/${slug}_web.mp4`));
    const track = document.createElement("track");
    track.setAttribute("kind", "captions");
    track.setAttribute("srclang", "en");
    track.setAttribute("label", "English");
    track.setAttribute("src", videoUrl(`/v/${slug}_captions.vtt`));
    video.append(track);

    mountPlayer(slot, video, {
      onMissing: () => {
        slot.hidden = true;
      },
      probe: probeVideoFile,
      captions,
      mini,
    });

    return () => {
      // Leaving the view (for example the Academy upsell swapping to its downsell) must stop the sound.
      try {
        slot.querySelectorAll("video").forEach((v) => {
          v.pause();
          v.removeAttribute("src");
          v.load();
        });
      } catch {
        /* nothing to stop */
      }
      slot.replaceChildren();
      delete slot.dataset["docked"];
      slot.style.removeProperty("--vsl-poster");
      document.documentElement.classList.remove("vsl-mini");
    };
  }, [slug, label, mini, captions]);

  return <div className="vsl kit-vsl" data-kit-vsl={slug} ref={ref} />;
}
