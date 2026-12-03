
"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  CAMERA_VIEWS,
  CITY_OBJECTS,
  INTERSECTIONS,
  LANES,
  PLOTS,
  ROADS,
  TREES,
  type CityObject,
} from "@/lib/city-data";
import { daylightFactor } from "@/lib/simulation";
import { selectDisplay, useSim } from "@/lib/store";
import type { CitySnapshot, DistrictId } from "@/lib/types";

function hash(index: number): number {
  let x = Math.imul(index ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function pressureColor(pressure: number, enabled: boolean): string {
  if (!enabled) return "#1A3C46";
  if (pressure >= 75) return "#6B2A34";
  if (pressure >= 55) return "#6E5520";
  return "#1A4A54";
}

function districtPressure(
  snapshot: CitySnapshot,
  districtId: DistrictId | "city",
  key: "trafficPressure" | "energyLoad"
): number {
  if (districtId === "city") {
    return key === "trafficPressure"
      ? snapshot.trafficPressure
      : snapshot.energyLoad;
  }

  return (
    snapshot.districts.find((district) => district.id === districtId)?.[
      key
    ] ?? snapshot.trafficPressure
  );
}

export function CityScene() {
  return (
    <>
      <Atmosphere />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.08}
        minDistance={14}
        maxDistance={150}
        target={[0, 0, 0]}
      />
      <CameraRig />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.04, 0]}
        receiveShadow
        onClick={() => useSim.getState().select(null)}
      >
        <planeGeometry args={[150, 150]} />
        <meshStandardMaterial color="#0A101B" roughness={1} />
      </mesh>
      <gridHelper
        args={[120, 40, "#1C3142", "#121A28"]}
        position={[0, 0, 0]}
      />
      <DistrictPlates />
      <Roads />
      <Structures />
      <TreeField />
      <Signals />
      <Vehicles />
      <Rain />
      <Labels />
    </>
  );
}

function Atmosphere() {
  const rain = useSim((state) => state.variables.rainIntensity);
  const weather = useSim((state) => state.settings.showWeather);
  const minutes = useSim((state) => selectDisplay(state).totalMinutes);
  const day = daylightFactor(minutes);
  const wet = weather ? rain / 100 : 0;

  return (
    <>
      <color attach="background" args={["#070B14"]} />
      <fog attach="fog" args={["#070B14", 78 - wet * 28, 168 - wet * 36]} />
      <ambientLight intensity={0.22 + day * 0.28} />
      <hemisphereLight args={["#8EC9DA", "#101827", 0.32 + day * 0.3]} />
      <directionalLight
        position={[32, 42, 18]}
        intensity={0.65 + day * 0.9}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={180}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />
      <pointLight
        position={[0, 10, 0]}
        intensity={0.35}
        color="#28D7F2"
        distance={28}
      />
    </>
  );
}

function CameraRig() {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as {
    target: THREE.Vector3;
    update: () => void;
  } | null;
  const token = useSim((state) => state.cameraResetToken);

  useEffect(() => {
    const view = CAMERA_VIEWS[useSim.getState().settings.defaultView];

    camera.position.set(
      view.position[0],
      view.position[1],
      view.position[2]
    );

    controls?.target.set(
      view.target[0],
      view.target[1],
      view.target[2]
    );

    controls?.update();
  }, [camera, controls, token]);

  return null;
}

function DistrictPlates() {
  const selected = useSim((state) => state.selection?.id);

  return (
    <>
      {PLOTS.map((plot) => {
        const active = selected === plot.id;

        return (
          <mesh
            key={plot.id}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[plot.x, 0.02, plot.z]}
            receiveShadow
            onClick={(event) => {
              event.stopPropagation();

              useSim.getState().select({
                id: plot.id,
                kind: "district",
                districtId: plot.id,
              });
            }}
          >
            <planeGeometry args={[plot.width, plot.depth]} />
            <meshStandardMaterial
              color={active ? "#18283A" : "#101826"}
              emissive={plot.accent}
              emissiveIntensity={active ? 0.18 : 0.04}
              roughness={0.92}
            />
          </mesh>
        );
      })}
    </>
  );
}

