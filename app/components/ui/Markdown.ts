import { Marked, Renderer } from "marked";

const renderer = new Renderer();
renderer.link = ({ href, title, text }) => `<a href="${href}" target="_blank" rel="noopener noreferrer"${title ? ` title="${title}"` : ""}>${text}</a>`;

const markedInstance = new Marked({ breaks: true, gfm: true, renderer });

export default defineComponent({
  props: {
    value: { type: String, default: "" },
    interactiveChecklist: Boolean,
  },
  emits: ["checklist-change"],
  setup(props, { attrs, emit }) {
    const { me } = useWorkspace();

    return () => {
      const myName = me.value ? `${me.value.first_name ?? ""} ${me.value.last_name ?? ""}`.trim() : null;
      const rawText = props.value.trim();
      if (!rawText) {
        return h("div", { ...attrs, class: ["mark", attrs.class], innerHTML: "" });
      }

      // Extract [@ id="uuid" label="Name"] mentions before markdown parsing so
      // marked.js cannot transform the brackets. Null-byte placeholders are safe
      // because markdown never produces them.
      const mentionSpans: string[] = [];
      const safe = rawText.replace(/\[@ id="[^"]*" label="([^"]*)"\]/g, (_, name: string) => {
        const cls = `mention${myName && name === myName ? " mention-self" : ""}`;
        mentionSpans.push(`<span class="${cls}">@${name}</span>`);
        return `\x00${mentionSpans.length - 1}\x00`;
      });

      let html = String(markedInstance.parse(safe));

      html = html.replace(/\x00(\d+)\x00/g, (_, i) => mentionSpans[Number(i)]!);

      // Backward compat: old data stored as @Name before UUID format.
      html = html.replace(
        /(?<![="\[>\w])@([\p{L}\p{M}]+(?:[ ][\p{L}\p{M}]+)?)/gu,
        (_, name) => `<span class="mention${myName && name === myName ? " mention-self" : ""}">@${name}</span>`,
      );

      return h("div", {
        ...attrs,
        class: ["mark", attrs.class],
        innerHTML: props.interactiveChecklist ? html.replace(/<input((?=[^>]*type="checkbox")[^>]*)\sdisabled(?:="")?([^>]*)>/g, "<input$1$2>") : html,
        onClick: (event: MouseEvent) => {
          const input = event.target as HTMLInputElement;
          if (!props.interactiveChecklist || input?.type !== "checkbox") return;
          const root = input.closest(".mark");
          if (root) emit("checklist-change", [...root.querySelectorAll('input[type="checkbox"]')].indexOf(input), input.checked);
        },
      });
    };
  },
});
