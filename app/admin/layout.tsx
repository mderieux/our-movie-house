import type {ReactNode} from "react";
import "./mobile-admin.css";
// Presentation only. Existing authorization checks remain on their routes and actions.
export default function AdminLayout({children}:{children:ReactNode}){return <div className="omh-admin-area">{children}</div>}
