import type { ReactNode } from "react";
import { CarScene } from "@/cars/CarScene";
import type { Language } from "@/language/language";
import type { Words } from "@/words/words";
import screen from "./QuestionScreen.module.css";
import flow from "./ShopperFlow.module.css";

type Props = { title: string; language: Language; words: Words; children: ReactNode };

/** A page to read, on the same sign in the same street as the questions. */
export function StreetSign({ title, language, words, children }: Props) {
  return (
    <main className={flow.flow} data-fills-window data-under-sky data-road-trip>
      <CarScene
        use="school"
        at="carUse"
        language={language}
        words={words}
        lookAt={null}
        drivingFrom={null}
        onArrived={() => {}}
      />
      <div className={flow.panel}>
        <div className={screen.screen}>
          <h1 className={screen.question}>{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
