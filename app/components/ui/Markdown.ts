import { Marked } from "marked";

const markedInstance = new Marked({ breaks: true, gfm: true });

const Markdown = ({ value = "" }: { value?: string }) => h("div", { class: "mark", innerHTML: value.trim() ? markedInstance.parse(value.trim()) : "" });

Markdown.props = { value: String };

export default Markdown;
