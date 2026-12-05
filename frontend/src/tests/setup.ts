import "@testing-library/jest-dom/vitest";

import {
    cleanup
} from "@testing-library/react";

import {
    afterEach
} from "vitest";

afterEach(() => {
    cleanup();
});

if (
    typeof HTMLDialogElement.prototype.showModal
        !== "function"
) {
    Object.defineProperty(
        HTMLDialogElement.prototype,
        "showModal",
        {
            configurable: true,
            value: function (
                this: HTMLDialogElement
            ) {
                this.setAttribute("open", "");
            }
        }
    );
}

if (
    typeof HTMLDialogElement.prototype.close
        !== "function"
) {
    Object.defineProperty(
        HTMLDialogElement.prototype,
        "close",
        {
            configurable: true,
            value: function (
                this: HTMLDialogElement
            ) {
                this.removeAttribute("open");
            }
        }
    );
}