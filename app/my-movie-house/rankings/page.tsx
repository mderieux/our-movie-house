import type {Metadata} from "next";
import CatalogPage from "../../movies/catalog-page";
export const metadata:Metadata={title:"My Movie Rankings",robots:{index:false,follow:false}};
export default function PersonalRankingsPage(){return <CatalogPage personalRanking/>;}
