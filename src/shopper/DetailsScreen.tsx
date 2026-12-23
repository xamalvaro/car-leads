import { useRef } from "react";
import { flushSync } from "react-dom";
import { detailProblems, needs, type Details, type Problem } from "@/leads/newLead";
import type { Words } from "@/words/words";
import { changeDealerRequest, type DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import { Progress } from "./Progress";
import styles from "./QuestionScreen.module.css";
import type { RequestStep } from "./requestSteps";
import { TextField } from "./TextField";

/** Asks who the shopper is and where the dealer can reach them. */
export function DetailsScreen({
  request: { details, problems },
  steps,
  textsCode,
  words,
  onNext,
  onBack,
}: {
  request: DealerRequest;
  steps: readonly RequestStep[];
  textsCode: boolean;
  words: Words;
  onNext: () => void;
  onBack: () => void;
}) {
  const { contact, questions } = words;
  const form = useRef<HTMLFormElement>(null);
  const needed = needs(details);
  const number = steps.indexOf("details") + 1;
  const problemWith = (...names: Problem[]) => {
    const name = names.find((name) => problems.includes(name));
    return name && contact.problems[name];
  };

  function change(changed: Partial<Details>) {
    changeDealerRequest({
      details: { ...details, ...changed },
      problems: problems.filter((name) => !(name in changed) && name !== "cannotText"),
    });
  }

  return (
    <form
      ref={form}
      className={styles.screen}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const found = detailProblems(details);
        if (!found.length) return onNext();
        flushSync(() => changeDealerRequest({ problems: found }));
        form.current?.querySelector<HTMLElement>("[data-wrong] input")?.focus();
      }}
    >
      <Progress number={number} count={steps.length} share={number / (steps.length + 1)} words={words} />
      <h1 className={styles.question} tabIndex={-1} aria-describedby="progress help">
        {contact.steps.details.title}
      </h1>
      <p id="help">{contact.steps.details.help}</p>
      <TextField
        id="name"
        label={contact.name}
        problem={problemWith("name")}
        autoComplete="name"
        value={details.name}
        onType={(name) => change({ name })}
      />
      {needed.mobile && (
        <TextField
          id="mobile"
          label={contact.mobile}
          hint={textsCode ? contact.mobileHelp : undefined}
          problem={problemWith("mobile", "cannotText")}
          type="tel"
          autoComplete="tel"
          value={details.mobile}
          onType={(mobile) => change({ mobile })}
        />
      )}
      {needed.email && (
        <TextField
          id="email"
          label={contact.email}
          problem={problemWith("email")}
          type="email"
          autoComplete="email"
          value={details.email}
          onType={(email) => change({ email })}
        />
      )}
      <TextField
        id="wanted-car"
        label={contact.wantedCar}
        problem={problemWith("wantedCar")}
        autoComplete="off"
        value={details.wantedCar}
        onType={(wantedCar) => change({ wantedCar })}
      />
      <div className={styles.navigation}>
        <PanelButton onClick={onBack}>{questions.back}</PanelButton>
        <PanelButton main submit>
          {questions.next}
        </PanelButton>
      </div>
    </form>
  );
}
