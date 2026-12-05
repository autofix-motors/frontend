import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { QueryKey, UseQueryOptions } from '@tanstack/react-query'
import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  Combobox,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '#/components/ui/combobox'
import { InputGroupAddon, InputGroupButton } from '#/components/ui/input-group'
import { Popover, PopoverAnchor, PopoverContent } from '#/components/ui/popover'
import { Spinner } from '#/components/ui/spinner'
import { cn } from '#/lib/utils'

/** Una opción de la lista: el valor que se guarda y lo que se le muestra. */
export type ComboboxOption = {
  value: string
  label: string
  /** Una segunda línea, como el documento de un cliente. */
  description?: string
}

// Lo justo para no pedirle a la API una consulta por letra.
const SEARCH_DEBOUNCE_MS = 300

/**
 * La consulta de opciones para un texto: un `queryOptions` del módulo dueño de
 * los datos, con su propia clave. Busca la API, no este componente.
 */
export type ComboboxOptionsQuery<TQueryKey extends QueryKey> = (
  search: string,
) => UseQueryOptions<ComboboxOption[], Error, ComboboxOption[], TQueryKey>

type AsyncComboboxProps<TQueryKey extends QueryKey> = {
  /** El valor elegido (un id), o undefined si no hay ninguno. */
  value: string | undefined
  /**
   * La opción del valor actual cuando no sale de una búsqueda: al editar, el
   * registro guardado puede no estar en la primera página de resultados.
   */
  selectedOption?: ComboboxOption
  onChange: (option: ComboboxOption | null) => void
  optionsQuery: ComboboxOptionsQuery<TQueryKey>
  /** Lo que muestra el cuadro cuando no hay nada elegido ni se escribe. */
  placeholder: string
  /** Lo que muestra el cuadro mientras se busca. */
  searchPlaceholder: string
  emptyMessage?: string
  /** Si se da, ofrece quitar la selección con este texto (en los filtros). */
  clearLabel?: string
  /** Se llama al cerrar la lista: el formulario marca el campo como tocado. */
  onClose?: () => void
  id?: string
  size?: 'default' | 'sm'
  disabled?: boolean
  className?: string
  'aria-label'?: string
  'aria-invalid'?: boolean
}

/**
 * Un cuadro de búsqueda con sugerencias, como el de un mapa: se escribe en el
 * mismo cuadro y las opciones salen debajo mientras se escribe, pidiéndoselas a
 * la API para elegir entre muchos registros (clientes, vehículos) sin traerlos
 * todos. Sin escribir, el cuadro muestra la opción elegida.
 *
 * Es un Popover de Radix con el Combobox de Base UI en modo `inline`: las
 * sugerencias van en el Popover y no en el popup propio del Combobox, porque un
 * Dialog de Radix no deja interactuar con lo que se monta en `body` por fuera
 * de sus propias capas, y ese popup se monta ahí por su cuenta.
 *
 * La base de `ComboboxField` (formularios) y `DataTableComboboxFilter`.
 */
