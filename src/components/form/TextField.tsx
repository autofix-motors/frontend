import { useState } from 'react'
import type { ComponentProps } from 'react'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '#/components/ui/input-group'
import { useFieldContext } from './context'

type TextFieldProps = {
  label: string
  description?: string
} & Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'onBlur'>

/**
 * Campo de texto conectado al formulario. Se usa dentro de
 * `<form.AppField name="...">{(field) => <field.TextField label="..." />}`.
 * Muestra la etiqueta, el estado de validación asíncrona y los errores, para
 * que ningún formulario los tenga que repetir. Un campo `type="password"` trae
 * el botón para ver u ocultar lo escrito.
 */
export function TextField({ label, description, ...props }: TextFieldProps) {
  const field = useFieldContext<string>()
  const hasError = field.state.meta.isTouched && !field.state.meta.isValid
  const [isVisible, setIsVisible] = useState(false)
  const inputProps = {
    ...props,
    id: field.name,
    name: field.name,
    value: field.state.value,
    onBlur: field.handleBlur,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      field.handleChange(e.target.value),
    'aria-invalid': hasError,
  }

  return (
    <Field data-invalid={hasError}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      {props.type === 'password' ? (
        <InputGroup>
          <InputGroupInput
            {...inputProps}
            type={isVisible ? 'text' : 'password'}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={
                isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'
              }
              aria-pressed={isVisible}
              onClick={() => setIsVisible((visible) => !visible)}
            >
              {isVisible ? <EyeOffIcon /> : <EyeIcon />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      ) : (
        <Input {...inputProps} />
      )}
      {field.state.meta.isValidating ? (
        <FieldDescription>Verificando…</FieldDescription>
      ) : (
        description && <FieldDescription>{description}</FieldDescription>
      )}
      {hasError && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
