import { useState } from "react";
import QuestionsForm from "./components/QuestionsForm";
import { buildPayload } from "./components/buildPayload";
import alcoholUse from "../public/ALQ_L.json";
import bloodPressure from "../public/BPQ_L.json";
import dietNutrition from "../public/DBQ_L.json";
import demographics from "../public/DEMO_L.json";
import foodSecurity from "../public/FSQ_L.json";
import income from "../public/INQ_L.json";
import occupation from "../public/OCO_L.json";
import physicalActivity from "../public/PAQ_L.json";
import weightHistory from "../public/WHQ_L.json";
import Results from "./components/results";

import "./App.css";

const SECTIONS = [
  { name: "demographics", title: "Demographics", questions: demographics },
  { name: "income", title: "Income", questions: income },
  { name: "alcoholUse", title: "Alcohol Use", questions: alcoholUse },
  {
    name: "bloodPressure",
    title: "Blood Pressure & Cholesterol",
    questions: bloodPressure,
  },
  {
    name: "dietNutrition",
    title: "Diet Behavior & Nutrition",
    questions: dietNutrition,
  },
  { name: "foodSecurity", title: "Food Security", questions: foodSecurity },
  { name: "occupation", title: "Occupation", questions: occupation },
  {
    name: "physicalActivity",
    title: "Physical Activity",
    questions: physicalActivity,
  },
  { name: "weightHistory", title: "Weight History", questions: weightHistory },
];

export default function App() {
  const [step, setStep] = useState(0);
  const [allAnswers, setAllAnswers] = useState({}); // { sectionName: { id: value } }
  const [status, setStatus] = useState("idle"); // idle | submitting | done | error
  const [result, setResult] = useState(null);

  const section = SECTIONS[step];
  const isLast = step === SECTIONS.length - 1;

  const saveSection = (answers) => {
    const updated = { ...allAnswers, [section.name]: answers };
    setAllAnswers(updated);
    return updated;
  };

  const handleSubmit = async (answers) => {
    if (status === "submitting") return;
    const updated = saveSection(answers);
    if (!isLast) {
      setStep(step + 1);
      return;
    }

    // Final section: build the model input and send it off
    const payload = buildPayload(SECTIONS, updated);
    setStatus("submitting");
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const prediction = await res.json();
      if (
        typeof prediction?.flagged !== "boolean" ||
        !Number.isFinite(prediction.probability) ||
        prediction.probability < 0 ||
        prediction.probability > 1 ||
        !Number.isFinite(prediction.threshold) ||
        prediction.threshold < 0 ||
        prediction.threshold > 1
      )
        throw new Error("Invalid prediction response");
      setResult(prediction);
      setStatus("done");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  const handleBack = (answers) => {
    saveSection(answers);
    setStep(step - 1);
  };

  const restart = () => {
    setAllAnswers({});
    setStep(0);
    setResult(null);
    setStatus("idle");
  };

  const review = () => {
    setStep(0);
    setStatus("idle");
  };

  if (status === "done") {
    return <Results result={result} onReview={review} onRestart={restart} />;
  }

  return (
    <div className="app" data-section={section.name}>
      <h2>
        {section.title} ({step + 1} of {SECTIONS.length})
      </h2>
      <QuestionsForm
        key={section.name}
        questions={section.questions}
        initialAnswers={allAnswers[section.name]}
        onSubmit={handleSubmit}
        onBack={step > 0 ? handleBack : undefined}
        submitLabel={isLast ? "Submit" : "Next"}
        disabled={status === "submitting"}
      />
      {status === "submitting" && <p role="status">Calculating results…</p>}
      {status === "error" && (
        <p role="alert">We couldn't get your results, try again.</p>
      )}
    </div>
  );
}
