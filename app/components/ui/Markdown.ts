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
      const raw = props.value.trim() ? String(markedInstance.parse(props.value.trim())) : "";
      // @İsim Soyisim kalıplarını stilli span'a çevir (HTML tag içine düşmemesi için lookbehind)
      const html = raw.replace(
        /(?<![="\w])@([\p{L}\p{M}][\p{L}\p{M}\s']{0,48}[\p{L}\p{M}]|[\p{L}\p{M}]+)/gu,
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
