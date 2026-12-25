declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    simplify(idx: Uint32Array, pos: Float32Array, posStride: number, target: number, error: number, flags?: string[]): [Uint32Array, number];
    simplifyWithAttributes(idx: Uint32Array, pos: Float32Array, posStride: number, attr: Float32Array, attrStride: number, weights: number[], lock: Uint8Array | null, target: number, error: number, flags?: string[]): [Uint32Array, number];
  };
}
