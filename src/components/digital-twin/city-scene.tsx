
"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Stars,
  ContactShadows,
} from "@react-three/drei";
import { useCityStore } from "@/store/use-city-store";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const DISTRICT_COLORS: Record<string, string> = {
  central: "#5486ad",
  financial: "#d5a34f",
  residential: "#d47b55",
  industrial: "#8295a8",
  innovation: "#36b8c9",
};

const FALLBACK_DISTRICT_COLORS = [
  "#5486ad",
  "#d5a34f",
  "#d47b55",
  "#8295a8",
  "#36b8c9",
];

function getDistrictColor(districtId: string, index: number) {
  const id = districtId.toLowerCase().replace(/[^a-z]/g, "");

  return (
    DISTRICT_COLORS[id] ??
    FALLBACK_DISTRICT_COLORS[index % FALLBACK_DISTRICT_COLORS.length]
  );
}

function Road({
  position,
  size,
  horizontal = true,
}: {
  position: [number, number, number];
  size: number;
  horizontal?: boolean;
}) {
  const length = size;
  const width = 2.3;

  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry
          args={horizontal ? [length, width] : [width, length]}
        />
        <meshStandardMaterial
          color="#17263a"
          roughness={0.92}
          metalness={0.12}
        />
      </mesh>

      {Array.from({ length: 9 }, (_, i) => {
        const offset = (i - 4) * (length / 9);

        return (
          <mesh
            key={i}
            position={
              horizontal
                ? [offset, 0.025, 0]
                : [0, 0.025, offset]
            }
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[1.15, 0.055]} />
            <meshBasicMaterial color="#60738b" />
          </mesh>
        );
      })}
    </group>
  );
}

function RoadNetwork() {
  return (
    <group>
      <Road position={[0, 0.11, -5.3]} size={62} />
      <Road position={[0, 0.11, 5.3]} size={62} />

      <Road
        position={[-6.5, 0.12, 0]}
        size={45}
        horizontal={false}
      />

      <Road
        position={[6.5, 0.12, 0]}
        size={45}
        horizontal={false}
      />

      {[-6.5, 6.5].map((x) =>
        [-5.3, 5.3].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.16, z]}>
            <boxGeometry args={[2.5, 0.04, 2.5]} />
            <meshStandardMaterial color="#223750" />
          </mesh>
        ))
      )}
    </group>
  );
}

