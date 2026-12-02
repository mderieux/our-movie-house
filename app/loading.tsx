export default function Loading(){
 return <main className="section" aria-busy="true" aria-label="Loading page"><div className="container"><p role="status" className="account-intro">Loading your Movie House…</p><progress aria-label="Loading page" style={{width:"min(100%, 240px)"}} /></div></main>;
}
