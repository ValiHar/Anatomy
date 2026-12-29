import { Matrix3, Vector3, type BufferGeometry } from 'three';

// A stable, approximate direction for the illustrative finish on a whole muscle.
// Sample boundedly so the HD surfaces never require a second full vertex pass.
export function tissueFrame(g: BufferGeometry) {
  const frame = new Matrix3();
  const ids = g.attributes.finish?.array;
  if (ids && !ids.some((n) => (n >= 3 && n <= 6) || n === 10 || n === 17 || (n >= 27 && n <= 29)))
    return frame;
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
 uniform bool texturesOn;

 // Strength and relief in model space. Wide bands remain visible on a whole
 // limb, fine ridges and pores appear progressively in close-ups.
 vec2 tissueSample(float id, float px){
   float far=1.-smoothstep(2.,6.,px);
   float mid=1.-smoothstep(.42,1.8,px);
   float near=1.-smoothstep(.1,.45,px);
   vec3 p=localPoint;
   float mottling=grain(p*.092)*far;
   if(id<.5){
     float fleck=grain(p*.48)*mid;
     float pores=smoothstep(.15,.43,grain(p*1.95))*near;
     return vec2(.15*mottling+.15*fleck-.33*pores, .1*fleck-.085*pores);
   }
   if((id>2.5&&id<6.5)||abs(id-10.)<.5||abs(id-17.)<.5||(id>26.5&&id<29.5)){
     vec3 q=fibers*p;
     q.xz+=1.3*sin(q.y*.048+q.zx*.073);
     float broad=grain(q*vec3(.18,.021,.18))*far;
     float strand=grain(q*vec3(.74,.055,.74))*mid;
     float ridges=grain(q*vec3(2.6,.16,2.6))*near;
     float strength=id>26.5?.38:abs(id-6.)<.5?.65:1.;
     return strength*vec2(.31*broad+.46*strand+.4*ridges, .17*broad+.15*strand+.054*ridges);
   }
   float detail=grain(p*.54)*mid;
   float fine=grain(p*2.15)*near;
   if(abs(id-14.5)<1.||abs(id-21.)<.5){
     // Spongy and lobulated tissues
     float pits=smoothstep(.07,.43,-fine);
     return vec2(.29*mottling+.30*detail-.3*pits,.18*detail-.055*pits);
   }
   if((id>=6.5&&id<9.5)||(id>17.5&&id<26.5)){
     // Soft organs, with restrained stippling under broad variations in tone
     return vec2(.19*mottling+.2*detail+.28*fine,.09*detail+.044*fine);
   }
   // Smooth surfaces including enamel, cartilage and vessel walls
   return vec2(.10*mottling+.12*detail+.16*fine,.055*detail+.022*fine);
 }
 float finishDetail(float id,inout vec3 N){
   if(!texturesOn)return 1.;
   vec2 stepSize=max(vec2(.015),vec2(length(dFdx(localPoint)),length(dFdy(localPoint))));
   vec2 sampleInfo=tissueSample(id,max(stepSize.x,stepSize.y));
   vec2 slope=vec2(dFdx(sampleInfo.y),dFdy(sampleInfo.y))/stepSize;
   vec3 delta=vec3(clamp(slope,-.32,.32),0.);
   N=normalize(N-(delta-N*dot(delta,N))*abs(N.z));
   return 1.+sampleInfo.x;
 }
`;
