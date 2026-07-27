# [bug]: Components wrapping Base UI primitives should type props as `<Primitive>.Props`, not `React.ComponentProps<"tag">`

## Describe the bug

Registry components that render a Base UI primitive are inconsistent about how they declare their props, breaking preact compatability.

Some use the primitive's own props type:

```tsx
// ui/button.tsx
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {

// ui/separator.tsx
}: SeparatorPrimitive.Props) {
```

Others use the raw element attribute type, then spread it into a primitive that does not accept that type:

```tsx
// ui/input.tsx
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return <InputPrimitive type={type} data-slot="input" className={cn("…", className)} {...props} />
}
```

`React.ComponentProps<"input">` and `InputPrimitive.Props` are not the same type. `BaseUIComponentProps` deliberately strips `className`, `style`, `color`, `defaultValue` and `defaultChecked` from the element attributes and redeclares `className`/`style` to also accept a state function (`@base-ui/react/internals/types.d.ts:21`):

```ts
Omit<WithBaseUIEvent<React.ComponentPropsWithRef<ElementType>>,
     'className' | 'color' | 'defaultValue' | 'defaultChecked' | 'style'>
& {
  className?: string | ((state: State) => string | undefined) | undefined;
  style?: React.CSSProperties | ((state: State) => React.CSSProperties | undefined) | undefined;
  render?: React.ReactElement | ComponentRenderFn<RenderFunctionProps, State> | undefined;
}
```

So the wrapper advertises a props contract it cannot actually forward. With `@types/react` the two types happen to be close enough that assignment succeeds and nothing surfaces. As soon as the React types are swapped for compatible ones that are wider in any prop — `preact/compat` via the standard `paths` mapping — the mismatch becomes a compile error.

Concretely: Preact types `style` as `Signalish<string | CSSProperties | undefined>` (`preact/src/jsx.d.ts:1628`), i.e. a CSS string is a legal `style` for `<input>`. Base UI's `style` has no string form. `Input` accepts the string from its caller and then cannot pass it on.

Two further consequences beyond the type error:

- The wrapper silently drops capability. `InputPrimitive.Props` exposes `render`, the state-function forms of `className`/`style`, and `onValueChange`; `React.ComponentProps<"input">` exposes none of them, so consumers of the shadcn wrapper cannot use documented Base UI features without casting.
- The mismatch propagates. `InputGroupInput` in `ui/input-group.tsx` declares `React.ComponentProps<"input">` and spreads into `<Input>`, so correcting `input.tsx` alone just moves the error one file up.

Request: audit every registry component that renders a Base UI primitive and type its props from that primitive (`<Primitive>.Props`, optionally intersected with `VariantProps<…>`), as `button.tsx` and `separator.tsx` already do. Components that render a plain DOM element (`card.tsx`, `label.tsx`, `field.tsx`) are correct as-is and should keep `React.ComponentProps<"tag">`.

I'm happy to open a PR doing the sweep if the direction is agreed.

## Affected component/components

Input, Input Group — and any other component wrapping a Base UI primitive while declaring `React.ComponentProps<"tag">` (audit request; Input is the one verified here)

## How to reproduce

1. `npm create astro@latest`, then `npx astro add preact` and enable compat: `preact({ compat: true })` in `astro.config.mjs`.
2. Add the standard React→Preact type mapping to `tsconfig.json`:
   ```jsonc
   "paths": {
     "react": ["./node_modules/preact/compat/"],
     "react-dom": ["./node_modules/preact/compat/"]
   },
   "jsxImportSource": "preact"
   ```
3. `npx shadcn@latest add input`
4. Run `npx tsc --noEmit` (or `astro check`).
5. `src/components/ui/input.tsx` fails on the `{...props}` spread. `npx shadcn@latest add button separator` and type-check again — those two pass, because they use `ButtonPrimitive.Props` / `SeparatorPrimitive.Props`.

The same mismatch is visible without Preact by asking for the type directly in a React project:

```ts
type Declared = React.ComponentProps<"input">
type Accepted = InputPrimitive.Props

// @ts-expect-error — not interchangeable in either direction
const check: Accepted = {} as Declared
```

## Codesandbox/StackBlitz link

_Not provided — reproduction is four CLI commands above against a fresh Astro + Preact project._

## Logs

```bash
src/components/ui/input.tsx(8,6): error TS2322: Type '{ onLoad?: …; className: string; }' is not assignable to type 'IntrinsicAttributes & Omit<InputProps, "ref"> & RefAttributes<HTMLElement> & Readonly<Attributes & { … }>'.
  Type '{ onLoad?: …; className: string; }' is not assignable to type 'Omit<InputProps, "ref">'.
    Types of property 'style' are incompatible.
      Type 'Signalish<string | CSSProperties | undefined>' is not assignable to type 'CSSProperties | ((state: InputState) => CSSProperties | undefined) | undefined'.
        Type 'string' is not assignable to type 'CSSProperties | ((state: InputState) => CSSProperties | undefined) | undefined'.

src/components/ui/input-group.tsx(124,6): error TS2322: Type '{ onLoad?: …; className: string; }' is not assignable to type 'IntrinsicAttributes & InputProps'.
```

## System Info

```bash
System:
  OS: Linux 6.18 (WSL2)
Binaries:
  Node: 22.22.0
  bun: 1.3.9
Packages:
  shadcn: 4.14.1
  @base-ui/react: 1.6.0
  astro: 7.1.3
  @astrojs/preact: 6.0.1
  preact: 10.29.7
  typescript: 7.0.2
Config:
  tsconfig extends astro/tsconfigs/strictest
  paths: react -> preact/compat, react-dom -> preact/compat
  jsxImportSource: preact
```

## Before submitting

- [x] I've made research efforts and searched the documentation
- [x] I've searched for existing issues
