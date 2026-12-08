import { LoginHero } from '@/components/login/login-hero'
import { LoginForm } from '@/components/login/login-form'
import { LoginRedirect } from '@/components/login/login-redirect'

export default function LoginPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-6 md:py-12">
      <LoginRedirect />
      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <LoginHero />
        <section className="card flex min-w-0 flex-col justify-center gap-6 p-5 md:p-10" aria-labelledby="loginTitle">
          <div className="flex flex-col gap-2">
            <h2 id="loginTitle" className="display text-3xl text-balance">
              Open your marketing studio
            </h2>
            <p className="leading-relaxed text-muted">Log in or create a shop with your mobile number.</p>
          </div>
          <LoginForm />
        </section>
      </div>
    </main>
  )
}
