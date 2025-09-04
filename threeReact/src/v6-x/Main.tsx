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
let globalInc = 0;

type Vec = Pick<Vector3, "x" | "y" | "z">;
const PI = Math.PI;
const PI2 = PI * 2;
const goldenRatio = (1 + Math.sqrt(5)) / 2;
const goldenPi2 = 2 * PI * goldenRatio;
const { sin, tan, cos, cosh, sinh, tanh, acos, asin, atan, atan2, hypot } =
  Math;

const radius = 2;

class FrequencyVector {
  private prev: Vec;
  private index: number;
  private freq: number;

  constructor(initialIndex: number) {
    this.prev = { x: 1, y: 1, z: 1 };
    this.index = initialIndex * 10;
    this.freq = 1;
  }

  update(bufferValue: number, dt = 0.1): Vec {
    // bufferValue = this.index * 1.2;
    bufferValue += this.index;
    // this.index += 0.01;
    const frequency = bufferValue / (bufferSize - 1);
    this.freq = frequency;

    const n = PI2 * frequency;
    const i = (this.index + 1) / bufferSize;
    const phi = acos(1 - (2 * (i + 0.5)) / bufferSize);

    const theta = goldenPi2 * n * phi;

    // const x = sin(n + this.prev.x);
    // const y = sin(n + this.prev.y);
    // const z = cos(n + this.prev.z);

    // const x = sin(n + this.prev.x) * cos(n);
    // const y = cos(n + this.prev.y);
    // const z = cos(n + this.prev.z) * sin(n);

    let x = radius * sin((theta + this.prev.x) * dt) * cos(theta);
    let y = radius * cos((theta + this.prev.y) * dt);
    let z = radius * sin((theta + this.prev.z) * dt) * sin(theta);

    const [_x, _y, _z] = [x, y, z];
    x *= tanh(_y) * sinh(_x);
    y *= tanh(_z) * sinh(_y);
    z *= tanh(_x) * sinh(_z);

    this.prev = { x, y, z };
    return { x, y, z };
  }
}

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
      analyzer.getFloatFrequencyData(dataArray as any);
      requestAnimationFrame(updateMesh);
    }
  });

  const updateMesh = useCallback(() => {
    const audioData = Array.from(dataArray);
    if (!Number.isFinite(audioData[0])) {
      return;
    }
    globalInc += 0.1;

    freqVecs.current.forEach((instance, idx) => {
      let { x, y, z } = instance.update(audioData[idx]);
      // let { x, y, z } = instance.update(idx + globalInc);

      matrix.makeTranslation(x, y, z);

      meshRef.current.setMatrixAt(idx, matrix);
      // meshRef.current.setColorAt(
      //   idx,
      //   new Color(`hsl(${x * y * z * 1000}, 50%, 50%)`)
      // );
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    // meshRef.current.instanceColor.needsUpdate = true;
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
    analyzer.smoothingTimeConstant = 0.99;
    analyzer.channelCountMode = "max";

    dataArray = new Float32Array(analyzer.frequencyBinCount);

    audioSourceNode.connect(analyzer);
    analyzer.connect(audioCtx.destination);

    // window.freqVecs = freqVecs.current;
  }, []);

  return (
    <instancedMesh ref={meshRef} args={instanceArgs as any}>
      <meshStandardMaterial />
    </instancedMesh>
  );
};

export default Main;
