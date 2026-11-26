import { Notice, Plugin } from "obsidian";
import { registerLinkPaste } from "./link-paste";

export default class PersonalTools extends Plugin {
  onload(): void {
    registerLinkPaste(this);

    this.addCommand({
      id: "show-ready-notice",
      name: "Show ready notice",
      callback: () => {
        new Notice("Personal Tools is loaded.");
      },
    });
  }
}
