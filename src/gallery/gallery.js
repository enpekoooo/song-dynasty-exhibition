import { addEntranceFoyer, addBoundaryLine, foyerLength } from './entranceFoyer.js';
import { createArchitectureTools } from './architecture.js';
import { createConcreteTexture } from './concrete.js';
import { displayPosition, galleryLength, hallWidth } from './displayLayout.js';
import { addSideAisles, horizontalLimit } from './sideAisles.js';
import { wallMesh } from './wallSurface.js';
import { defaultCuration } from '../curation.js';
import { displayZone, galleryCapacities } from '../zones.js';
// Original Three.js scene, adapted for React lifecycle and API data.
export function mountGallery(rows, THREE, PointerLockControls, curation = defaultCuration) {
  const controller = new AbortController();
  const listen = (target, type, handler) => target.addEventListener(type, handler, { signal: controller.signal });
  let frameId = 0;
  const exhibitsData = rows.map(row => ({
    id: row.id, title: row.title || '', creator: row.creator || '',
    year: row.creationYear || '', zone: displayZone(row.zone) || '第一展間－食器',
    slot: row.slotOrder, desc: row.description || '', img: row.imagePath, img2: row.imagePath2 || ''
  }));
// 2. 定義三大展區主題配置
        const ZONES_CONFIG = [
            {
                name: "第一展間－食器",
                subtitle: "第一展間 · 食器",
                minCapacity: 8,
                introTitle: "食器｜展間介紹",
                introText: "走入宋代的餐桌，從碗、盤與盒等食器欣賞器形、釉色與裝飾。細看器物的線條與質地，感受日常飲食中的工藝之美。",
                accentHex: "#e5c585",
                frameHex: 0xb8924a,
                carpetHex: "#785347",
                carpetBorderHex: "#c8a464",
                wallBaseHex: "#dedbd4",
                trimHex: "#2c2623",
                lightColor: 0xfff3dc
            },
            {
                name: "第二展間－酒器",
                subtitle: "第二展間 · 酒器",
                minCapacity: 20,
                introTitle: "酒器｜展間介紹",
                introText: "酒器映照宋人的宴飲與雅集。從注壺到酒盞，觀察盛酒、注酒與飲酒器具的形制，體會材質與造型之間的巧思。",
                accentHex: "#a9c9ad",
                frameHex: 0x8c734b,
                carpetHex: "#435e53",
                carpetBorderHex: "#a5b8a0",
                wallBaseHex: "#d8dcd6",
                trimHex: "#141d1a",
                lightColor: 0xf4fbf7
            },
            {
                name: "第三展間－茶器",
                subtitle: "第三展間 · 茶器",
                minCapacity: 20,
                introTitle: "茶器｜展間介紹",
                introText: "宋代飲茶風尚深刻影響茶具的發展。欣賞茶盞、茶壺等器物的釉色與輪廓，探索茶事中的審美與生活文化。",
                accentHex: "#b3c9c0",
                frameHex: 0x27272a,
                carpetHex: "#506760",
                carpetBorderHex: "#c4b593",
                wallBaseHex: "#d9dee1",
                trimHex: "#1e242b",
                lightColor: 0xf0f7ff
            }
        ];

        ZONES_CONFIG.forEach((zone, index) => {
            zone.introTitle = curation.columns[index].title;
            zone.introText = curation.columns[index].text;
        });
        const groupedExhibits = ZONES_CONFIG.map(z =>
            exhibitsData.filter(item => item.zone === z.name)
        );
        const otherExhibits = exhibitsData.filter(item => !ZONES_CONFIG.some(z => z.name === item.zone));
        groupedExhibits[0].push(...otherExhibits);

        document.getElementById('exhibitCountDisplay').innerText = exhibitsData.length;
        // 3. 初始化 Three.js 場景
        const scene = new THREE.Scene();
        const concreteWallTexture = createConcreteTexture(THREE);
        const arch = createArchitectureTools(THREE);
        const obstacles = [];
        const occluders = [];
        scene.background = new THREE.Color(0xd8d5ce);
        scene.fog = new THREE.FogExp2(0xd8d5ce, 0.0012);

        const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        document.getElementById('canvas-container').appendChild(renderer.domElement);

        const hemiLight = new THREE.HemisphereLight(0xfff8ee, 0xc3b9a9, 1.12);
        scene.add(hemiLight);
        const daylight = new THREE.DirectionalLight(0xfff4e5, .65);
        daylight.position.set(4, 12, 6); scene.add(daylight);

        function makeColorTexture(canvas) {
            const texture = new THREE.CanvasTexture(canvas);
            texture.encoding = THREE.sRGBEncoding;
            return texture;
        }

        // 4. 程式化生成高級建築紋理
        function createWoodFloorTexture() {
            const canvas = document.createElement('canvas');
            canvas.width = 512;
            canvas.height = 512;
            const ctx = canvas.getContext('2d');

            const shades = ['#b99a72', '#c5a77e', '#b7956d', '#c1a17a', '#cbb18b'];
            for (let col = 0; col < 8; col++) {
                for (let row = -1; row < 3; row++) {
                    const x = col * 64, y = row * 256 + (col % 2) * 128;
                    ctx.fillStyle = shades[(col * 3 + row + 5) % shades.length];
                    ctx.fillRect(x, y, 64, 256);
                    ctx.strokeStyle = 'rgba(74,49,27,.16)';
                    ctx.strokeRect(x, y, 64, 256);
                    for (let line = 0; line < 28; line++) {
                        const lx = x + ((line * 17 + col * 7) % 62);
                        ctx.strokeStyle = 'rgba(88,56,30,.08)';
                        ctx.beginPath(); ctx.moveTo(lx, y);
                        ctx.bezierCurveTo(lx + 3, y + 80, lx - 3, y + 170, lx, y + 256); ctx.stroke();
                    }
                }
            }
            const tex = makeColorTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            return tex;
        }

        function createPlasterWallTexture(baseHex) {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = baseHex;
            ctx.fillRect(0, 0, 256, 256);

            for (let i = 0; i < 1800; i++) {
                ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)';
                ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
            }
            const tex = makeColorTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            return tex;
        }

        // 5. 建構三大高定展室
        const wallHeight = 6.2; // 略微挑高天花板，讓大型立軸直式畫作也有充裕呼吸感

        const textureLoader = new THREE.TextureLoader();
        const interactiveMeshes = [];
        const teleportPoints = [];
        const zoneBounds = [];

        let currentZ = 6;
        let globalExhibitIndex = 0;

        // Open entrance and continuous circulation between the three galleries.

        function createMuseumArtwork(item, zoneCfg, slotNumber, shadowDepth) {
            const group = new THREE.Group();
            const boardMat = new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: .91 });
            const panel = new THREE.Mesh(arch.rounded(1, 1, .12, .025), boardMat);
            group.add(panel);
            const shadow = arch.wallShadow();
            shadow.position.z = -shadowDepth + .006; group.add(shadow);
            occluders.push(panel);
            const image = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
                new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }));
            image.userData = { isIntroBoard: false, exhibit: item };
            image.position.z = .063; group.add(image); interactiveMeshes.push(image);

            const labelCanvas = document.createElement('canvas');
            labelCanvas.width = 768; labelCanvas.height = 112;
            const ctx = labelCanvas.getContext('2d');
            ctx.fillStyle = '#f1eee6'; ctx.fillRect(0, 0, 768, 112);
            ctx.fillStyle = '#302e2a'; ctx.font = '600 32px "Noto Serif TC", serif';
            ctx.fillText(String(slotNumber).padStart(2, '0') + '   ' + item.title, 12, 44, 740);
            ctx.fillStyle = '#645f56'; ctx.font = '23px sans-serif';
            ctx.fillText([item.creator, item.year].filter(Boolean).join('  ·  '), 12, 83, 740);
            const label = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
                new THREE.MeshBasicMaterial({ map: makeColorTexture(labelCanvas), toneMapped: false }));
            label.position.z = .064; group.add(label);

            const wireGeo = new THREE.CylinderGeometry(.009, .009, 1, 8);
            const wires = [-1, 1].map(() => {
                const wire = new THREE.Mesh(wireGeo, arch.metal); group.add(wire); return wire;
            });
            const clipGeo = new THREE.BoxGeometry(.055, .10, .065);
            const clips = [-1, 1].map(() => {
                const clip = new THREE.Mesh(clipGeo, arch.metal); group.add(clip); return clip;
            });
            function layout(w, h) {
                const bw = Math.max(1.35, w + .52), bh = h + .88;
                panel.scale.set(bw, bh, 1);
                shadow.scale.set(bw * 1.22, bh * 1.22, 1);
                image.scale.set(w, h, 1); image.position.y = .18;
                label.scale.set(Math.min(bw - .22, 2.2), .29, 1);
                label.position.y = -bh / 2 + .21;
                const top = bh / 2, ceiling = wallHeight - .12 - 2.55;
                wires.forEach((wire, i) => {
                    const x = (i ? 1 : -1) * bw * .34;
                    wire.position.set(x, (top + ceiling) / 2, 0);
                    wire.scale.y = Math.max(.01, ceiling - top);
                    clips[i].position.set(x, top, 0);
                });
            }
            layout(2.6, 1.9);
            textureLoader.load(item.img, texture => {
                texture.encoding = THREE.sRGBEncoding;
                texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
                image.material.map = texture; image.material.needsUpdate = true;
                const aspect = (texture.image.width || 800) / (texture.image.height || 600);
                const w = Math.min(3.1, 2.55 * aspect);
                layout(w, w / aspect);
            });
            return group;
        }

        // 依序建立三大高定展室
        ZONES_CONFIG.forEach((zoneCfg, zIdx) => {
            const itemsInZone = groupedExhibits[zIdx];

            const maxRequestedSlot = itemsInZone.reduce((max, item) => Math.max(max, item.slot || 1), 0);
            const totalSlots = Math.max(galleryCapacities[zIdx], itemsInZone.length, maxRequestedSlot);
            const slotArray = new Array(totalSlots).fill(null);

            const unslottedItems = [];
            itemsInZone.forEach(item => {
                if (item.slot && item.slot >= 1) {
                    let targetIdx = item.slot - 1;
                    while (targetIdx < slotArray.length && slotArray[targetIdx] !== null) {
                        targetIdx++;
                    }
                    if (targetIdx >= slotArray.length) {
                        slotArray.push(item);
                    } else {
                        slotArray[targetIdx] = item;
                    }
                } else {
                    unslottedItems.push(item);
                }
            });

            unslottedItems.forEach(item => {
                let emptyIdx = slotArray.indexOf(null);
                if (emptyIdx === -1) {
                    slotArray.push(item);
                } else {
                    slotArray[emptyIdx] = item;
                }
            });

            const finalSlotsCount = slotArray.length;
            const roomLength = galleryLength(zIdx, finalSlotsCount);
            const roomStartZ = currentZ;
            const roomEndZ = currentZ - roomLength;
            const roomCenterZ = (roomStartZ + roomEndZ) / 2;

            zoneBounds.push({
                index: zIdx,
                name: zoneCfg.name,
                startZ: roomStartZ,
                endZ: roomEndZ,
                entryZ: zIdx === 0 ? roomStartZ + foyerLength - 2 : roomStartZ - 1.0
            });

            // 1. 拋光大理石地板
            const floorTex = createWoodFloorTexture();
            floorTex.repeat.set(4, Math.ceil(roomLength / 3.5));
            const floorMaterial = new THREE.MeshStandardMaterial({ map: floorTex, ...arch.surfaceMaps(floorTex, 2.5), normalScale: new THREE.Vector2(.35, .35), roughness: .72, metalness: 0 });
            const floor = new THREE.Mesh(
                new THREE.PlaneGeometry(hallWidth, roomLength),
                floorMaterial
            );
            floor.rotation.x = -Math.PI / 2;
            floor.position.set(0, 0, roomCenterZ);
            scene.add(floor);

            // Stepped concrete ceiling with recessed side channels.
            const concreteTexture = createPlasterWallTexture('#b4b2ad');
            concreteTexture.repeat.set(3, Math.ceil(roomLength / 5));
            const concrete = new THREE.MeshStandardMaterial({ map: concreteTexture,
                ...arch.surfaceMaps(concreteTexture, 2), normalScale: new THREE.Vector2(.2, .2), roughness: .98 });
            const recess = new THREE.MeshStandardMaterial({ color: 0x85847f, roughness: .95 });
            const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, roomLength), recess);
            ceiling.rotation.x = Math.PI / 2;
            ceiling.position.set(0, wallHeight + .35, roomCenterZ); scene.add(ceiling);
            const bayLength = 10.8, bayPitch = 12.4;
            for (let bayStart = roomStartZ; bayStart > roomEndZ; bayStart -= bayPitch) {
                const length = Math.min(bayLength, bayStart - roomEndZ);
                const centerCeiling = new THREE.Mesh(arch.rounded(7.4, .22, length, .04), concrete);
                centerCeiling.position.set(0, wallHeight + .13, bayStart - length / 2); scene.add(centerCeiling);
            }
            const stripMat = new THREE.MeshStandardMaterial({ color: 0xe0dcd3, roughness: .85 });
            for (const side of [-1, 1]) {
                const soffit = new THREE.Mesh(arch.rounded(2.05, .24, roomLength, .035), stripMat);
                soffit.position.set(side * 5.96, wallHeight + .02, roomCenterZ); scene.add(soffit);
            }
            const fixtureMat = new THREE.MeshStandardMaterial({ color: 0x333638, roughness: .45, metalness: .6 });
            const glow = new THREE.MeshBasicMaterial({ color: 0xffebce, toneMapped: false });
            const ringGeo = new THREE.CylinderGeometry(.115, .115, .035, 16);
            const lampGeo = new THREE.CircleGeometry(.084, 16);
            for (let z = roomStartZ - 2; z > roomEndZ + 1; z -= 3.1) {
                for (const side of [-1, 1]) {
                    const ring = new THREE.Mesh(ringGeo, fixtureMat);
                    ring.position.set(side * 5.8, wallHeight - .12, z); scene.add(ring);
                    const lamp = new THREE.Mesh(lampGeo, glow);
                    lamp.rotation.x = Math.PI / 2;
                    lamp.position.set(side * 5.8, wallHeight - .14, z); scene.add(lamp);
                }
            }

            // 4. 微肌理藝術展牆 + 建築踢腳板與頂部線板
            const wallTex = concreteWallTexture.clone();
            wallTex.needsUpdate = true;
            wallTex.repeat.set(1, 1);
            const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, ...arch.surfaceMaps(wallTex, 2), normalScale: new THREE.Vector2(.25, .25), roughness: .98 });

            if (zIdx === 0) {
                for (const side of [-1, 1]) {
                    const wall = wallMesh(THREE, new THREE.BoxGeometry(.3, wallHeight + .35, roomLength),
                        wallMat, side * hallWidth / 2, (wallHeight + .35) / 2, roomCenterZ);
                    scene.add(wall);
                    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(.54, .12, roomLength), stripMat);
                    baseboard.position.set(side * hallWidth / 2, .06, roomCenterZ); scene.add(baseboard);
                }
            } else {
                addSideAisles(THREE, arch, scene, zoneBounds[zIdx],
                    { wall: wallMat, floor: floorMaterial, concrete, recess, trim: stripMat }, obstacles, occluders);
            }

            if (zIdx === 0) {
                addEntranceFoyer(THREE, arch, scene, roomStartZ, wallHeight + .35,
                    { wall: wallMat, floor: floorMaterial, ceiling: recess, trim: stripMat, roomLength },
                    curation, interactiveMeshes, obstacles, occluders);
            }
            addBoundaryLine(THREE, scene, roomStartZ);

            // Freestanding introduction column, with room for circulation on both sides.
            const columnZ = roomCenterZ;
            const column = arch.column(zoneCfg, zIdx, columnZ, wallHeight - .1);
            scene.add(column.group); interactiveMeshes.push(...column.interactive);
            const columnBody = column.group.children[0];
            occluders.push(columnBody);
            obstacles.push({ x: 0, z: columnZ, hx: 1.95, hz: 1.95 });
            const columnLight = new THREE.PointLight(0xffefd8, 1.25, 13);
            columnLight.position.set(0, wallHeight - .45, columnZ + 2.5); scene.add(columnLight);
            for (const side of [-1, 1]) {
                const light = new THREE.SpotLight(0xfff1dc, .8, 18, Math.PI / 3, .85);
                light.position.set(side * 5.2, wallHeight - .3, roomCenterZ);
                light.target.position.set(side * 6.7, 2.7, roomCenterZ);
                scene.add(light, light.target);
            }
            const benchX = 0, benchZ = roomEndZ + 3.2;
            scene.add(arch.bench(benchX, benchZ));
            obstacles.push({ x: benchX, z: benchZ, hx: .95, hz: 1.2 });

            // 6. 依 slotArray 對號入座懸掛「自動比例訂製畫框」或預留空畫框
            for (let slotIdx = 0; slotIdx < finalSlotsCount; slotIdx++) {
                const position = displayPosition(slotIdx, zIdx);
                const { x: xPos, rotation: rotY, wallX, offset } = position;
                const zPos = roomStartZ - offset;
                const normalX = Math.sin(rotY);
                const shadowDepth = Math.abs(xPos - wallX);
                obstacles.push({ x: xPos, z: zPos, hx: .48, hz: 1.95 });
                const wash = arch.wallWash();
                wash.position.set(wallX + normalX * .006, 4.0, zPos);
                wash.rotation.y = rotY; scene.add(wash);

                const item = slotArray[slotIdx];
                if (item !== null) {
                    const artGroup = createMuseumArtwork(item, zoneCfg, slotIdx + 1, shadowDepth);
                    artGroup.position.set(xPos, 2.55, zPos);
                    artGroup.rotation.y = rotY;
                    scene.add(artGroup);

                    teleportPoints.push({
                        globalIndex: globalExhibitIndex++,
                        slotNumber: slotIdx + 1,
                        item: item,
                        camX: xPos + normalX * 2.4,
                        camZ: zPos,
                        lookX: xPos,
                        lookZ: zPos
                    });
                } else {
                    const panel = arch.reservedPanel(wallHeight - .12 - 2.55, shadowDepth);
                    occluders.push(panel.children[0]);
                    panel.position.set(xPos, 2.55, zPos); panel.rotation.y = rotY; scene.add(panel);
                }
            }

            if (zIdx === ZONES_CONFIG.length - 1) {
                const finalWall = wallMesh(THREE, new THREE.BoxGeometry(hallWidth, wallHeight + .4, .5),
                    wallMat, 0, wallHeight / 2, roomEndZ);
                scene.add(finalWall); occluders.push(finalWall);
            }

            currentZ = roomEndZ;
        });

        const totalMinZ = currentZ + 1.2;
        camera.position.set(0, 1.7, zoneBounds[0].entryZ);
        camera.lookAt(-6.8, 3.1, zoneBounds[0].startZ + 7);

        // 7. 第一人稱控制器
        const controls = new PointerLockControls(camera, document.body);
        const blocker = document.getElementById('blocker');
        const crosshair = document.getElementById('crosshair');



        controls.addEventListener('lock', () => {
            blocker.classList.add('hidden');
            crosshair.classList.remove('hidden');
        });

        controls.addEventListener('unlock', () => {
            if (document.getElementById('detailModal').classList.contains('hidden')) {
                blocker.classList.remove('hidden');
            }
            crosshair.classList.add('hidden');
        });
        listen(document, 'pointerlockerror', () => {
            blocker.classList.remove('hidden');
            crosshair.classList.add('hidden');
        });

        const moveState = { forward: false, backward: false, left: false, right: false };
        listen(document, 'keydown', (e) => {
            switch (e.code) {
                case 'KeyW': case 'ArrowUp': moveState.forward = true; break;
                case 'KeyS': case 'ArrowDown': moveState.backward = true; break;
                case 'KeyA': case 'ArrowLeft': moveState.left = true; break;
                case 'KeyD': case 'ArrowRight': moveState.right = true; break;
            }
        });
        listen(document, 'keyup', (e) => {
            switch (e.code) {
                case 'KeyW': case 'ArrowUp': moveState.forward = false; break;
                case 'KeyS': case 'ArrowDown': moveState.backward = false; break;
                case 'KeyA': case 'ArrowLeft': moveState.left = false; break;
                case 'KeyD': case 'ArrowRight': moveState.right = false; break;
            }
        });

        // 8. 點擊畫作或說明牆檢視詳情
        const raycaster = new THREE.Raycaster();
        let targetedObject = null;
        let resumeGallery = false;

        listen(document, 'mousedown', (e) => {
            if (controls.isLocked && e.button === 0 && targetedObject) {
                openDetailModal(targetedObject);
            }
        });

        function openDetailModal(userData) {
            resumeGallery = controls.isLocked;
            blocker.classList.add('hidden');
            const item = userData.exhibit;
            document.dispatchEvent(new Event('gallery-detail-open'));

            document.getElementById('modalTitle').innerText = item.title;
            document.getElementById('modalMeta').innerText = [item.creator, item.year].filter(Boolean).join(' ｜ ');
            document.getElementById('modalZone').innerText = item.zone;
            document.getElementById('modalDesc').innerText = item.desc;

            const imgContainer = document.getElementById('modalImgContainer');
            const textContainer = document.getElementById('modalTextContainer');
            if (userData.isIntroBoard) {
                imgContainer.classList.add('hidden');
                textContainer.classList.add('md:col-span-2');
            } else {
                imgContainer.classList.remove('hidden');
                textContainer.classList.remove('md:col-span-2');
                const modalImg = document.getElementById('modalImg');
                modalImg.alt = item.title || '展品影像';
                modalImg.src = item.img;
                const choices = document.getElementById('photoChoices');
                choices.hidden = !item.img2;
                choices.querySelectorAll('button').forEach((button, index) => {
                    button.setAttribute('aria-pressed', String(index === 0));
                    button.onclick = () => {
                        modalImg.src = index === 0 ? item.img : item.img2;
                        choices.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
                        document.dispatchEvent(new Event('gallery-photo-change'));
                    };
                });
            }

            const modal = document.getElementById('detailModal');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            if (resumeGallery) controls.unlock();
        }

        function closeDetailModal() {
            const modal = document.getElementById('detailModal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            if (resumeGallery) controls.lock();
            else blocker.classList.remove('hidden');
        }

        function teleportTo(globalIndex) {
            const pt = teleportPoints[globalIndex];
            camera.position.set(pt.camX, 1.7, pt.camZ);
            camera.lookAt(pt.lookX, 2.15, pt.lookZ);
            controls.lock();
        }

        function teleportToZone(zoneIndex) {
            const zb = zoneBounds[zoneIndex];
            camera.position.set(0, 1.7, zb.entryZ);
            if (zoneIndex === 0) camera.lookAt(-6.8, 3.1, zb.startZ + 7);
            else camera.lookAt(0, 2.7, (zb.startZ + zb.endZ) / 2);
            controls.lock();
        }



        // 10. 動畫與碰撞主迴圈
        let prevTime = performance.now();
        const velocity = new THREE.Vector3();
        const direction = new THREE.Vector3();
        const zoneBadgeEl = document.getElementById('currentZoneBadge');

        function animate() {
            frameId = requestAnimationFrame(animate);

            const time = performance.now();
            const delta = (time - prevTime) / 1000;

            if (controls.isLocked) {
                const oldX = camera.position.x;
                const oldZ = camera.position.z;

                velocity.x -= velocity.x * 10.0 * delta;
                velocity.z -= velocity.z * 10.0 * delta;

                direction.z = Number(moveState.forward) - Number(moveState.backward);
                direction.x = Number(moveState.right) - Number(moveState.left);
                direction.normalize();

                const speed = 38.0;
                if (moveState.forward || moveState.backward) velocity.z -= direction.z * speed * delta;
                if (moveState.left || moveState.right) velocity.x -= direction.x * speed * delta;

                controls.moveRight(-velocity.x * delta);
                controls.moveForward(-velocity.z * delta);

                camera.position.z = Math.max(totalMinZ, Math.min(zoneBounds[0].startZ + foyerLength - .4, camera.position.z));
                const maxX = horizontalLimit(camera.position.z, zoneBounds);
                if (Math.abs(camera.position.x) > maxX) {
                    if (Math.abs(oldX) > maxX) camera.position.z = oldZ;
                    else camera.position.x = Math.sign(camera.position.x) * maxX;
                }
                for (const o of obstacles) {
                    if (Math.abs(camera.position.x - o.x) < o.hx && Math.abs(camera.position.z - o.z) < o.hz) {
                        camera.position.x = oldX; camera.position.z = oldZ;
                    }
                }

                for (const zb of zoneBounds) {
                    if (camera.position.z <= (zb.index === 0 ? zb.startZ + foyerLength : zb.startZ) && camera.position.z >= zb.endZ) {
                        if (zoneBadgeEl.innerText !== zb.name) {
                            zoneBadgeEl.innerText = zb.name;
                        }
                        break;
                    }
                }

                raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
                const hits = raycaster.intersectObjects(interactiveMeshes);
                const blockers = raycaster.intersectObjects(occluders);
                const intersects = blockers.length && hits.length && blockers[0].distance < hits[0].distance ? [] : hits;
                const hintEl = document.getElementById('hoverHint');

                if (intersects.length > 0 && intersects[0].distance < 8.5) {
                    targetedObject = intersects[0].object.userData;
                    crosshair.classList.add('hover-target');
                    document.getElementById('hoverTitle').innerText = targetedObject.exhibit.title;
                    hintEl.classList.remove('hidden');
                } else {
                    targetedObject = null;
                    crosshair.classList.remove('hover-target');
                    hintEl.classList.add('hidden');
                }
            }

            prevTime = time;
            renderer.render(scene, camera);
        }

        listen(window, 'resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        animate();

  return {
    teleportToZone, closeDetailModal,
    teleportToExhibit(id) {
      const point = teleportPoints.find(p => p.item.id === id);
      if (point) teleportTo(point.globalIndex);
    },
    openExhibitDetail(id) {
      const point = teleportPoints.find(p => p.item.id === id);
      if (point) openDetailModal({ isIntroBoard: false, exhibit: point.item });
    },
    dispose() {
      controller.abort();
      cancelAnimationFrame(frameId);
      if (controls.isLocked) controls.unlock();
      controls.dispose();
      const geometries = new Set(), materials = new Set(), textures = new Set();
      scene.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) for (const mat of Array.isArray(object.material) ? object.material : [object.material]) {
          materials.add(mat);
          for (const value of Object.values(mat)) if (value && value.isTexture) textures.add(value);
        }
      });
      textures.forEach(texture => texture.dispose());
      materials.forEach(material => material.dispose());
      geometries.forEach(geometry => geometry.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
