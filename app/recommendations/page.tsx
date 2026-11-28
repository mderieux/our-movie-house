import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { recommendMovie, saveRecommendedMovie } from "./actions";

type Person = { display_name: string };
type Movie = { title: string; release_year: number | null };
function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}
export default async function RecommendationsPage({ searchParams }: { searchParams: Promise<{ movie?: string; message?: string; error?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const movieId = typeof params.movie === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.movie) ? params.movie : null;
  const [recommendations, friendships, selected] = await Promise.all([
    supabase.from("movie_recommendations").select("id,sender_id,recipient_id,movie_id,message,created_at,movie:movies!movie_recommendations_movie_id_fkey(title,release_year),sender:profiles!movie_recommendations_sender_id_fkey(display_name),recipient:profiles!movie_recommendations_recipient_id_fkey(display_name)").or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order("created_at", { ascending: false }).limit(100),
    supabase.from("friendships").select("user_low_id,user_high_id").or(`user_low_id.eq.${user.id},user_high_id.eq.${user.id}`),
    movieId ? supabase.from("movies").select("id,title,release_year").eq("id", movieId).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  const ids = (friendships.data ?? []).map(f => f.user_low_id === user.id ? f.user_high_id : f.user_low_id);
  const friends = ids.length ? await supabase.from("profiles").select("id,display_name").in("id", ids).order("display_name") : { data: [], error: null };
  const rows = recommendations.data ?? [];
  const received = rows.filter(r => r.recipient_id === user.id);
  const sent = rows.filter(r => r.sender_id === user.id);
  return (
    <main className="account-page"><div className="account-shell">
      <Link href="/profile" className="back-link">← Back to My Profile</Link>
      <div className="eyebrow">Share your love of cinema</div>
      <h1>Movie Recommendations</h1>
      <p className="account-intro">Discover films recommended by your friends and share your own favorites.</p>
      {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
      {params.message && <p className="account-alert account-success" role="status">{params.message}</p>}
      <section className="account-card" style={{ marginBottom: 28 }}>
        <h2>Recommend a movie</h2>
        {selected.error || friendships.error || friends.error ? <p>Unable to load recommendation options. Please refresh.</p> : selected.data ? (
          <><p>Share {selected.data.title} ({selected.data.release_year ?? "Year unknown"}) with a friend.</p>
          {friends.data?.length ? <form className="account-form" action={recommendMovie}>
            <input type="hidden" name="movieId" value={selected.data.id} />
            <label htmlFor="recipient">Choose a friend</label>
            <select id="recipient" name="recipientId" defaultValue="" required><option value="" disabled>Select a friend</option>{friends.data.map(friend => <option key={friend.id} value={friend.id}>{friend.display_name}</option>)}</select>
            <label htmlFor="recommendation-message">Personal message (optional)</label>
            <textarea id="recommendation-message" name="message" maxLength={500} rows={3} placeholder="Why would your friend enjoy this movie?" />
            <button type="submit" className="button-primary account-submit">Send Recommendation</button>
          </form> : <Link href="/friends" className="button-secondary">Find and add friends first</Link>}</>
        ) : <Link className="button-primary" href="/#movies">Choose a movie from the collection</Link>}
      </section>
      {recommendations.error ? <p role="alert">Unable to load recommendations.</p> : <div className="account-grid">
        {[{ title: "Received", items: received }, { title: "Sent", items: sent }].map(section => (
          <section key={section.title} className="account-card">
            <h2>{section.title}</h2>
            {section.items.length === 0 && <p>No recommendations yet.</p>}
            {section.items.map(row => {
              const movie = one<Movie>(row.movie);
              const incoming = row.recipient_id === user.id;
              const person = one<Person>(incoming ? row.sender : row.recipient);
              return <article key={row.id} style={{ borderTop: "1px solid var(--border)", padding: "16px 0" }}>
                <h3><Link href={"/movies/" + row.movie_id}>{movie?.title ?? "Movie"} {movie?.release_year ? "(" + movie.release_year + ")" : ""}</Link></h3>
                <p className="detail-muted">{incoming ? "From" : "To"} {person?.display_name ?? "Member"}</p>
                {row.message && <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "8px 0" }}>{row.message}</p>}
                {incoming && <form action={saveRecommendedMovie} style={{ marginTop: 12 }}>
                  <input type="hidden" name="recommendationId" value={row.id} />
                  <button className="button-secondary" type="submit">Save to My Watchlist</button>
                </form>}
              </article>;
            })}
          </section>
        ))}
      </div>}
      <p className="detail-muted" style={{ marginTop: 20 }}>Showing your latest 100 sent and received recommendations.</p>
    </div></main>
  );
}
