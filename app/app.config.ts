export default defineAppConfig({
  ui: {
    colors: {
      primary: "zinc",
      neutral: "zinc",
      secondary: "zinc",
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
        item: "items-center data-highlighted:not-data-disabled:before:bg-black/7 before:rounded-lg",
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
