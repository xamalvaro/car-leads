import type { InputHTMLAttributes } from "react";
import forms from "@/forms/forms.module.css";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  id: string;
  label: string;
  hint?: string;
  problem?: string | false;
  onType: (typed: string) => void;
};

export function TextField({ id, label, hint, problem, onType, ...input }: Props) {
  const describedBy = [hint && `${id}-hint`, problem && `${id}-problem`].filter(Boolean).join(" ");

  return (
    <div className={forms.field} data-wrong={problem ? "" : undefined}>
      <label className={forms.label} htmlFor={id}>
        {label}
      </label>
      <input
        {...input}
        id={id}
        className={forms.input}
        aria-invalid={problem ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(event) => onType(event.target.value)}
      />
      {hint && (
        <span id={`${id}-hint`} className={forms.hint}>
          {hint}
        </span>
      )}
      {problem && (
        <span id={`${id}-problem`} className={forms.problem}>
          {problem}
        </span>
      )}
    </div>
  );
}
