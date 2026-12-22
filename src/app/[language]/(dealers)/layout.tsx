import type { Metadata } from "next";

export const metadata: Metadata = {
  // Not for shoppers, so not for search engines either.
  robots: { index: false, follow: false },
  // The sign-in link's address is a secret: never pass it on to another site.
  referrer: "same-origin",
};

export default function DealersLayout({ children }: LayoutProps<"/[language]">) {
  return children;
}
