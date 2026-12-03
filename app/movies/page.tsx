import {publicMetadata} from "../lib/seo";
import CatalogPage from "./catalog-page";
export const metadata=publicMetadata("Movie Catalog","Browse the complete classic movie catalog by title, decade, genre, awards and ratings.","/movies");
export default function MoviesPage(){return <CatalogPage/>;}
