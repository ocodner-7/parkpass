// Shared styles for the auth pages (login, register, forgot and reset
// password, onboarding), so they can't drift apart.

// Full-screen centring wrapper
export const authShell =
  "flex min-h-dvh items-center justify-center bg-surface-primary px-5 py-12";

// The card: borderless on mobile, bordered from sm up
export const authCard =
  "w-full max-w-sm sm:rounded-card sm:border sm:border-border-default sm:bg-surface-secondary sm:p-8 sm:shadow-card";

// Form labels
export const labelClass = "block text-sm font-medium text-content-secondary";

// Text inputs
export const inputClass =
  "h-11 w-full rounded-control border border-border-strong bg-surface-primary px-3.5 text-base text-content-primary placeholder:text-content-muted transition-colors focus-visible:outline-none focus:border-accent focus:ring-3 focus:ring-accent/25 aria-invalid:border-danger aria-invalid:focus:ring-danger/25 sm:text-sm";

// The main filled button
export const buttonPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control bg-accent-solid px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-solid-hover disabled:cursor-not-allowed disabled:opacity-60";

// Inline text link
export const textLink =
  "font-medium text-accent transition-colors hover:text-accent-hover hover:underline";

// A button styled as a text link
export const linkButton =
  "cursor-pointer text-sm font-medium text-accent transition-colors hover:text-accent-hover hover:underline";