import * as THREE from "three"
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { reversePainterSortStable, Container, Input } from "@pmndrs/uikit";

(async () => {
    /* Ensure/wait for DOMContentLoaded */

    await new Promise((resolve) => {
        if (["interactive", "complete"].includes(document.readyState)) resolve();
        else window.addEventListener("DOMContentLoaded", resolve, { once: true });
    });

    /* Get canvas */

    const canvas = document.querySelector("#threejs-canvas");
    
    /* Scene and renderer */

    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });

    /* Lights */

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    const dirLight = new THREE.DirectionalLight(0xffffff, 2.5);

    /* Materials */

    const markerDefaultMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false });
    const markerHoverMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 1.0, depthTest: false, depthWrite: false });
    const markerActiveMaterial = new THREE.MeshBasicMaterial({ color: 0x32cd32, transparent: true, opacity: 1.0, depthTest: false, depthWrite: false });
    const markerActiveHoverMaterial = new THREE.MeshBasicMaterial({ color: 0x32cd32, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false });

    /* Timer */

    const timer = new THREE.Timer();

    /* Camera and controls */

    const camera = new THREE.PerspectiveCamera(90, window.innerWidth / window.innerHeight, 0.1, 10000);
    const controls = new OrbitControls(camera, renderer.domElement);

    /* Setup window resizing */

    function updateSize() {
        renderer.setSize(window.innerWidth, window.innerHeight)
        renderer.setPixelRatio(window.devicePixelRatio)
        camera.aspect = window.innerWidth / window.innerHeight
        camera.updateProjectionMatrix()
    }

    /* Objects and loaders */

    const objects = new Map();
    const objLoader = new OBJLoader();
    const createMarker = (x, y, z, radius) => {
        const geometry = new THREE.SphereGeometry(radius, 32, 16);
        const object = new THREE.Mesh(geometry, markerDefaultMaterial);

        object.material = markerDefaultMaterial;
        object.position.set(x, y, z);
        object.userData = { hover: false, active: false };

        return object;
    };

    /* Check marker hits */

    function getHit(event, objects) {
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let hit = undefined;

        // Create ray

        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);

        // Check collisions
        const intersects = raycaster.intersectObjects(scene.children, true);

        for (let i = 0; i < intersects.length; i++) {
            if (objects.includes(intersects[i].object)) {
                hit = intersects[i];
                break;
            }
        }

        return hit;
    }

    function onMouseMove(event) {
        const markers = [...objects.entries().filter((kv) => kv[0].startsWith("marker")).map((kv) => kv[1])];
        const hit = getHit(event, markers);
        
        markers.forEach((marker) => marker.userData.hover = false);
        if (hit !== undefined) {
            hit.object.userData.hover = true;
            document.body.style.cursor = "pointer";
        } else {
            document.body.style.cursor = "default";
        }
    }

    function onMouseDown(event) {
        const markers = [...objects.entries().filter((kv) => kv[0].startsWith("marker")).map((kv) => kv[1])];
        const hit = getHit(event, markers);

        if (hit !== undefined) hit.object.userData.active = !hit.object.userData.active;
    }

    /* User interface */

    const root = new Container({
        sizeX: 4,
        sizeY: 4,

        backgroundColor: "grey",
        flexDirection: "row",
    });

    /* Initialization */

    async function initialize() {
        // Configure timer

        timer.connect(document);

        // Configure controls

        controls.enableDamping = true;
        controls.dampingFactor = 0.02;

        controls.minPolarAngle = 2 * (Math.PI) / 10;
        controls.maxPolarAngle = 8 * (Math.PI) / 10;
        controls.minAzimuthAngle = 8 * (-Math.PI / 2) / 10;
        controls.maxAzimuthAngle = 8 * (Math.PI / 2) / 10;

        // Setup scene

        camera.position.set(0, 0, 10);
        scene.background = new THREE.Color("black");
        renderer.localClippingEnabled = true;
        renderer.setTransparentSort(reversePainterSortStable)
        scene.add(controls.object);
        updateSize();

        // Configure lights

        dirLight.position.set(5, 10, 7.5);
        scene.add(ambientLight);
        scene.add(dirLight);

        // Load sailboat

        const sailboat = await objLoader.loadAsync("assets/sailboat.obj");
        objects.set("sailboat", sailboat);
        scene.add(sailboat);

        // Create wireframe
        
        sailboat.traverse((child) => {
            if (child.isMesh) {
                const edgesGeo = new THREE.EdgesGeometry(child.geometry);
                const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, linewidth: 1 });
                const wireframe = new THREE.LineSegments(edgesGeo, lineMat);

                child.material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0 });
                child.add(wireframe);
            }
        });

        // Create markers

        const marker_1 = createMarker(0, -5, 0, 0.2);
        objects.get("sailboat").add(marker_1);
        objects.set("marker_1", marker_1);

        const marker_2 = createMarker(-3, -5, 0, 0.2);
        objects.get("sailboat").add(marker_2);
        objects.set("marker_2", marker_2);

        const marker_3 = createMarker(3, -5, 0, 0.2);
        objects.get("sailboat").add(marker_3);
        objects.set("marker_3", marker_3);

        // Configure user interface

        root.position.add(objects.get("marker_2").position);
        root.position.add(new THREE.Vector3(-5, 5, 0));
        scene.add(root);

        // Start loop

        renderer.setAnimationLoop(loop);
    }

    /* Render loop */

    function loop() {
        // Time

        timer.update();
        const delta = timer.getDelta();

        // Updates

        controls.update();
        root.update();

        // Update markers materials

        const markers = [...objects.entries().filter((kv) => kv[0].startsWith("marker")).map((kv) => kv[1])];
        markers.forEach((marker) => {
            if (marker.userData.active && marker.userData.hover) marker.material = markerActiveHoverMaterial;
            else if (marker.userData.active) marker.material = markerActiveMaterial;
            else if (marker.userData.hover) marker.material = markerHoverMaterial;
            else marker.material = markerDefaultMaterial;
        });

        // Render scene

        renderer.render(scene, camera);
    }

    /* Event listeners */

    await initialize();
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("click", onMouseDown);
    window.addEventListener('resize', updateSize);
})();