function Building({
  position,
  height,
  width = 1.2,
  selected,
  onClick,
  color,
  scenarioType,
  scenarioAffected,
}: {
  position: [number, number, number];
  height: number;
  width?: number;
  selected: boolean;
  onClick: () => void;
  color: string;
  scenarioType: string | null;
  scenarioAffected: boolean;
}) {
  const isPowerOutage =
    scenarioType === "power-outage" && scenarioAffected;

  const isHeatwave =
    scenarioType === "heatwave" && scenarioAffected;

  const isHeavyRain =
    scenarioType === "heavy-rainfall" && scenarioAffected;

  const isEmergency =
    scenarioType === "emergency-response" && scenarioAffected;

  const buildingMaterialColor = new THREE.Color(color);

  if (isPowerOutage) {
    buildingMaterialColor.multiplyScalar(0.42);
  } else if (isHeatwave) {
    buildingMaterialColor.lerp(
      new THREE.Color("#ff874d"),
      0.12
    );
  } else if (isHeavyRain) {
    buildingMaterialColor.lerp(
      new THREE.Color("#376f9b"),
      0.16
    );
  } else if (isEmergency) {
    buildingMaterialColor.lerp(
      new THREE.Color("#36b895"),
      0.16
    );
  }

  const buildingColor = buildingMaterialColor.getStyle();

  const emissiveColor = selected
    ? "#ff9d4a"
    : isPowerOutage
      ? "#8b2638"
      : isHeatwave
        ? "#a84c1e"
        : isHeavyRain
          ? "#164d78"
          : isEmergency
            ? "#126b57"
            : "#081b35";

  const emissiveIntensity = selected
    ? 0.75
    : isPowerOutage
      ? 0.12
      : isHeatwave
        ? 0.22
        : isHeavyRain
          ? 0.2
          : isEmergency
            ? 0.25
            : 0.16;

  return (
    <group>
      <mesh
        position={[position[0], height / 2 + 0.12, position[2]]}
        onClick={(event) => {
          event.stopPropagation();
          onClick();
        }}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width, height, width]} />
        <meshStandardMaterial
          color={buildingColor}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          metalness={0.55}
          roughness={0.35}
        />
      </mesh>

      {selected && (
        <mesh
          position={[position[0], 0.24, position[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.65, 0.78, 32]} />
          <meshBasicMaterial
            color="#ff9d4a"
            transparent
            opacity={0.9}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

function DistrictBuildings({
  districtId,
  selected,
  onSelect,
  offset,
  scenarioType,
  scenarioAffected,
  districtColor,
}: {
  districtId: string;
  selected: boolean;
  onSelect: () => void;
  offset: [number, number, number];
  scenarioType: string | null;
  scenarioAffected: boolean;
  districtColor: string;
}) {
  const buildings = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        x: offset[0] + ((i % 4) - 1.5) * 1.8,
        z: offset[2] + (Math.floor(i / 4) - 1) * 1.8,
        height: 2 + ((i * 7 + districtId.length) % 7),
      })),
    [districtId, offset]
  );

  const baseColor = useMemo(
    () => new THREE.Color(districtColor),
    [districtColor]
  );

  const platformColor =
    scenarioType === "power-outage" && scenarioAffected
      ? "#281827"
      : scenarioType === "heatwave" && scenarioAffected
        ? "#45291f"
        : scenarioType === "emergency-response" && scenarioAffected
          ? "#123a37"
          : selected
            ? "#513b30"
            : baseColor.clone().multiplyScalar(0.18).getStyle();

  const platformEmissive =
    scenarioType === "power-outage" && scenarioAffected
      ? "#531c2c"
      : scenarioType === "heatwave" && scenarioAffected
        ? "#7c351a"
        : scenarioType === "emergency-response" && scenarioAffected
          ? "#126b57"
          : selected
            ? "#ff9d4a"
            : baseColor.clone().multiplyScalar(0.65).getStyle();

  return (
    <group>
      <mesh
        position={[offset[0], 0.08, offset[2]]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
      >
        <boxGeometry args={[8.2, 0.12, 7.5]} />
        <meshStandardMaterial
          color={platformColor}
          emissive={platformEmissive}
          emissiveIntensity={selected ? 0.65 : 0.12}
          metalness={0.4}
          roughness={0.65}
        />
      </mesh>

      {buildings.map((building, i) => {
        const buildingColor = baseColor
          .clone()
          .multiplyScalar(
            i % 3 === 0
              ? 1
              : i % 3 === 1
                ? 0.78
                : 0.58
          )
          .getStyle();

        return (
          <Building
            key={`${districtId}-${i}`}
            position={[building.x, 0, building.z]}
            height={building.height}
            selected={selected}
            onClick={onSelect}
            color={buildingColor}
            scenarioType={scenarioType}
            scenarioAffected={scenarioAffected}
          />
        );
      })}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* TRAFFIC CONFIGURATION                                                      */
/* -------------------------------------------------------------------------- */

type TrafficLaneConfiguration = {
  horizontal: boolean;
  lane: number;
  direction: 1 | -1;
  color: string;
  speed: number;
  trackLength: number;
};

const TRAFFIC_LANES: TrafficLaneConfiguration[] = [
  {
    horizontal: true,
    lane: -5.75,
    direction: 1,
    color: "#55dfff",
    speed: 0.7,
    trackLength: 56,
  },
  {
    horizontal: true,
    lane: -4.85,
    direction: -1,
    color: "#a78bfa",
    speed: 0.78,
    trackLength: 56,
  },
  {
    horizontal: true,
    lane: 4.85,
    direction: 1,
    color: "#ffbe5c",
    speed: 0.74,
    trackLength: 56,
  },
  {
    horizontal: true,
    lane: 5.75,
    direction: -1,
    color: "#55dfff",
    speed: 0.82,
    trackLength: 56,
  },
  {
    horizontal: false,
    lane: -6.95,
    direction: 1,
    color: "#ffbe5c",
    speed: 0.74,
    trackLength: 40,
  },
  {
    horizontal: false,
    lane: -6.05,
    direction: -1,
    color: "#55dfff",
    speed: 0.82,
    trackLength: 40,
  },
  {
    horizontal: false,
    lane: 6.05,
    direction: 1,
    color: "#a78bfa",
    speed: 0.76,
    trackLength: 40,
  },
  {
    horizontal: false,
    lane: 6.95,
    direction: -1,
    color: "#55dfff",
    speed: 0.8,
    trackLength: 40,
  },
];

/* -------------------------------------------------------------------------- */
/* TRAFFIC SIGNAL CONTROLLER                                                 */
/* -------------------------------------------------------------------------- */

const TRAFFIC_SIGNAL_CYCLE = 12;

const HORIZONTAL_GREEN_START = 0;
const HORIZONTAL_GREEN_END = 5.5;

const VERTICAL_GREEN_START = 6.5;
const VERTICAL_GREEN_END = 11.5;

const TRAFFIC_STOP_DISTANCE = 1.8;
const TRAFFIC_CLEAR_DISTANCE = 0.9;

function normalizeTrackPosition(
  position: number,
  trackLength: number
): number {
  return (
    ((position + trackLength / 2) % trackLength +
      trackLength) %
      trackLength -
    trackLength / 2
  );
}

function getDistanceToNextIntersection(
  position: number,
  horizontal: boolean,
  direction: 1 | -1,
  trackLength: number
): number {
  const intersections = horizontal
    ? [-6.5, 6.5]
    : [-5.3, 5.3];

  let nearestDistance = trackLength;

  intersections.forEach((intersection) => {
    const rawDistance =
      direction === 1
        ? intersection - position
        : position - intersection;

    const distance =
      ((rawDistance % trackLength) + trackLength) %
      trackLength;

    if (distance < nearestDistance) {
      nearestDistance = distance;
    }
  });

  return nearestDistance;
}

function isTrafficDirectionGreen(
  horizontal: boolean,
  phase: number
): boolean {
  if (horizontal) {
    return (
      phase >= HORIZONTAL_GREEN_START &&
      phase < HORIZONTAL_GREEN_END
    );
  }

  return (
    phase >= VERTICAL_GREEN_START &&
    phase < VERTICAL_GREEN_END
  );
}

/* -------------------------------------------------------------------------- */
/* TRAFFIC VEHICLE                                                            */
/* -------------------------------------------------------------------------- */

function TrafficVehicle({
  horizontal,
  lane,
  speed,
  color,
  paused,
  startOffset,
  direction,
  trackLength,
  signalPhaseRef,
}: {
  horizontal: boolean;
  lane: number;
  speed: number;
  color: string;
  paused: boolean;
  startOffset: number;
  direction: 1 | -1;
  trackLength: number;
  signalPhaseRef: { current: number };
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  const initialTrack = normalizeTrackPosition(
    startOffset,
    trackLength
  );

  const currentTrackRef = useRef(initialTrack);

  useFrame((_, delta) => {
    if (!meshRef.current || paused) return;

    const currentTrack = currentTrackRef.current;
    const phase = signalPhaseRef.current;

    const green = isTrafficDirectionGreen(
      horizontal,
      phase
    );

    const distanceToIntersection =
      getDistanceToNextIntersection(
        currentTrack,
        horizontal,
        direction,
        trackLength
      );

    let movement = speed * Math.min(delta, 0.05);

    if (
      !green &&
      distanceToIntersection > TRAFFIC_CLEAR_DISTANCE
    ) {
      if (
        distanceToIntersection <= TRAFFIC_STOP_DISTANCE
      ) {
        movement = 0;
      } else {
        const nextDistance =
          distanceToIntersection - movement;

        if (nextDistance < TRAFFIC_STOP_DISTANCE) {
          movement =
            distanceToIntersection - TRAFFIC_STOP_DISTANCE;
        }
      }
    }

    const nextTrack = normalizeTrackPosition(
      currentTrack + movement * direction,
      trackLength
    );

    currentTrackRef.current = nextTrack;

    if (horizontal) {
      meshRef.current.position.set(
        nextTrack,
        0.32,
        lane
      );

      meshRef.current.rotation.y = 0;
    } else {
      meshRef.current.position.set(
        lane,
        0.32,
        nextTrack
      );

      meshRef.current.rotation.y = Math.PI / 2;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={
        horizontal
          ? [initialTrack, 0.32, lane]
          : [lane, 0.32, initialTrack]
      }
      rotation={[0, horizontal ? 0 : Math.PI / 2, 0]}
      castShadow
    >
      <boxGeometry args={[0.85, 0.35, 0.42]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.25}
        metalness={0.35}
        roughness={0.45}
      />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/* TRAFFIC LAYER                                                              */
/* -------------------------------------------------------------------------- */

function TrafficLayer({
  paused,
  scenarioType,
  intensity,
}: {
  paused: boolean;
  scenarioType: string | null;
  intensity: number;
}) {
  const signalPhaseRef = useRef(0);

  const isTrafficSurge = scenarioType === "traffic-surge";

  const vehiclesPerLane = isTrafficSurge ? 6 : 5;

  const speedMultiplier = isTrafficSurge
    ? Math.max(0.65, 1 - intensity / 250)
    : 1;

  useFrame((_, delta) => {
    if (paused) return;

    signalPhaseRef.current =
      (signalPhaseRef.current +
        Math.min(delta, 0.05)) %
      TRAFFIC_SIGNAL_CYCLE;
  });

  const vehicles = useMemo(
    () =>
      TRAFFIC_LANES.flatMap((laneConfig, laneIndex) =>
        Array.from({ length: vehiclesPerLane }, (_, carIndex) => ({
          index: laneIndex * vehiclesPerLane + carIndex,
          horizontal: laneConfig.horizontal,
          lane: laneConfig.lane,
          direction: laneConfig.direction,
          color: laneConfig.color,
          speed: laneConfig.speed * speedMultiplier,
          trackLength: laneConfig.trackLength,
          startOffset:
            (carIndex * laneConfig.trackLength) / vehiclesPerLane +
            laneIndex * 2.6,
        }))
      ),
    [vehiclesPerLane, speedMultiplier]
  );

  return (
    <group>
      {vehicles.map(({ index, ...vehicle }) => (
        <TrafficVehicle
          key={index}
          {...vehicle}
          paused={paused}
          signalPhaseRef={signalPhaseRef}
        />
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* ENERGY MARKERS                                                             */
/* -------------------------------------------------------------------------- */

function EnergyMarkers({
  scenarioType,
  affectedDistrictIds,
}: {
  scenarioType: string | null;
  affectedDistrictIds: string[];
}) {
  const districts = useCityStore((s) => s.districts);

  return (
    <group>
      {districts.map((district) => {
        const affected = affectedDistrictIds.includes(district.id);

        const color =
          scenarioType === "power-outage" && affected
            ? "#ff647c"
            : scenarioType === "heatwave" && affected
              ? "#ff874d"
              : "#ffbe5c";

        const tallestBuildingHeight = Math.max(
          ...Array.from(
            { length: 12 },
            (_, i) =>
              2 + ((i * 7 + district.id.length) % 7)
          )
        );

        const markerHeight =
          tallestBuildingHeight + 0.12 + 0.42 + 1.2;

        return (
          <group
            key={district.id}
            position={[
              district.position[0],
              markerHeight,
              district.position[2],
            ]}
          >
            <mesh>
              <sphereGeometry args={[0.42, 20, 20]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.85}
              />
            </mesh>

            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.72, 0.035, 8, 32]} />
              <meshBasicMaterial color={color} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* WEATHER LAYER                                                              */
/* -------------------------------------------------------------------------- */

function WeatherLayer({
  center,
  intensity,
  compact,
}: {
  center: [number, number, number];
  intensity: number;
  compact: boolean;
}) {
  const particleCount = compact
    ? Math.min(100, Math.round(55 + intensity * 0.45))
    : Math.round(90 + intensity * 0.9);

  const spread = center[0] === 0 && center[2] === 0 ? 60 : 12;

  const particles = useMemo(
    () =>
      Array.from({ length: particleCount }, (_, i) => ({
        x: center[0] + ((i * 13) % spread) - spread / 2,
        y: 3 + ((i * 7) % 22),
        z: center[2] + ((i * 17) % spread) - spread / 2,
      })),
    [particleCount, center, spread]
  );

  return (
    <group>
      {particles.map((particle, i) => (
        <WeatherParticle
          key={i}
          particle={particle}
          index={i}
          intensity={intensity}
        />
      ))}
    </group>
  );
}

function WeatherParticle({
  particle,
  index,
  intensity,
}: {
  particle: { x: number; y: number; z: number };
  index: number;
  intensity: number;
}) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;

    const speed = 5 * intensity;
    const y = particle.y - ((clock.elapsedTime * speed + index) % 22);

    ref.current.position.set(
      particle.x,
      y < 0 ? y + 22 : y,
      particle.z
    );
  });

  return (
    <mesh ref={ref}>
      <boxGeometry args={[0.025, 0.42, 0.025]} />
      <meshBasicMaterial
        color="#75bfff"
        transparent
        opacity={Math.min(0.8, 0.4 + intensity * 0.1)}
      />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/* HEATWAVE LAYER                                                             */
/* -------------------------------------------------------------------------- */

function HeatwaveMarker({
  position,
  phase,
}: {
  position: [number, number, number];
  phase: number;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (!ringRef.current || !materialRef.current) return;

    const pulse =
      1 + Math.sin(clock.elapsedTime * 2.2 + phase) * 0.12;

    ringRef.current.scale.set(pulse, pulse, pulse);
    materialRef.current.opacity =
      0.35 + Math.sin(clock.elapsedTime * 2 + phase) * 0.12;
  });

  return (
    <group position={position}>
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[1.5, 2.3, 48]} />
        <meshBasicMaterial
          ref={materialRef}
          color="#ff874d"
          transparent
          opacity={0.4}
          side={THREE.DoubleSide}
        />
      </mesh>

      <pointLight
        color="#ff7043"
        intensity={2.5}
        distance={9}
      />
    </group>
  );
}

function HeatwaveLayer({
  affectedDistricts,
}: {
  affectedDistricts: {
    id: string;
    position: [number, number, number];
  }[];
}) {
  return (
    <group>
      {affectedDistricts.map((district, index) => (
        <HeatwaveMarker
          key={district.id}
          position={[
            district.position[0],
            0.3,
            district.position[2],
          ]}
          phase={index * 1.3}
        />
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* INCIDENT MARKERS                                                           */
/* -------------------------------------------------------------------------- */

function IncidentMarkers() {
  const districts = useCityStore((s) => s.districts);
  const incidents = useCityStore((s) => s.incidents);

  const activeIncidentDistricts = useMemo(() => {
    const severityRank: Record<string, number> = {
      Critical: 4,
      High: 3,
      Medium: 2,
      Low: 1,
    };

    const districtMap = new Map(
      districts.map((district) => [district.id, district])
    );

    const grouped = new Map<
      string,
      {
        districtId: string;
        districtName: string;
        severity: string;
        count: number;
      }
    >();

    incidents
      .filter((incident) => incident.status !== "Resolved")
      .forEach((incident) => {
        const district = districtMap.get(incident.districtId);

        if (!district) return;

        const existing = grouped.get(incident.districtId);

        if (!existing) {
          grouped.set(incident.districtId, {
            districtId: incident.districtId,
            districtName: district.name,
            severity: incident.severity,
            count: 1,
          });

          return;
        }

        existing.count += 1;

        if (
          (severityRank[incident.severity] ?? 0) >
          (severityRank[existing.severity] ?? 0)
        ) {
          existing.severity = incident.severity;
        }
      });

    return Array.from(grouped.values()).map((incident) => ({
      ...incident,
      district: districtMap.get(incident.districtId)!,
    }));
  }, [districts, incidents]);

  const severityColors: Record<string, string> = {
    Critical: "#ff647c",
    High: "#ff874d",
    Medium: "#ffbe5c",
    Low: "#35d6a0",
  };

  return (
    <group>
      {activeIncidentDistricts.map((incident) => {
        const markerColor =
          severityColors[incident.severity] ?? "#ffbe5c";

        return (
          <group
            key={incident.districtId}
            position={[
              incident.district.position[0],
              0.5,
              incident.district.position[2],
            ]}
          >
            <mesh>
              <sphereGeometry args={[0.34, 16, 16]} />
              <meshBasicMaterial color={markerColor} />
            </mesh>

            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.6, 0.72, 32]} />
              <meshBasicMaterial
                color={markerColor}
                transparent
                opacity={0.8}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* CITY WORLD                                                                 */
/* -------------------------------------------------------------------------- */

function CityWorld({ compact }: { compact: boolean }) {
  const districts = useCityStore((s) => s.districts);

  const selectedDistrictId = useCityStore(
    (s) => s.selectedDistrictId
  );

  const setSelectedDistrict = useCityStore(
    (s) => s.setSelectedDistrict
  );

  const simulationStatus = useCityStore(
    (s) => s.simulationStatus
  );

  const overlays = useCityStore((s) => s.overlays);

  const latestScenario = useCityStore(
    (s) => s.latestScenario
  );

  const paused = simulationStatus !== "running";

  const scenarioType = latestScenario?.type ?? null;
  const scenarioIntensity = latestScenario?.intensity ?? 0;

  const affectedDistrictIds = districts
    .filter(
      (district) =>
        latestScenario &&
        (latestScenario.districtId === "all" ||
          latestScenario.districtId === district.id)
    )
    .map((district) => district.id);

  const affectedDistricts = districts.filter((district) =>
    affectedDistrictIds.includes(district.id)
  );

  const isHeavyRain = scenarioType === "heavy-rainfall";
  const isHeatwave = scenarioType === "heatwave";

  const showWeather = overlays.weather || isHeavyRain;

  const weatherCenter: [number, number, number] =
    isHeavyRain && latestScenario?.districtId !== "all"
      ? [
          affectedDistricts[0]?.position[0] ?? 0,
          0,
          affectedDistricts[0]?.position[2] ?? 0,
        ]
      : [0, 0, 0];

  const weatherIntensity = isHeavyRain
    ? 1 + scenarioIntensity / 50
    : 1;

  return (
    <>
      <color attach="background" args={["#080f1d"]} />
      <fog attach="fog" args={["#080f1d", 35, 90]} />

      <ambientLight intensity={1.3} />

      <directionalLight
        position={[10, 20, 10]}
        intensity={2}
        castShadow={!compact}
      />

      <pointLight
        position={[-10, 12, -10]}
        color="#1b9bd1"
        intensity={65}
        distance={55}
      />

      <Stars
        radius={90}
        depth={45}
        count={compact ? 250 : 1000}
        factor={compact ? 1.5 : 2}
        fade
        speed={compact ? 0.15 : 0.3}
      />

      <gridHelper
        args={[80, 60, "#16415a", "#102338"]}
        position={[0, 0, 0]}
      />

      <RoadNetwork />

      {districts.map((district, index) => {
        const scenarioAffected = affectedDistrictIds.includes(
          district.id
        );

        const districtColor = getDistrictColor(
          district.id,
          index
        );

        return (
          <DistrictBuildings
            key={district.id}
            districtId={district.id}
            offset={district.position}
            selected={selectedDistrictId === district.id}
            onSelect={() => setSelectedDistrict(district.id)}
            scenarioType={scenarioType}
            scenarioAffected={scenarioAffected}
            districtColor={districtColor}
          />
        );
      })}

      {overlays.traffic && (
        <TrafficLayer
          paused={paused}
          scenarioType={scenarioType}
          intensity={scenarioIntensity}
        />
      )}

      {overlays.energy && (
        <EnergyMarkers
          scenarioType={scenarioType}
          affectedDistrictIds={affectedDistrictIds}
        />
      )}

      {showWeather && (
        <WeatherLayer
          center={weatherCenter}
          intensity={weatherIntensity}
          compact={compact}
        />
      )}

      {isHeatwave && (
        <HeatwaveLayer
          affectedDistricts={affectedDistricts}
        />
      )}

      {overlays.incidents && <IncidentMarkers />}

      {!compact && (
        <ContactShadows
          position={[0, -0.02, 0]}
          opacity={0.25}
          scale={55}
          blur={2}
        />
      )}

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={10}
        maxDistance={65}
        maxPolarAngle={Math.PI / 2.05}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* RESPONSIVE DIGITAL TWIN CANVAS                                            */
/* -------------------------------------------------------------------------- */

export default function CityScene() {
  const [compact, setCompact] = useState(true);

  useEffect(() => {
    const query = "(max-width: 1024px), (pointer: coarse)";

    // Fallback for browsers without matchMedia support.
    if (typeof window.matchMedia !== "function") {
      const updateFromViewport = () => {
        setCompact(window.innerWidth <= 1024);
      };

      updateFromViewport();

      window.addEventListener("resize", updateFromViewport, {
        passive: true,
      });

      return () => {
        window.removeEventListener("resize", updateFromViewport);
      };
    }

    const mediaQuery = window.matchMedia(query);

    const updateRenderingProfile = () => {
      setCompact(
        mediaQuery.matches ||
          window.innerWidth <= 1024
      );
    };

    updateRenderingProfile();

    // Modern Safari, Chrome, Firefox and Edge.
    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", updateRenderingProfile);

      return () => {
        mediaQuery.removeEventListener("change", updateRenderingProfile);
      };
    }

    // Legacy Safari listener API.
    mediaQuery.addListener(updateRenderingProfile);

    return () => {
      mediaQuery.removeListener(updateRenderingProfile);
    };
  }, []);

  return (
    <Canvas
      camera={{
        position: [28, 27, 32],
        fov: 42,
        near: 0.1,
        far: 150,
      }}
      shadows={!compact}
      dpr={compact ? 1 : [1, 1.5]}
      gl={{
        antialias: !compact,
        alpha: false,
        powerPreference: compact ? "default" : "high-performance",
        failIfMajorPerformanceCaveat: false,
        preserveDrawingBuffer: false,
        toneMapping: THREE.ACESFilmicToneMapping,
      }}
      fallback={
        <div
          role="status"
          style={{
            display: "flex",
            minHeight: 320,
            width: "100%",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            borderRadius: 12,
            background: "#080f1d",
            color: "#cbd5e1",
            textAlign: "center",
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          The 3D Digital Twin could not start on this device. Please update
          your browser, enable WebGL, or try a device with WebGL support.
        </div>
      }
      style={{
        width: "100%",
        height: "100%",
        minHeight: 320,
      }}
    >
      <CityWorld compact={compact} />
    </Canvas>
  );
}
