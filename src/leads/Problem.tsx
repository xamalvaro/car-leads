import { useEffect, useRef } from "react";
import forms from "@/forms/forms.module.css";

/** Says what went wrong, below the button that was pressed, and comes into view if it is not. */
export function Problem({ text }: { text: string }) {
  const problem = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    // Without the braces, what a newer browser answers would be taken for the clean-up.
    problem.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return <p ref={problem} role="alert" className={forms.problem}>{text}</p>;
}
