import { useCallback, useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";

import {
  bufferSize,
  centerX,
  centerZ,
  FREQUENCY_DIVISIONS,
  H2,
  MAX_HEIGHT,
  TIME_SEGMENTS,
} from "./consts";

import {
  InstancedMesh,
  BufferGeometry,
  BoxGeometry,
  Matrix4,
  MathUtils,
  Vector3,
  Color,
} from "three";

let analyzer: AnalyserNode | null,
  dataArray: Float32Array,
  audioCtx: AudioContext | null;

type Vec = Pick<Vector3, "x" | "y" | "z">;
const PI = Math.PI;
const PI2 = Math.PI * 2;

class FrequencyVector {
  private prev: Vec;
  private index: number;

  constructor(initialIndex: number) {
    this.prev = { x: 1, y: 1, z: 1 };
    this.index = initialIndex;
  }

  update(bufferValue: number, dt = 0.01): Vec {
    const frequency = (bufferValue / (bufferSize - 1)) * 100;

    const x = Math.sin(PI2 * frequency * dt + this.prev.x);
    const y = Math.cos(PI2 * frequency * dt + this.prev.y);
    const z = Math.sin(PI2 * frequency * dt + this.prev.z);

    this.prev = { x, y, z };
    return { x, y, z };
  }
}

const mapHeight = (n: number) => ((Math.abs(n) - 40) * MAX_HEIGHT) / (180 - 40);

const instanceArgs = [
  new BoxGeometry(0.1, 0.1, 0.1),
  undefined,
  TIME_SEGMENTS * bufferSize,
];

const matrix = new Matrix4();

const Main = () => {
  const meshRef = useRef<InstancedMesh<BufferGeometry> | any>();
  const paused = useRef(false);
  const freqVecs = useRef<FrequencyVector[]>(
    Array(bufferSize)
      .fill(0)
      .map((i, index) => new FrequencyVector(index))
  );

  const frequencyData = useRef<number[][]>(
    Array(TIME_SEGMENTS).fill(Array(bufferSize).fill(-160))
  );

  useFrame(() => {
    if (analyzer && dataArray && !paused.current) {
      analyzer.getFloatFrequencyData(dataArray);
      requestAnimationFrame(updateMesh);
    }
  });

  const updateMesh = useCallback(() => {
    const audioData = Array.from(dataArray);
    if (!Number.isFinite(audioData[0])) {
      return;
    }

    freqVecs.current.forEach((instance, idx) => {
      let { x, y, z } = instance.update(audioData[idx]);

      matrix.makeTranslation(x, y, z);

      meshRef.current.setMatrixAt(idx, matrix);
      meshRef.current.setColorAt(
        idx,
        new Color(`hsl(${(270 / MAX_HEIGHT) * y}, 50%, 50%)`)
      );
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    meshRef.current.instanceColor.needsUpdate = true;
  }, [
    frequencyData.current,
    meshRef.current,
    paused.current,
    freqVecs.current,
    dataArray,
  ]);

  useEffect(() => {
    audioCtx = new AudioContext();
    const audioElm = new Audio();
    audioElm.src = "./track13.mp3";

    audioElm.autoplay = true;
    audioElm.preload = "auto";
    const audioSourceNode = audioCtx.createMediaElementSource(audioElm);

    analyzer = audioCtx.createAnalyser();
    analyzer.fftSize = FREQUENCY_DIVISIONS;
    dataArray = new Float32Array(analyzer.frequencyBinCount);

    audioSourceNode.connect(analyzer);
    analyzer.connect(audioCtx.destination);
  }, []);

  return (
    <instancedMesh ref={meshRef} args={instanceArgs as any}>
      <meshStandardMaterial />
    </instancedMesh>
  );
};

export default Main;
