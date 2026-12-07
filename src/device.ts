import type Pipewire from "./pipewire.js";
import PipewireObject from "./object.js";

export default class PipewireDevice extends PipewireObject {
    constructor(
        pipewire: Pipewire,
        id: number,
        permissions: number,
        type: string,
        version: number,
        props: { [key: string]: string }
    ) {
        super(pipewire, id, permissions, type, version, props);
    }
}
