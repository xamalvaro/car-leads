"use client";

import { FIRST_DAYLIGHT_SCRIPT } from "./daylight";

/**
 * Only the server's copy runs. The other type stops React's warning about
 * scripts in the browser, as the Next.js guide on preventing a flash explains.
 */
export function DaylightScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: FIRST_DAYLIGHT_SCRIPT }}
    />
  );
}
