import {redirect} from "next/navigation";
import {requireCatalogAdmin} from "../../../access";
export default async function Page(){await requireCatalogAdmin();redirect("/admin/wikidata/images?kind=person&filter=all#photo-permissions");}
