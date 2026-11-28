
import { getMovies } from '../lib/movies'

export default async function TestDatabasePage() {
  try {
    const movies = await getMovies()

    return (
      <main style={{ padding: '40px' }}>
        <h1>Our Movie House - Database Test</h1>
        <p>Supabase connection successful!</p>
        <p>Movies found: {movies.length}</p>

        {movies.map((movie) => (
          <div key={movie.id}>
            {movie.title} ({movie.release_year})
          </div>
        ))}
      </main>
    )
  } catch (error) {
    return (
      <main style={{ padding: '40px' }}>
        <h1>Database Connection Error</h1>
       <p>Please check the Supabase configuration.</p>
<p>
  Error details: {error instanceof Error ? error.message : String(error)}
</p>
      </main>
    )
  }
}


