import { useEffect, useState } from "react";

/** The page has no room for the pane, so the chat opens over all of it. Matches the 759px in home.css and ask-box.css. */
export const phoneLayout = () => typeof window !== "undefined" && window.innerWidth < 760;

export function usePhoneLayout() {
  const [phone, setPhone] = useState(phoneLayout);
  useEffect(() => {
    const resized = () => setPhone(phoneLayout());
    resized();
    window.addEventListener("resize", resized);
    return () => window.removeEventListener("resize", resized);
  }, []);
  return phone;
}
