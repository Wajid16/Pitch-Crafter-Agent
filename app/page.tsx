import Link from "next/link"

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
        <h1 className="text-4xl font-bold mb-4">PitchCraft</h1>
        <p className="text-xl mb-8">Tumhara AI Startup Partner</p>
        <Link 
          href="/dashboard" 
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90"
        >
          Get Started
        </Link>
      </div>
    </main>
  )
}

