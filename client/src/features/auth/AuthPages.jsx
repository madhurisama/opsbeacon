import { Activity, ArrowRight, ShieldCheck } from 'lucide-react'

export function AuthLayout({ title, description, children, footer }) {
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.82fr)]">
      <section className="relative hidden overflow-hidden bg-[#101b31] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-36 -top-32 size-[520px] rounded-full border border-white/5" />
        <div className="absolute -right-20 -top-16 size-[380px] rounded-full border border-white/5" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-teal-400 text-[#102137]">
            <Activity size={21} strokeWidth={2.5} />
          </span>
          <span className="text-lg font-semibold tracking-tight">OpsBeacon</span>
        </div>
        <div className="relative max-w-xl pb-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-teal-200">
            <ShieldCheck size={14} />
            Reliability, in focus
          </div>
          <h1 className="max-w-lg text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            Keep your services steady and your team in sync.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-300">
            One calm workspace for service ownership, incident response, and the
            insights that help you improve.
          </p>
          <div className="mt-9 flex items-center gap-2 text-sm text-slate-400">
            <span className="size-2 rounded-full bg-teal-400" />
            Built for clear, dependable operations
          </div>
        </div>
        <p className="relative text-xs text-slate-500">OpsBeacon · Incident &amp; reliability management</p>
      </section>

      <section className="flex min-h-screen flex-col justify-center px-6 py-10 sm:px-12 lg:px-16 xl:px-24">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-[#101b31] text-teal-300">
              <Activity size={21} />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-900">OpsBeacon</span>
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-7">{footer}</div>
          <p className="mt-12 flex items-center justify-center gap-2 text-xs text-slate-400">
            Secure access to your reliability workspace
            <ArrowRight size={13} />
          </p>
        </div>
      </section>
    </main>
  )
}