function Roads() {
  const snapshot = useSim(selectDisplay);
  const showTraffic = useSim((state) => state.settings.showTraffic);

  return (
    <>
      {[...ROADS, ...INTERSECTIONS].map((road) => (
        <mesh key={road.id} position={road.position} receiveShadow>
          <boxGeometry args={road.size} />
          <meshStandardMaterial
            color={pressureColor(
              districtPressure(
                snapshot,
                road.districtId,
                "trafficPressure"
              ),
              showTraffic
            )}
            roughness={0.72}
            metalness={0.08}
          />
        </mesh>
      ))}
    </>
  );
}

function Structures() {
  const snapshot = useSim(selectDisplay);
  const selected = useSim((state) => state.selection?.id);
  const showIncidents = useSim((state) => state.settings.showIncidents);
  const incidents = useSim((state) => state.incidents);

  const liveDistricts = useMemo(() => {
    return new Set(
      incidents
        .filter((incident) => incident.status !== "resolved")
        .map((incident) => incident.districtId)
    );
  }, [incidents]);

  return (
    <>
      {CITY_OBJECTS.filter((object) => object.kind !== "park").map(
        (object) => (
          <Structure
            key={object.id}
            object={object}
            snapshot={snapshot}
            selected={selected === object.id}
            alert={
              showIncidents &&
              object.kind === "emergency" &&
              liveDistricts.has(object.districtId)
            }
          />
        )
      )}

      {CITY_OBJECTS.filter((object) => object.kind === "park").map(
        (object) => (
          <mesh
            key={object.id}
            position={object.position}
            receiveShadow
            onClick={(event) => {
              event.stopPropagation();

              useSim.getState().select({
                id: object.id,
                kind: "park",
                districtId: object.districtId,
              });
            }}
          >
            <boxGeometry args={object.size} />
            <meshStandardMaterial
              color={selected === object.id ? "#1C4A38" : "#173528"}
              roughness={1}
            />
          </mesh>
        )
      )}
    </>
  );
}

function Structure({
  object,
  snapshot,
  selected,
  alert,
}: {
  object: CityObject;
  snapshot: CitySnapshot;
  selected: boolean;
  alert: boolean;
}) {
  const energy =
    districtPressure(snapshot, object.districtId, "energyLoad") / 100;
  const night = 1 - daylightFactor(snapshot.totalMinutes);
  const emergency = object.kind === "emergency";

  const color = emergency
    ? "#1A120F"
    : object.kind === "hospital"
      ? "#243246"
      : object.kind === "fireStation"
        ? "#2A1A1E"
        : "#1C2838";

  return (
    <mesh
      position={object.position}
      castShadow={!emergency}
      receiveShadow
      onClick={(event) => {
        event.stopPropagation();

        useSim.getState().select({
          id: object.id,
          kind: object.kind === "park" ? "building" : object.kind,
          districtId: object.districtId,
        });
      }}
    >
      <boxGeometry args={object.size} />
      <meshStandardMaterial
        color={selected ? "#163844" : color}
        emissive={
          alert ? "#FF5263" : selected ? "#28D7F2" : object.accent
        }
        emissiveIntensity={
          alert
            ? 0.85
            : selected
              ? 0.45
              : emergency
                ? 0.35
                : 0.05 + energy * (0.08 + night * 0.28)
        }
        metalness={emergency ? 0.2 : 0.46}
        roughness={emergency ? 0.35 : 0.42}
      />
    </mesh>
  );
}

function Labels() {
  const show = useSim((state) => state.settings.showLabels);

  if (!show) return null;

  return (
    <>
      {PLOTS.map((plot) => (
        <Html
          key={plot.id}
          position={[plot.x, 20, plot.z]}
          center
          distanceFactor={70}
          style={{ pointerEvents: "none" }}
        >
          <div className="select-none whitespace-nowrap rounded-full border border-white/10 bg-[#070B14]/80 px-2 py-1 text-[10px] tracking-[0.16em] text-[#D7F7FF] uppercase">
            {plot.name}
          </div>
        </Html>
      ))}
    </>
  );
}

