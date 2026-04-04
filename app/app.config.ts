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
            content: "rounded-3xl shadow-[0_4px_12px_rgba(0,0,0,0.08)] ring-0",
          },
        },
      },
    },
  },
});
