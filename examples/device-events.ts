import { Pipewire, PipewireDevice, spa_param_type } from "../src/index.js";

const pipewire = new Pipewire();

pipewire.on("objectAdded", (obj) => {
    if (!(obj instanceof PipewireDevice)) return;
    console.log(`Device added: id: ${obj.id} name: ${obj.props["device.name"]}`);

    obj.on("deviceInfo", (info) => {
        console.log(`Device info for id ${obj.id}: ${info.changes.join(", ")}`);
    });
    obj.on("deviceParam", (param) => {
        console.log(`Device param for id ${obj.id}: ${spa_param_type[param.type]}`);
    });

    setImmediate(() => {
        obj.attachListener();
        obj.subscribeParams(Object.values(spa_param_type).filter((v) => typeof v === "number"));
    });
});

pipewire.on("objectRemoved", (obj) => {
    if (!(obj instanceof PipewireDevice)) return;
    console.log(`Device removed: id: ${obj.id} name: ${obj.props["device.name"]}`);
});

console.log("Starting PipeWire main loop...");
pipewire.startLoop();

process.on("SIGINT", () => {
    pipewire.stopLoop();
    pipewire.deinit();
    console.log("PipeWire main loop exited, cleanup done.");
});
