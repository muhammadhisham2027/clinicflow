export default function Home() {
  return (
    <main style={{ display:"flex", alignItems:"center", justifyContent:"center",
      height:"100vh", fontFamily:"sans-serif", flexDirection:"column", gap:12 }}>
      <h1 style={{ fontSize:28, fontWeight:600 }}>🏥 ClinicFlow</h1>
      <p style={{ color:"#666" }}>Backend is running. Open clinic-dashboard.html to use the app.</p>
    </main>
  )
}
