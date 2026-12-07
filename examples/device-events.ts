import { Pipewire, PipewireDevice, spa_param_type } from "../src/index.js";

const pipewire = new Pipewire();

pipewire.on("objectAdded", (obj) => {
    if (!(obj instanceof PipewireDevice)) return;
    console.log(`Node added: id: ${obj.id} name: ${obj.props["device.name"]}`);
});

pipewire.on("objectRemoved", (obj) => {
    if (!(obj instanceof PipewireDevice)) return;
    console.log(`Node removed: id: ${obj.id} name: ${obj.props["device.name"]}`);
});

console.log("Starting PipeWire main loop...");
pipewire.startLoop();

process.on("SIGINT", () => {
    pipewire.stopLoop();
    pipewire.deinit();
    console.log("PipeWire main loop exited, cleanup done.");
});
