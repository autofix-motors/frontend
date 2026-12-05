# Login con panel de marca y elección de acceso

Rediseño de `/login` (continúa `01-login-compartido-y-contrasenas.md`). Mockup
aprobado por quien dirige el proyecto el 2026-12-04.

## Qué entra y qué no

- **Entra:** pantalla dividida. A la izquierda, la marca y tres ventajas; a la
  derecha, dos botones («Soy interno» y «Soy cliente») que llevan al formulario
  de ese acceso, con «Cambiar tipo de acceso» para volver.
- **No entra:** cambios en `LoginForm`, en las server functions ni en la API. No
  hay logo propio todavía: se usa un ícono junto al nombre.

## Decisiones

| Decisión | Por qué |
|---|---|
| `?audience` admite `staff` y `customer`; sin él se muestra la elección | Antes el cliente era el acceso por omisión; con dos botones iguales ninguno es el «normal» |
| La elección son enlaces (`Link`), no estado local | Se puede enlazar directo a un acceso y el botón «atrás» del navegador funciona |
| `redirect` se conserva al elegir y al volver | Quien llegó desde una página protegida sigue a ella tras entrar |
| El botón de ver/ocultar vive en `TextField` para `type="password"`, con el `InputGroup` de shadcn | Un solo sitio: el login y «Cambiar contraseña» lo comparten sin repetir código |
| En móvil el panel de marca queda solo con el logo y el titular | La elección de acceso tiene que verse sin desplazarse |

## Avance

- [x] Nuevo `routes/login.tsx` con el panel de marca y la elección de acceso.
- [x] Placeholders en el login y botón mostrar/ocultar contraseña.
- [x] Verificado en el navegador (escritorio y móvil) con un login de prueba;
  typecheck, lint, tests y build en verde.
