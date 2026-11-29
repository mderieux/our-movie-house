
"use client";

import { useState } from "react";

import Link from "next/link";
import { lenses as categories } from "../../education/rubric";

type CategoryKey = (typeof categories)[number]["key"];

type Rating = Record<CategoryKey, number> & {
  would_watch_again: boolean;
};

type RatingFormProps = {
  movieId: string;
  existingRating?: Rating | null;
  saveRating: (formData: FormData) => Promise<void>;
};

export default function RatingForm({
  movieId,
  existingRating,
  saveRating,
}: RatingFormProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const [scores, setScores] = useState<Record<CategoryKey, number>>({
    story_score: existingRating?.story_score ?? 5,
    performances_score: existingRating?.performances_score ?? 5,
    direction_visuals_score:
      existingRating?.direction_visuals_score ?? 5,
    dialogue_writing_score:
      existingRating?.dialogue_writing_score ?? 5,
    themes_timelessness_score:
      existingRating?.themes_timelessness_score ?? 5,
    overall_impression_score:
      existingRating?.overall_impression_score ?? 5,
  });

  const [watchAgain, setWatchAgain] = useState(
    existingRating
      ? existingRating.would_watch_again
        ? "yes"
        : "no"
      : ""
  );

  const overallScore = categories.reduce(
    (total, category) =>
      total + scores[category.key] * (category.weight / 100),
    0
  );

  const savedScore = existingRating
    ? categories.reduce(
        (total, category) =>
          total +
          Number(existingRating[category.key]) *
            (category.weight / 100),
        0
      )
    : null;

  return (
    <section className="detail-section rating-form-section">

      <div className="personal-rating-summary">
        <div>
          <span className="detail-label">
            Your Rating
          </span>

          <strong>
            {savedScore !== null
              ? `${savedScore.toFixed(3)} / 10`
              : "Not yet rated"}
          </strong>
        </div>

        <button
          type="button"
          className="button-secondary"
          aria-expanded={isExpanded}
          aria-controls="personal-rating-editor"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded
            ? "Close ▲"
            : existingRating
              ? "Update My Rating ▼"
              : "Rate This Movie ▼"}
        </button>
      </div>

      {isExpanded && (
        <div
          id="personal-rating-editor"
          className="personal-rating-editor"
        >
          <h2>
            {existingRating
              ? "Edit Your Rating"
              : "Rate This Movie"}
          </h2>

          <p>
            Rate each category from 1 to 10 using the
            Our Movie House weighted rating system.
          </p>

          <p><Link href="/education" target="_blank" rel="noopener noreferrer">Learn how to rate movies (opens in a new tab)</Link></p>

          <form action={saveRating} className="rating-form">
            <input
              type="hidden"
              name="movieId"
              value={movieId}
            />

            {categories.map((category) => (
              <div
                className="rating-category"
                key={category.key}
              >
                <label htmlFor={category.key}>
                  <strong>{category.label}</strong>
                  <span> ({category.weight}%)</span>
                </label>

                <details style={{margin:"8px 0 12px"}}>
                  <summary>What should I look for?</summary>
                  <p>{category.watchFor}</p>
                  <ul style={{paddingLeft:24}}>{category.questions.map(question => <li key={question}>{question}</li>)}</ul>
                  <Link href={"/education#"+category.id} target="_blank" rel="noopener noreferrer">Study this lens (new tab)</Link>
                </details>

                <div className="rating-slider-row">
                  <input
                    id={category.key}
                    name={category.key}
                    type="range"
                    min="1"
                    max="10"
                    step="0.1"
                    value={scores[category.key]}
                    onChange={(event) =>
                      setScores((previous) => ({
                        ...previous,
                        [category.key]: Number(
                          event.target.value
                        ),
                      }))
                    }
                  />

                  <strong>
                    {scores[category.key].toFixed(1)}
                  </strong>
                </div>
              </div>
            ))}

            <fieldset className="watch-again-field">
              <legend>
                Would you watch this movie again?
              </legend>

              <label>
                <input
                  type="radio"
                  name="would_watch_again"
                  value="yes"
                  checked={watchAgain === "yes"}
                  onChange={() => setWatchAgain("yes")}
                  required
                />
                Yes
              </label>

              <label>
                <input
                  type="radio"
                  name="would_watch_again"
                  value="no"
                  checked={watchAgain === "no"}
                  onChange={() => setWatchAgain("no")}
                  required
                />
                No
              </label>
            </fieldset>

            <div className="rating-total">
              <span>Your Overall Rating</span>
              <strong>
                {overallScore.toFixed(3)} / 10
              </strong>
            </div>

            <button
              type="submit"
              className="button-primary"
            >
              {existingRating
                ? "Save Updated Rating"
                : "Submit My Rating"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
