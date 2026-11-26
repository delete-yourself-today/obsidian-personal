import { Notice, Plugin } from "obsidian";

export default class PersonalTools extends Plugin {
  onload(): void {
    this.addCommand({
      id: "show-ready-notice",
      name: "Show ready notice",
      callback: () => {
        new Notice("Personal Tools is loaded.");
      },
    });
  }
}
