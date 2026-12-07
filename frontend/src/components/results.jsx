export default function Results({ result, onReview, onRestart }) {
  const { flagged, probability, threshold } = result;
  const percent = (value) => `${(value * 100).toFixed(1)}%`;

  return (
    <main className="app" aria-labelledby="results-title">
      <h2 id="results-title" tabIndex={-1} ref={(node) => node?.focus()}>
        Your results
      </h2>
      <section className="results-card" aria-labelledby="result-summary">
        <h3 id="result-summary">
          {flagged ? "Above the model threshold" : "Below the model threshold"}
        </h3>
        {flagged ? (
          <p>
            Your answers are similar to those of people who reported a diabetes
            diagnosis. This doesn't mean you have diabetes, but it may be worth
            asking a doctor.
          </p>
        ) : (
          <p>
            Your answers are not similar to the pattern we associate with a
            diabetes diagnosis. If you have symptoms or concerns, talk to a
            doctor.
          </p>
        )}
        <dl className="results-metrics">
          <div>
            <dt>Model score</dt>
            <dd>{percent(probability)}</dd>
          </div>
          <div>
            <dt>Flagging threshold</dt>
            <dd>{percent(threshold)}</dd>
          </div>
        </dl>
        <div className="form-actions results-actions">
          <button type="button" onClick={onRestart}>
            Start over
          </button>
          <button type="button" className="primary-action" onClick={onReview}>
            Review my answers
          </button>
        </div>
      </section>
    </main>
  );
}
