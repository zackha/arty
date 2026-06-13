import { Marked, Renderer } from "marked";
import { Transition } from "vue";
import PersonCard from "~/components/ui/PersonCard.vue";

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

    const hoveredUserId = ref<string | null>(null);
    const popoverPos = ref({ top: 0, left: 0 });
    let closeTimer: ReturnType<typeof setTimeout> | null = null;

    const open = (userId: string, el: HTMLElement) => {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      const r = el.getBoundingClientRect();
      hoveredUserId.value = userId;
      popoverPos.value = { top: r.bottom + 6, left: r.left };
    };

    const close = () => {
      closeTimer = setTimeout(() => {
        hoveredUserId.value = null;
      }, 120);
    };
    const keep = () => {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
    };

    return () => {
      const myName = me.value ? `${me.value.first_name ?? ""} ${me.value.last_name ?? ""}`.trim() : null;
      const rawText = props.value.trim();

      if (!rawText) return h("div", { ...attrs, class: ["mark", attrs.class], innerHTML: "" });

      const mentionSpans: string[] = [];
      const safe = rawText.replace(/\[@ id="([^"]*)" label="([^"]*)"\]/g, (_, id: string, name: string) => {
        const cls = `mention${myName && name === myName ? " mention-self" : ""}`;
        mentionSpans.push(`<span class="${cls}" data-mention-id="${id}" style="cursor:pointer">@${name}</span>`);
        return `\x00${mentionSpans.length - 1}\x00`;
      });

      let html = String(markedInstance.parse(safe));
      html = html.replace(/\x00(\d+)\x00/g, (_, i) => mentionSpans[Number(i)]!);
      html = html.replace(
        /(?<![="\[>\w])@([\p{L}\p{M}]+(?:[ ][\p{L}\p{M}]+)?)/gu,
        (_, name) => `<span class="mention${myName && name === myName ? " mention-self" : ""}">@${name}</span>`,
      );

      const uid = hoveredUserId.value;

      return [
        h("div", {
          ...attrs,
          class: ["mark", attrs.class],
          innerHTML: props.interactiveChecklist ? html.replace(/<input((?=[^>]*type="checkbox")[^>]*)\sdisabled(?:="")?([^>]*)>/g, "<input$1$2>") : html,
          onMouseover: (e: MouseEvent) => {
            const el = (e.target as HTMLElement).closest("[data-mention-id]") as HTMLElement | null;
            if (el?.dataset.mentionId) open(el.dataset.mentionId, el);
          },
          onMouseout: (e: MouseEvent) => {
            if ((e.target as HTMLElement).closest("[data-mention-id]")) close();
          },
          onClick: (e: MouseEvent) => {
            const input = e.target as HTMLInputElement;
            if (!props.interactiveChecklist || input?.type !== "checkbox") return;
            const root = input.closest(".mark");
            if (root) emit("checklist-change", [...root.querySelectorAll('input[type="checkbox"]')].indexOf(input), input.checked);
          },
        }),
        h(
          Transition,
          {
            onEnter: (el: Element) => {
              const s = (el as HTMLElement).style;
              s.opacity = "0";
              s.transform = "scale(0.95)";
              (el as HTMLElement).getBoundingClientRect();
              s.transition = "opacity 150ms, transform 150ms";
              s.opacity = "1";
              s.transform = "scale(1)";
            },
            onLeave: (el: Element, done: () => void) => {
              const s = (el as HTMLElement).style;
              s.transition = "opacity 100ms, transform 100ms";
              s.opacity = "0";
              s.transform = "scale(0.95)";
              el.addEventListener("transitionend", done, { once: true });
            },
          },
          () =>
            uid
              ? h(
                  "div",
                  {
                    style: { position: "fixed", top: `${popoverPos.value.top}px`, left: `${popoverPos.value.left}px`, zIndex: 9999 },
                    class: "w-46 rounded-3xl overflow-hidden shadow-card",
                    onMouseenter: keep,
                    onMouseleave: close,
                  },
                  [h(PersonCard, { userId: uid })],
                )
              : null,
        ),
      ];
    };
  },
});
