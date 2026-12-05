import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronRightIcon,
  CogIcon,
  UserIcon,
  WrenchIcon,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import { getSession } from '#/modules/core/auth/auth.fn'
import { afterLogin } from '#/modules/core/auth/auth.schemas'
import type { LoginAudience } from '#/modules/core/auth/auth.schemas'
import { LoginForm } from '#/modules/core/auth/components/LoginForm'

type LoginSearch = { redirect?: string; audience?: LoginAudience }

// Fuera de _app: no pide sesión ni lleva la barra lateral. Es un solo login
// para todos: sin `audience` se elige cómo entrar («Soy interno» o «Soy
// cliente») y con `?audience=staff|customer` se ve el formulario de ese acceso.
// `redirect` es la página a la que se quería entrar.
export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    ...(typeof search.redirect === 'string' && { redirect: search.redirect }),
    ...((search.audience === 'staff' || search.audience === 'customer') && {
      audience: search.audience,
    }),
  }),
  // Con sesión, el login no tiene nada que hacer: se sigue a su inicio.
  beforeLoad: async ({ search }) => {
    const session = await getSession()
    if (session) throw redirect({ href: afterLogin(session, search.redirect) })
  },
  head: () => ({ meta: [{ title: 'Iniciar sesión · AutoFix Motors' }] }),
  component: LoginPage,
})

const BENEFITS = [
  'Seguimiento de cada reparación',
  'Presupuestos aprobados en línea',
  'Historial completo del vehículo',
]

const ACCESS: Record<
  LoginAudience,
  { label: string; hint: string; title: string; description: string }
> = {
  staff: {
    label: 'Soy interno',
    hint: 'Personal del taller: administración y mecánicos',
    title: 'Acceso del personal',
    description: 'Administración y mecánicos del taller.',
  },
  customer: {
    label: 'Soy cliente',
    hint: 'Sigue tus reparaciones y responde presupuestos',
    title: 'Acceso de clientes',
    description: 'Sigue tus reparaciones y responde tus presupuestos.',
  },
}

const ACCESS_ICONS = { staff: WrenchIcon, customer: UserIcon }

function LoginPage() {
  const { audience, redirect } = Route.useSearch()

  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr] md:grid-rows-none md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section className="flex flex-col gap-6 bg-primary p-8 text-primary-foreground md:p-12">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary-foreground text-primary">
            <CogIcon className="size-5" />
          </span>
          <span className="text-lg font-medium">AutoFix Motors</span>
        </div>
        <div className="my-auto max-w-md">
          <h1 className="font-heading text-3xl leading-tight font-medium md:text-4xl">
            Tu taller, siempre al día
          </h1>
          <div className="hidden md:block">
            <p className="mt-3 mb-8 text-primary-foreground/80">
              Gestiona reparaciones, presupuestos e inventario en un solo lugar.
            </p>
            <ul className="flex flex-col gap-3 text-sm">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-center gap-2.5">
                  <CheckIcon className="size-4 text-primary-foreground/80" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center p-8 md:p-12">
        <div className="w-full max-w-sm">
          {audience ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="mb-4 -ml-2.5 text-muted-foreground"
                asChild
              >
                <Link to="/login" search={{ redirect }}>
                  <ArrowLeftIcon /> Cambiar tipo de acceso
                </Link>
              </Button>
              <h2 className="text-2xl font-medium">{ACCESS[audience].title}</h2>
              <p className="mt-1 mb-6 text-sm text-muted-foreground">
                {ACCESS[audience].description}
              </p>
              {/* La key vuelve a montar el formulario al cambiar de login: no se
                  arrastra lo escrito en el otro. */}
              <LoginForm
                key={audience}
                audience={audience}
                redirect={redirect}
              />
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Bienvenido</p>
              <h2 className="text-2xl font-medium">Iniciar sesión</h2>
              <p className="mt-1 mb-6 text-sm text-muted-foreground">
                Elige cómo quieres ingresar.
              </p>
              <div className="flex flex-col gap-3">
                {(['staff', 'customer'] as const).map((option) => {
                  const Icon = ACCESS_ICONS[option]
                  return (
                    <Button
                      key={option}
                      variant="outline"
                      className="h-auto justify-start gap-3.5 p-4 text-left whitespace-normal"
                      asChild
                    >
                      <Link to="/login" search={{ redirect, audience: option }}>
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Icon className="size-5" />
                        </span>
                        <span className="flex-1">
                          <span className="block text-[0.95rem]">
                            {ACCESS[option].label}
                          </span>
                          <span className="block text-sm font-normal text-muted-foreground">
                            {ACCESS[option].hint}
                          </span>
                        </span>
                        <ChevronRightIcon className="text-muted-foreground" />
                      </Link>
                    </Button>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
