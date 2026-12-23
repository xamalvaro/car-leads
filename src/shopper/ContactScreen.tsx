import { useRef, useState, useTransition, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Answers } from "@/budgetPlan/budgetPlan";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { sendRequest, type FoundDealers } from "@/leads/actions";
import { visitDays } from "@/leads/californiaDay";
import {
  CONTACT_METHODS,
  INCOME_RANGES,
  INCOME_SOURCES,
  INCOME_TIMES,
  needs,
  PAYMENTS,
  REQUESTS,
  TRADE_INS,
  TIMES_OF_DAY,
  type Details,
  type Problem,
  type TypedRequest,
} from "@/leads/newLead";
import { fill, type Words } from "@/words/words";
import { rememberedAd } from "./ad";
import { Choice, Choices } from "./Choice";
import styles from "./ContactScreen.module.css";
import { changeDealerRequest, finishDealerRequest, type DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import screen from "./QuestionScreen.module.css";
import { TextField } from "./TextField";

/** Problems with the whole request, not with one field. */
const GENERAL_PROBLEMS = ["dealerGone", "formChanged", "tooMany"] as const;

export function ContactScreen({
  request: { zipCode, dealerId, details },
  found: { dealers, askIncome, textsCode },
  answers,
  language,
  words: { contact: words, questions },
  onCodeSent,
  onSent,
  onBack,
}: {
  request: DealerRequest;
  found: FoundDealers;
  answers: Answers;
  language: Language;
  words: Words;
  onCodeSent: () => void;
  onSent: () => void;
  onBack: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const [trap, setTrap] = useState("");
  const [problems, setProblems] = useState<Problem[]>([]);
  const [failed, setFailed] = useState(false);
  const [sending, startSending] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const dealer = dealers.find(({ id }) => id === dealerId) ?? dealers[0];
  const forDealer = (phrase: string) => fill(phrase, { dealer: dealer.name });
  const needed = needs(details);
  const problemWith = (...names: Problem[]) => {
    const name = names.find((name) => problems.includes(name));
    return name && words.problems[name];
  };
  const general = failed ? words.failed : problemWith(...GENERAL_PROBLEMS);

  function solve(...solved: string[]) {
    setProblems(problems.filter((name) => !solved.includes(name)));
  }

  function change(changed: Partial<Details>) {
    changeDealerRequest({ details: { ...details, ...changed } });
    solve(...Object.keys(changed), "cannotText");
  }

  function send() {
    const typed: TypedRequest = {
      zipCode,
      dealerId: dealer.id,
      details,
      answers,
      ad: rememberedAd(),
      agreed,
      consentShown: forDealer(words.consent),
      website: trap,
    };
    setFailed(false);
    startSending(async () => {
      try {
        const result = await sendRequest(language, typed, null);
        if (result.status === "problems") {
          flushSync(() => setProblems(result.problems));
          form.current?.querySelector<HTMLElement>("[data-wrong] :is(input, button)")?.focus();
        } else if (result.status === "codeSent") {
          changeDealerRequest({
            waiting: { request: typed, mobile: result.mobile, dealer: dealer.name },
          });
          onCodeSent();
        } else {
          finishDealerRequest({ dealer: dealer.name, request: details.request ?? "call" });
          onSent();
        }
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <form
      ref={form}
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <h1 className={`${screen.question} ${styles.wide}`} tabIndex={-1}>
        {forDealer(words.title)}
      </h1>

      {dealers.length > 1 && (
        <Group name="dealer" title={words.whichDealer} hint={words.whichDealerHelp}>
          <Choices stacked>
            {dealers.map(({ id, name }) => (
              <Choice
                key={id}
                label={name}
                selected={id === dealer.id}
                onClick={() => {
                  if (id === dealer.id) return;
                  changeDealerRequest({ dealerId: id });
                  // They agreed to be contacted by the other one
                  setAgreed(false);
                  solve("dealerGone");
                }}
              />
            ))}
          </Choices>
        </Group>
      )}

      <section
        aria-labelledby="next-title"
        className={dealers.length > 1 ? styles.next : `${styles.next} ${styles.wide}`}
      >
        <h2 id="next-title" className={forms.label}>
          {words.next.title}
        </h2>
        <ul>
          <li>{forDealer(words.next.only)}</li>
          <li>{words.next.start}</li>
          <li>{words.next.stop}</li>
        </ul>
      </section>

      <Group name="request" title={words.request} problem={problemWith("request")}>
        <Choices>
          {REQUESTS.map((request) => (
            <Choice
              key={request}
              label={words.requests[request]}
              selected={details.request === request}
              onClick={() => change({ request })}
            />
          ))}
        </Choices>
      </Group>

      <Group
        name="contact-method"
        title={words.contactMethod}
        problem={problemWith("contactMethod")}
      >
        <Choices>
          {CONTACT_METHODS.map((contactMethod) => (
            <Choice
              key={contactMethod}
              label={words.contactMethods[contactMethod]}
              selected={details.contactMethod === contactMethod}
              onClick={() => change({ contactMethod })}
            />
          ))}
        </Choices>
      </Group>

      {details.request === "call" && (
        <OptionalGroup
          name="call-time"
          title={words.callTime}
          options={TIMES_OF_DAY}
          labels={words.timesOfDay}
          chosen={details.callTime}
          onChoose={(callTime) => change({ callTime })}
        />
      )}

      {details.request === "visit" && (
        <>
          <Group
            name="visit-day"
            title={words.visitDay}
            hint={forDealer(words.visitNote)}
            problem={problemWith("visitDay")}
          >
            <Choices>
              {visitDays().map((visitDay) => (
                <Choice
                  key={visitDay}
                  label={dayName(visitDay, language)}
                  selected={details.visitDay === visitDay}
                  onClick={() => change({ visitDay })}
                />
              ))}
            </Choices>
          </Group>
          <Group name="visit-time" title={words.visitTime} problem={problemWith("visitTime")}>
            <Choices>
              {TIMES_OF_DAY.map((visitTime) => (
                <Choice
                  key={visitTime}
                  label={words.timesOfDay[visitTime]}
                  selected={details.visitTime === visitTime}
                  onClick={() => change({ visitTime })}
                />
              ))}
            </Choices>
          </Group>
        </>
      )}

      <TextField
        id="name"
        label={words.name}
        problem={problemWith("name")}
        autoComplete="name"
        value={details.name}
        onType={(name) => change({ name })}
      />
      {needed.mobile && (
        <TextField
          id="mobile"
          label={words.mobile}
          hint={textsCode ? words.mobileHelp : undefined}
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
          label={words.email}
          problem={problemWith("email")}
          type="email"
          autoComplete="email"
          value={details.email}
          onType={(email) => change({ email })}
        />
      )}
      <TextField
        id="wanted-car"
        label={words.wantedCar}
        problem={problemWith("wantedCar")}
        autoComplete="off"
        value={details.wantedCar}
        onType={(wantedCar) => change({ wantedCar })}
      />

      <OptionalGroup
        name="trade-in"
        title={words.tradeIn}
        options={TRADE_INS}
        labels={words.tradeIns}
        chosen={details.tradeIn}
        onChoose={(tradeIn) => change({ tradeIn })}
      />
      <OptionalGroup
        name="payment"
        title={words.payment}
        options={PAYMENTS}
        labels={words.payments}
        chosen={details.payment}
        onChoose={(payment) => change({ payment })}
      />

      {askIncome && (
        <>
          <OptionalGroup
            name="income"
            title={words.incomeRange}
            hint={words.incomeHelp}
            options={INCOME_RANGES}
            labels={words.incomeRanges}
            skip={words.noIncome}
            chosen={details.incomeRange}
            onChoose={(incomeRange) => change({ incomeRange })}
          />
          <OptionalGroup
            name="income-source"
            title={words.incomeSource}
            options={INCOME_SOURCES}
            labels={words.incomeSources}
            skip={words.noIncome}
            chosen={details.incomeSource}
            onChoose={(incomeSource) =>
              change(incomeSource ? { incomeSource } : { incomeSource, incomeTime: null })
            }
          />
          {details.incomeSource && (
            <OptionalGroup
              name="income-time"
              title={words.incomeTime}
              options={INCOME_TIMES}
              labels={words.incomeTimes}
              chosen={details.incomeTime}
              onChoose={(incomeTime) => change({ incomeTime })}
            />
          )}
        </>
      )}

      {/* A program that fills in every field gives itself away here */}
      <div aria-hidden="true" className={styles.trap}>
        <input
          name="leave-empty"
          tabIndex={-1}
          autoComplete="off"
          value={trap}
          onChange={(event) => setTrap(event.target.value)}
        />
      </div>

      <div className={`${styles.consent} ${styles.wide}`} data-wrong={problems.includes("consent") ? "" : undefined}>
        <label className={styles.agree}>
          <input
            type="checkbox"
            checked={agreed}
            aria-invalid={problems.includes("consent") || undefined}
            aria-describedby={problems.includes("consent") ? "consent-problem why-sold" : "why-sold"}
            onChange={(event) => {
              setAgreed(event.target.checked);
              solve("consent");
            }}
          />
          <span>{forDealer(words.consent)}</span>
        </label>
        {problems.includes("consent") && (
          <p id="consent-problem" className={forms.problem}>
            {words.problems.consent}
          </p>
        )}
        <p id="why-sold" className={forms.hint}>
          {forDealer(words.whySold)}
        </p>
      </div>

      {general && (
        <p role="alert" className={`${forms.problem} ${styles.wide}`}>
          {general}
        </p>
      )}
      <div className={`${screen.navigation} ${styles.wide}`}>
        <PanelButton onClick={onBack}>{questions.back}</PanelButton>
        <PanelButton main submit busy={sending}>
          {words.send}
        </PanelButton>
      </div>
    </form>
  );
}

/** A question answered by tapping, with its title read out for the whole group. */
function Group({
  name,
  title,
  hint,
  problem,
  children,
}: {
  name: string;
  title: string;
  hint?: string;
  problem?: string;
  children: ReactNode;
}) {
  const describedBy = [hint && `${name}-hint`, problem && `${name}-problem`].filter(Boolean);

  return (
    <div
      role="group"
      className={forms.field}
      aria-labelledby={`${name}-title`}
      aria-describedby={describedBy.join(" ") || undefined}
      data-wrong={problem ? "" : undefined}
    >
      <h2 id={`${name}-title`} className={forms.label}>
        {title}
      </h2>
      {children}
      {hint && (
        <p id={`${name}-hint`} className={forms.hint}>
          {hint}
        </p>
      )}
      {problem && (
        <p id={`${name}-problem`} className={forms.problem}>
          {problem}
        </p>
      )}
    </div>
  );
}

/** A question the shopper can skip. Tapping the chosen answer again clears it. */
function OptionalGroup<T extends string>({
  name,
  title,
  hint,
  options,
  labels,
  skip,
  chosen,
  onChoose,
}: {
  name: string;
  title: string;
  hint?: string;
  options: readonly T[];
  labels: Record<T, string>;
  /** Words for a button that gives no answer. */
  skip?: string;
  chosen: T | null;
  onChoose: (option: T | null) => void;
}) {
  return (
    <Group name={name} title={title} hint={hint}>
      <Choices>
        {options.map((option) => (
          <Choice
            key={option}
            label={labels[option]}
            selected={option === chosen}
            onClick={() => onChoose(option === chosen ? null : option)}
          />
        ))}
        {skip && <Choice label={skip} selected={!chosen} onClick={() => onChoose(null)} />}
      </Choices>
    </Group>
  );
}

function dayName(day: string, language: Language) {
  return new Intl.DateTimeFormat(`${language}-US`, {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(day));
}
