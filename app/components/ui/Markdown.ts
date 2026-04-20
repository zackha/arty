import { marked } from "marked";

const Markdown = ({ value = "" }: { value?: string }) => h("div", { class: "mark", innerHTML: value.trim() ? marked.parse(value.trim(), { breaks: true, gfm: true }) : "" });

Markdown.props = { value: String };

export default Markdown;
