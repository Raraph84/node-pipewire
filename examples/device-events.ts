import { Pipewire, PipewireDevice, PipewireNode, spa_param_route, spa_param_type, spa_prop } from "../src/index.js";

const pipewire = new Pipewire();

pipewire.on("objectAdded", (obj) => {
    if (!(obj instanceof PipewireDevice)) return;
    console.log(`Device added: id: ${obj.id} name: ${obj.props["device.name"]}`);

    obj.on("deviceInfo", (info) => {
        console.log(`Device info for id ${obj.id}: ${info.changes.join(", ")}`);
        // ALSA sometimes does not emit a param event even with subscribeParams
        if (info.changes.includes("PARAMS")) obj.enumParams(spa_param_type.SPA_PARAM_Route);
    });
    obj.on("deviceParam", (param) => {
        console.log(`Device param for id ${obj.id}: ${spa_param_type[param.type]}`);

        if (param.type === spa_param_type.SPA_PARAM_Route) {
            const device = param.value.contents![spa_param_route.SPA_PARAM_ROUTE_device];
            const mute =
                param.value.contents![spa_param_route.SPA_PARAM_ROUTE_props]!.contents![spa_prop.SPA_PROP_mute];
            console.log(` Mute: ${mute!.value} device: ${device!.value}`);
        }
    });

    setImmediate(() => {
        obj.attachListener();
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
