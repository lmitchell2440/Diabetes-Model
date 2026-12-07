import { useState } from "react";
import NumericQuestion from "./NumericQuestion";
import NumericUnitQuestion from "./NumericUnitQuestion";
import MultiselectQuestion from "./MultiSelectQuestion";
import { isVisible, effectiveAnswers } from "./visibility";

const QUESTION_COMPONENTS = {
  numeric: NumericQuestion,
  numeric_unit: NumericUnitQuestion,
  multiselect: MultiselectQuestion,
};

export default function QuestionsForm({
  questions,
  initialAnswers = {},
  onSubmit,
  onBack,
  submitLabel = "Next",
  disabled = false,
}) {
  const [answers, setAnswers] = useState(initialAnswers);

  const setAnswer = (id, value) =>
    setAnswers((prev) => ({ ...prev, [id]: value }));

  // answers with everything hidden stripped out, then the questions that pass
  const live = effectiveAnswers(questions, answers);
  const visibleQuestions = questions.filter((q) => isVisible(q, live));

  console.log(
    "live:",
    live,
    "visible:",
    visibleQuestions.map((q) => q.id),
  ); // remove once working

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(answers); // buildPayload strips hidden answers again, so this is safe
  };

  return (
    <form onSubmit={handleSubmit} aria-busy={disabled}>
      <fieldset disabled={disabled}>
        {visibleQuestions.map((q) => {
          const Component = QUESTION_COMPONENTS[q.qtype];
          if (!Component) {
            console.warn(`Unknown qtype "${q.qtype}" for question ${q.id}`);
            return null;
          }
          return (
            <Component
              key={q.id}
              question={q}
              answers={answers}
              setAnswer={setAnswer}
            />
          );
        })}
        {onBack && (
          <button type="button" onClick={() => onBack(answers)}>
            Back
          </button>
        )}
        <button type="submit">{submitLabel}</button>
      </fieldset>
    </form>
  );
}