export function AsyncCombobox<TQueryKey extends QueryKey>({
  value,
  selectedOption,
  onChange,
  optionsQuery,
  placeholder,
  searchPlaceholder,
  emptyMessage = 'Sin resultados',
  clearLabel,
  onClose,
  id,
  size = 'default',
  disabled,
  className,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
}: AsyncComboboxProps<TQueryKey>) {
  const [open, setOpen] = useState(false)
  // Lo que el usuario escribió, o null si no ha escrito: entonces el cuadro
  // muestra la opción elegida.
  const [search, setSearch] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const anchorRef = useRef<HTMLDivElement>(null)
  // La última opción elegida: su etiqueta se sigue mostrando aunque no esté en
  // la página de resultados que se ve.
  const [picked, setPicked] = useState<ComboboxOption>()

  useEffect(() => {
    const timer = setTimeout(
      () => setQuery((search ?? '').trim()),
      SEARCH_DEBOUNCE_MS,
    )
    return () => clearTimeout(timer)
  }, [search])

  const results = useQuery({
    ...optionsQuery(query),
    enabled: open,
    placeholderData: keepPreviousData,
  })

  const selected =
    (picked?.value === value && picked) ||
    (selectedOption?.value === value ? selectedOption : undefined)

  // Sin búsqueda, la opción elegida encabeza la lista aunque la API no la
  // devuelva en su primera página: así se ve marcada al abrir.
  const options = results.data ?? []
  const items =
    selected && !query && !options.some((o) => o.value === selected.value)
      ? [selected, ...options]
      : options

  const close = () => {
    setOpen(false)
    setSearch(null)
    setQuery('')
    onClose?.()
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
    >
      <Combobox
        inline
        open
        items={items}
        // La API ya filtró: el Combobox no vuelve a filtrar en el navegador.
        filter={null}
        autoHighlight
        value={selected ?? null}
        onValueChange={(option: ComboboxOption | null) => {
          if (!option) return
          setPicked(option)
          onChange(option)
          close()
        }}
        inputValue={search ?? selected?.label ?? (value ? 'Cargando…' : '')}
        onInputValueChange={(next, details) => {
          // Al elegir, el Combobox escribe la etiqueta en el cuadro; aquí solo
          // cuenta lo que el usuario escribe.
          if (
            details.reason === 'input-change' ||
            details.reason === 'input-clear'
          ) {
            setSearch(next)
            setOpen(true)
          }
        }}
        itemToStringLabel={(option: ComboboxOption) => option.label}
        isItemEqualToValue={(a: ComboboxOption, b: ComboboxOption) =>
          a.value === b.value
        }
      >
        <PopoverAnchor asChild>
          <div ref={anchorRef} className={className}>
            <ComboboxInput
              id={id}
              aria-label={ariaLabel}
              aria-invalid={ariaInvalid}
              disabled={disabled}
              placeholder={open ? searchPlaceholder : placeholder}
              showTrigger={false}
              className={cn('w-full', size === 'sm' && 'h-7')}
              // Se abre al hacer clic o escribir, no al enfocar: un diálogo
              // enfoca su primer campo al abrirse y la lista taparía el resto.
              onFocus={(e) => e.currentTarget.select()}
              onClick={(e) => {
                // El clic quita la selección que hizo el foco: sin escribir
                // todavía, se vuelve a seleccionar todo para reemplazarlo.
                if (search === null) e.currentTarget.select()
                setOpen(true)
              }}
            >
              <InputGroupAddon align="inline-start">
                <SearchIcon />
              </InputGroupAddon>
              {clearLabel && selected && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label={clearLabel}
                    title={clearLabel}
                    onClick={() => {
                      onChange(null)
                      close()
                    }}
                  >
                    <XIcon />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </ComboboxInput>
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          className="w-(--radix-popper-anchor-width) min-w-56 gap-0 p-0"
          // El foco se queda en el cuadro: es donde se sigue escribiendo.
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          // Un clic en el propio cuadro no es «afuera».
          onInteractOutside={(e) => {
            if (anchorRef.current?.contains(e.target as Node))
              e.preventDefault()
          }}
        >
          {results.isPending ? (
            <p className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
              <Spinner />
              Buscando…
            </p>
          ) : items.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {results.isError ? results.error.message : emptyMessage}
            </p>
          ) : (
            <ComboboxList
              className={cn(results.isFetching && 'opacity-60')}
              aria-busy={results.isFetching}
            >
              {(option: ComboboxOption) => (
                <ComboboxItem key={option.value} value={option}>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate">{option.label}</span>
                    {option.description && (
                      <span className="truncate text-xs font-normal text-muted-foreground">
                        {option.description}
                      </span>
                    )}
                  </div>
                </ComboboxItem>
              )}
            </ComboboxList>
          )}
        </PopoverContent>
      </Combobox>
    </Popover>
  )
}
