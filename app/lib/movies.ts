
import { supabase } from './supabase'

// Retrieve all movies
export async function getMovies() {
  const { data, error } = await supabase
    .from('movies')
    .select('*')
    .order('release_year', { ascending: false })

  if (error) {
    console.error('Error fetching movies:', error.message)
    throw error
  }

  return data
}

// Retrieve one movie using its slug
export async function getMovieBySlug(slug: string) {
  const { data, error } = await supabase
    .from('movies')
    .select('*')
    .eq('slug', slug)
    .maybeSingle()

  if (error) {
    console.error('Error fetching movie:', error.message)
    throw error
  }

  return data
}
