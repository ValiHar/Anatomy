import { Matrix3, Vector3, type BufferGeometry } from 'three';

// A stable, approximate direction for the illustrative finish on a whole muscle.
// Sample boundedly so the HD surfaces never require a second full vertex pass.
export function tissueFrame(g: BufferGeometry) {
  const frame = new Matrix3();
  if (!g.attributes.finish.array.some((n) => n >= 3 && n <= 6)) return frame;
  const a = g.attributes.position;
  const stride = Math.max(1, Math.floor(a.count / 256));
  const mean = new Vector3(),
    p = new Vector3();
  for (let i = 0; i < a.count; i += stride) mean.add(p.fromBufferAttribute(a, i));
  mean.divideScalar(Math.ceil(a.count / stride));
  let xx = 0,
    yy = 0,
    zz = 0,
    xy = 0,
    xz = 0,
    yz = 0;
  for (let i = 0; i < a.count; i += stride) {
    const { x, y, z } = p.fromBufferAttribute(a, i).sub(mean);
    xx += x * x;
    yy += y * y;
    zz += z * z;
    xy += x * y;
    xz += x * z;
    yz += y * z;
  }
  const cov = new Matrix3().set(xx, xy, xz, xy, yy, yz, xz, yz, zz);
  const axis = new Vector3(0.31, 1, 0.41);
  for (let i = 0; i < 8; i++) axis.applyMatrix3(cov).normalize();
  const normal = Math.abs(axis.z) < 0.8 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
  const across = new Vector3().crossVectors(axis, normal).normalize();
  const depth = new Vector3().crossVectors(across, axis);
  return frame.set(across.x, across.y, across.z, axis.x, axis.y, axis.z, depth.x, depth.y, depth.z);
}

// Millimetre-scale variation is anchored to the model. Fade it out before
// undersampling introduces flicker. This is shading, not histology.
export const surfaceGLSL = `
 varying vec3 localPoint;
 uniform mat3 fibers;
 float grain(vec3 p){
   vec3 grid=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   float h=dot(grid,vec3(1.,61.,113.));
   vec4 c=h+vec4(0.,1.,61.,62.);
   vec4 a=mix(fract(sin(c)*2397.2),fract(sin(c+113.)*2397.2),f.z);
   return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y)-.5;
 }
 float finishDetail(float id){
   float pixel=length(fwidth(localPoint));
   if(pixel>2.)return 1.;
   if(id<.5){
     float pores=grain(localPoint*2.);
     return 1.+(.05*grain(localPoint*.38)-.28*smoothstep(.15,.48,pores)*(1.-smoothstep(.15,.65,pixel)))*(1.-smoothstep(.6,2.,pixel));
   }
   if(id>2.5&&id<6.5){
     vec3 q=fibers*localPoint;
     q.xz+=.6*sin(q.y*.067+q.zx*.09);
     float bands=grain(q*vec3(.62,.06,.62));
     float fine=grain(q*vec3(2.4,.15,2.4));
     return 1.+(id>5.5?.6:1.)*(.25*bands*(1.-smoothstep(.5,2.,pixel))+.32*fine*(1.-smoothstep(.13,.5,pixel)));
   }
   return 1.;
 }
`;