function Signals() {
  const snapshot = useSim(selectDisplay);
  const showTraffic = useSim((state) => state.settings.showTraffic);
  const color = pressureColor(snapshot.trafficPressure, showTraffic);

  const points: [number, number, number][] = [
    [-15.6, 1.3, -15.6],
    [15.6, 1.3, -15.6],
    [-15.6, 1.3, 15.6],
    [15.6, 1.3, 15.6],
  ];

  return (
    <>
      {points.map((position) => (
        <mesh key={position.join(",")} position={position}>
          <cylinderGeometry args={[0.08, 0.08, 2.4, 8]} />
          <meshStandardMaterial
            color="#101820"
            emissive={color}
            emissiveIntensity={showTraffic ? 0.9 : 0.15}
          />
        </mesh>
      ))}
    </>
  );
}

function TreeField() {
  const geometry = useMemo(
    () => new THREE.ConeGeometry(0.42, 1.7, 5),
    []
  );

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1C6A45",
        roughness: 0.85,
      }),
    []
  );

  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();

    TREES.forEach((tree, index) => {
      dummy.position.set(
        tree.position[0],
        tree.scale * 0.85,
        tree.position[2]
      );

      dummy.scale.setScalar(tree.scale);
      dummy.rotation.y = hash(index + 3) * Math.PI;
      dummy.updateMatrix();

      mesh.setMatrixAt(index, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, TREES.length]}
    />
  );
}

function Vehicles() {
  const group = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    placeVehicles(group.current, 0);
  }, []);

  useFrame((_, delta) => {
    const state = useSim.getState();
    const root = group.current;

    if (!root) return;

    const visible =
      state.settings.showVehicles &&
      state.settings.showTraffic &&
      !state.settings.reducedMotion;

    root.visible = visible;

    if (
      !visible ||
      state.status !== "running" ||
      state.reviewIndex != null
    ) {
      return;
    }

    const flow = selectDisplay(state).trafficFlow / 100;
    const pace = delta * (0.015 + flow * 0.05) * state.speed;

    root.children.forEach((child, index) => {
      const phase =
        ((child.userData.phase as number) + pace) % 1;

      child.userData.phase = phase;
      placeVehicle(child, index, phase);
    });
  });

  return (
    <group ref={group}>
      {Array.from({ length: 8 }, (_, index) => (
        <mesh
          key={index}
          userData={{ phase: (index * 0.17) % 1 }}
          castShadow
        >
          <boxGeometry args={[0.95, 0.28, 0.42]} />
          <meshStandardMaterial
            color="#D5E2EF"
            emissive="#28D7F2"
            emissiveIntensity={0.2}
            metalness={0.4}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

function placeVehicles(group: THREE.Group | null, extra: number) {
  if (!group) return;

  group.children.forEach((child, index) => {
    const phase =
      (((child.userData.phase as number) ?? 0) + extra) % 1;

    placeVehicle(child, index, phase);
  });
}

function placeVehicle(
  child: THREE.Object3D,
  index: number,
  phase: number
) {
  const lane = LANES[index % LANES.length];

  child.position.set(
    lane.from[0] + (lane.to[0] - lane.from[0]) * phase,
    lane.from[1],
    lane.from[2] + (lane.to[2] - lane.from[2]) * phase
  );

  child.lookAt(lane.to[0], lane.from[1], lane.to[2]);
}

function Rain() {
  const count = 320;

  const positions = useMemo(() => {
    const array = new Float32Array(count * 3);

    for (let index = 0; index < count; index += 1) {
      array[index * 3] = (hash(index + 1) - 0.5) * 86;
      array[index * 3 + 1] = hash(index + 8) * 38;
      array[index * 3 + 2] = (hash(index + 19) - 0.5) * 86;
    }

    return array;
  }, []);

  const ref = useRef<THREE.Points>(null);

  useFrame((_, delta) => {
    const points = ref.current;
    if (!points) return;

    const state = useSim.getState();
    const rain = state.variables.rainIntensity;

    const visible =
      state.settings.showWeather &&
      rain > 12 &&
      !state.settings.reducedMotion;

    points.visible = visible;

    if (!visible || state.status !== "running") return;

    const attribute = points.geometry.getAttribute("position");
    const array = attribute.array as Float32Array;

    const fall =
      delta *
      (4 + rain / 12) *
      (state.reviewIndex == null ? state.speed : 0);

    for (let index = 0; index < count; index += 1) {
      const y = array[index * 3 + 1] - fall;
      array[index * 3 + 1] = y < 0 ? 38 : y;
    }

    attribute.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#9ADCEB"
        size={0.08}
        transparent
        opacity={0.55}
        depthWrite={false}
      />
    </points>
  );
}
