export default function ConfigError({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-lg rounded-xl border border-red-200 bg-white p-8 shadow-sm">
        <h1 className="text-lg font-semibold text-red-700">Configuration error</h1>
        <p className="mt-2 text-sm text-slate-700">{message}</p>
        <pre className="mt-4 rounded-md bg-slate-50 p-3 text-xs text-slate-600">
          {`VITE_SUPABASE_URL=https://your-project.supabase.co\nVITE_SUPABASE_ANON_KEY=your-anon-key`}
        </pre>
        <p className="mt-3 text-sm text-slate-600">
          Copy .env.example to .env, fill in both values from your Supabase project
          settings, then restart the dev server.
        </p>
      </div>
    </div>
  )
}
