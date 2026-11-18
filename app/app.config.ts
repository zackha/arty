export default defineAppConfig({
  ui: {
    // Lets tailwind-merge treat the theme's custom shadows as shadows, so they replace the component defaults.
    tv: { twMergeConfig: { extend: { theme: { shadow: ["card", "soft"] } } } },
    colors: {
      primary: "zinc",
      neutral: "zinc",
      secondary: "zinc",
    },
    tooltip: {
      slots: {
        // No scale-out on close: moving between neighbouring triggers swaps the tooltip cleanly instead of stuttering.
        content: "bg-black font-medium text-white ring-black data-[state=closed]:animate-none",
      },
    },
    popover: {
      slots: {
        content: "overflow-hidden rounded-xl shadow-card ring-0",
      },
    },
    modal: {
      slots: {
        overlay: "fixed inset-0 backdrop-blur-sm bg-white/10",
      },
      variants: {
        fullscreen: {
          false: {
            content: "rounded-2xl shadow-card ring-0",
          },
        },
      },
    },
    selectMenu: {
      slots: {
        base: "w-auto rounded-full cursor-pointer shadow-sm",
        trailing: "hidden",
        content: "w-auto rounded-xl",
        // A disabled item reads as one: Nuxt UI's 75% opacity barely sets it apart
        item: "items-center data-highlighted:not-data-disabled:before:bg-black/7 before:rounded-lg data-disabled:opacity-50",
        itemTrailing: "ms-1.5",
        placeholder: "text-black/45",
        leadingIcon: "text-black/45",
        value: "font-medium",
      },
      variants: {
        size: {
          md: {
            leading: "ps-2",
            leadingIcon: "size-4.5",
            itemLeadingIcon: "size-4.5",
            itemTrailingIcon: "size-4.5",
          },
        },
      },
      compoundVariants: [
        {
          size: "md",
          class: "pe-3 ps-8",
        },
      ],
    },
    dropdownMenu: {
      slots: {
        content: "rounded-xl shadow-card ring-0",
        item: "items-center before:rounded-lg",
      },
    },
    commandPalette: {
      variants: {
        active: {
          false: {
            item: "data-highlighted:not-data-disabled:before:bg-black/5 before:rounded-lg",
          },
        },
      },
    },
    editorToolbar: {
      slots: {
        root: "z-50",
      },
    },
    editor: {
      slots: {
        base: "mark",
      },
    },
  },
});
