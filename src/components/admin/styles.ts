// Not a client file, so server pages can read these too.
export const buttons = {
  main: "inline-flex min-h-11 items-center justify-center rounded-sm bg-navy px-5 font-medium text-white hover:bg-mid disabled:cursor-not-allowed disabled:bg-[#5b6b80]",
  plain:
    "inline-flex min-h-11 items-center justify-center rounded-sm border border-[#8593a6] bg-white px-4 font-medium text-navy hover:border-navy disabled:cursor-not-allowed disabled:text-[#64748b]",
  danger:
    "inline-flex min-h-11 items-center justify-center rounded-sm border border-danger bg-white px-4 font-medium text-danger hover:bg-danger hover:text-white disabled:opacity-60",
  /** Text only, for actions that should not stand out in a list. */
  quiet: "inline-flex min-h-11 items-center px-2 font-medium text-danger underline underline-offset-4 hover:no-underline",
};
