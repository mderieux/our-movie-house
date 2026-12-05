
"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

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
  fromTimeline?: boolean;
};

function RatingSubmit({disabled,existing}:{disabled:boolean;existing:boolean}) {
  const {pending}=useFormStatus();
  return <><button type="submit" disabled={disabled||pending} className="button-primary" aria-busy={pending}>{pending?"Saving rating…":existing?"Save Updated Rating":"Submit My Rating"}</button><span role="status" aria-live="polite">{pending?" Saving your rating. Your score will be confirmed after it is stored.":""}</span></>;
}

export default function RatingForm({
  movieId,
  existingRating,
  saveRating,
  fromTimeline=false,
}: RatingFormProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [logViewing,setLogViewing]=useState(false);
  const [viewDate,setViewDate]=useState("");
  const [viewingId,setViewingId]=useState("");
  const [drafts,setDrafts]=useState<Partial<Record<CategoryKey,string>>>({});
  const validDrafts=Object.values(drafts).every(v=>v!==""&&Number.isFinite(Number(v))&&Number(v)>=1&&Number(v)<=10);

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
    <section id="personal-rating" className="detail-section rating-form-section">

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
            {fromTimeline&&<input type="hidden" name="from" value="timeline"/>}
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

                <details className="omh-rating-lens-help">
                  <summary>What should I look for?</summary>
                  <p>{category.watchFor}</p>
                  <ul className="omh-rating-questions">{category.questions.map(question => <li key={question}>{question}</li>)}</ul>
                  <Link href={"/education#"+category.id} target="_blank" rel="noopener noreferrer">Study this lens (new tab)</Link>
                </details>

                <div className="rating-slider-row">
                  <input
                    id={category.key}
                    aria-label={category.label+" slider"}
                    type="range"
                    min="1"
                    max="10"
                    step="0.01"
                    value={scores[category.key]}
                    onChange={(event) => {const value=Number(event.target.value);setScores(previous=>({...previous,[category.key]:value}));setDrafts(previous=>({...previous,[category.key]:String(value)}));}}
                  />

                  <input className="omh-rating-precise" aria-label={category.label+" exact score"} name={category.key} type="number" min="1" max="10" step="0.01" inputMode="decimal" required value={drafts[category.key]??scores[category.key]} onChange={e=>{const value=e.target.value;setDrafts(previous=>({...previous,[category.key]:value}));const n=Number(value);if(value!==""&&Number.isFinite(n)&&n>=1&&n<=10)setScores(previous=>({...previous,[category.key]:n}));}}/>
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

            <div className="rating-total" aria-live="polite" aria-atomic="true">
              <span>Your Overall Rating</span>
              <strong>
                {overallScore.toFixed(3)} / 10
              </strong>
            </div>

            <fieldset className="watch-again-field"><legend>My Movie Diary (optional)</legend><label><input type="checkbox" name="log_viewing" value="yes" checked={logViewing} onChange={e=>{setLogViewing(e.target.checked);if(e.target.checked){const now=new Date();setViewDate(now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0"));setViewingId(crypto.randomUUID());}}}/> Log this viewing in my private diary</label>{logViewing&&<><input type="hidden" name="viewing_id" value={viewingId}/><label htmlFor="rating-view-date">Date watched</label><input id="rating-view-date" name="viewing_date" type="date" required value={viewDate} onChange={e=>setViewDate(e.target.value)}/><p className="detail-muted">Only select this for a viewing you have not already logged. Rewatches can be recorded separately.</p></>}</fieldset>
            <RatingSubmit disabled={!validDrafts||(logViewing&&(!viewDate||!viewingId))} existing={Boolean(existingRating)}/>
          </form>
        </div>
      )}
    </section>
  );
}
