import { CAR_USES, type CarUse } from "@/cars/carUse";
import type { Words } from "@/words/words";
import { Choice, Choices } from "./Choice";
import { PanelButton } from "./PanelButton";
import screen from "./QuestionScreen.module.css";

/** Asks what the car is for. The one the shopper picks drives through the rest of the visit. */
export function CarUseScreen({
  words,
  carUse,
  onAnswer,
  onBack,
}: {
  words: Words;
  carUse: CarUse | null;
  onAnswer: (use: CarUse) => void;
  onBack: () => void;
}) {
  return (
    <div className={screen.screen}>
      <h1 id="question" className={screen.question} tabIndex={-1}>{words.carUseQuestion}</h1>
      <div role="group" aria-labelledby="question">
        <Choices>
          {CAR_USES.map((use) => (
            <Choice key={use} label={words.carUse[use]} selected={use === carUse} onClick={() => onAnswer(use)} />
          ))}
        </Choices>
      </div>
      <div className={screen.navigation}>
        <PanelButton onClick={onBack}>{words.questions.back}</PanelButton>
      </div>
    </div>
  );
}
