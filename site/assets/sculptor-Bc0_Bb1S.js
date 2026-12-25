(function(){
/**
* @license
* Copyright 2010-2026 Three.js Authors
* SPDX-License-Identifier: MIT
*/
let e=1e3,t=1001,n=1002,r=1003,i=1006,a=1008,o=1023,s=2300,c=2301,l=2302,u=2303,d=2400,f=2401,p=2402,m=`srgb`,h=`srgb-linear`,g=`linear`,_=7680,v=35044,y=2e3;function b(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function x(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function S(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}let C={};function w(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function T(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function E(...e){e=T(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function D(...e){e=T(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function O(...e){let t=e.join(` `);t in C||(C[t]=!0,E(...e))}var ee=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}};let k=/* @__PURE__ */ `00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`);function A(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(k[e&255]+k[e>>8&255]+k[e>>16&255]+k[e>>24&255]+`-`+k[t&255]+k[t>>8&255]+`-`+k[t>>16&15|64]+k[t>>24&255]+`-`+k[n&63|128]+k[n>>8&255]+`-`+k[n>>16&255]+k[n>>24&255]+k[r&255]+k[r>>8&255]+k[r>>16&255]+k[r>>24&255]).toLowerCase()}function j(e,t,n){return Math.max(t,Math.min(n,e))}function te(e,t){return(e%t+t)%t}function ne(e,t,n){return(1-n)*e+n*t}function re(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function ie(e,t){if(t.constructor===Float32Array)return e;let n=re(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function ae(e,t){if(t.constructor===Float32Array)return e;let n=re(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var oe=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=j(this.x,e.x,t.x),this.y=j(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=j(this.x,e,t),this.y=j(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(j(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(j(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},se=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:E(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(j(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},M=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(le.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(le.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=j(this.x,e.x,t.x),this.y=j(this.y,e.y,t.y),this.z=j(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=j(this.x,e,t),this.y=j(this.y,e,t),this.z=j(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(j(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ce.copy(this).projectOnVector(e),this.sub(ce)}reflect(e){return this.sub(ce.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(j(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};let ce=/*@__PURE__*/ new M,le=/*@__PURE__*/ new se;var N=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return O(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(ue.makeScale(e,t)),this}rotate(e){return O(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(ue.makeRotation(-e)),this}translate(e,t){return O(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(ue.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}};let ue=/*@__PURE__*/ new N,de=/*@__PURE__*/ new N().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),fe=/*@__PURE__*/ new N().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function pe(){let e={enabled:!0,workingColorSpace:h,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=he(e.r),e.g=he(e.g),e.b=he(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=ge(e.r),e.g=ge(e.g),e.b=ge(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?g:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[h]:{primaries:t,whitePoint:r,transfer:g,toXYZ:de,fromXYZ:fe,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:m},outputColorSpaceConfig:{drawingBufferColorSpace:m}},[m]:{primaries:t,whitePoint:r,transfer:`srgb`,toXYZ:de,fromXYZ:fe,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:m}}}),e}let me=/*@__PURE__*/ pe();function he(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function ge(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}let _e;var ve=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{_e===void 0&&(_e=S(`canvas`)),_e.width=e.width,_e.height=e.height;let t=_e.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=_e}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=S(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=he(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(he(t[e]/255)*255):t[e]=he(t[e]);return{data:t,width:e.width,height:e.height}}return E(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}};let ye=0;var be=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:ye++}),this.uuid=A(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(xe(r[t].image)):e.push(xe(r[t]))}else e=xe(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function xe(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?ve.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(E(`Texture: Unable to serialize Texture.`),{})}let Se=0,Ce=/*@__PURE__*/ new M;var we=class r extends ee{constructor(e=r.DEFAULT_IMAGE,n=r.DEFAULT_MAPPING,s=t,c=t,l=i,u=a,d=o,f=1009,p=r.DEFAULT_ANISOTROPY,m=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Se++}),this.uuid=A(),this.name=``,this.source=new be(e),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=s,this.wrapT=c,this.magFilter=l,this.minFilter=u,this.anisotropy=p,this.format=d,this.internalFormat=null,this.type=f,this.offset=new oe(0,0),this.repeat=new oe(1,1),this.center=new oe(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new N,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=m,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Ce).x}get height(){return this.source.getSize(Ce).y}get depth(){return this.source.getSize(Ce).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){E(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?E(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(r){if(this.mapping!==300)return r;if(r.applyMatrix3(this.matrix),r.x<0||r.x>1)switch(this.wrapS){case e:r.x-=Math.floor(r.x);break;case t:r.x=r.x<0?0:1;break;case n:Math.abs(Math.floor(r.x)%2)===1?r.x=Math.ceil(r.x)-r.x:r.x-=Math.floor(r.x)}if(r.y<0||r.y>1)switch(this.wrapT){case e:r.y-=Math.floor(r.y);break;case t:r.y=r.y<0?0:1;break;case n:Math.abs(Math.floor(r.y)%2)===1?r.y=Math.ceil(r.y)-r.y:r.y-=Math.floor(r.y)}return this.flipY&&(r.y=1-r.y),r}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};we.DEFAULT_IMAGE=null,we.DEFAULT_MAPPING=300,we.DEFAULT_ANISOTROPY=1;var Te=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=j(this.x,e.x,t.x),this.y=j(this.y,e.y,t.y),this.z=j(this.z,e.z,t.z),this.w=j(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=j(this.x,e,t),this.y=j(this.y,e,t),this.z=j(this.z,e,t),this.w=j(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(j(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Ee=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/De.setFromMatrixColumn(e,0).length(),i=1/De.setFromMatrixColumn(e,1).length(),a=1/De.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(ke,e,Ae)}lookAt(e,t,n){let r=this.elements;return Ne.subVectors(e,t),Ne.lengthSq()===0&&(Ne.z=1),Ne.normalize(),je.crossVectors(n,Ne),je.lengthSq()===0&&(Math.abs(n.z)===1?Ne.x+=1e-4:Ne.z+=1e-4,Ne.normalize(),je.crossVectors(n,Ne)),je.normalize(),Me.crossVectors(Ne,je),r[0]=je.x,r[4]=Me.x,r[8]=Ne.x,r[1]=je.y,r[5]=Me.y,r[9]=Ne.y,r[2]=je.z,r[6]=Me.z,r[10]=Ne.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],ee=r[2],k=r[6],A=r[10],j=r[14],te=r[3],ne=r[7],re=r[11],ie=r[15];return i[0]=a*x+o*T+s*ee+c*te,i[4]=a*S+o*E+s*k+c*ne,i[8]=a*C+o*D+s*A+c*re,i[12]=a*w+o*O+s*j+c*ie,i[1]=l*x+u*T+d*ee+f*te,i[5]=l*S+u*E+d*k+f*ne,i[9]=l*C+u*D+d*A+f*re,i[13]=l*w+u*O+d*j+f*ie,i[2]=p*x+m*T+h*ee+g*te,i[6]=p*S+m*E+h*k+g*ne,i[10]=p*C+m*D+h*A+g*re,i[14]=p*w+m*O+h*j+g*ie,i[3]=_*x+v*T+y*ee+b*te,i[7]=_*S+v*E+y*k+b*ne,i[11]=_*C+v*D+y*A+b*re,i[15]=_*w+v*O+y*j+b*ie,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,ee=_*O-v*D+y*E+b*T-x*w+S*C;if(ee===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let k=1/ee;return e[0]=(o*O-s*D+c*E)*k,e[1]=(r*D-n*O-i*E)*k,e[2]=(m*S-h*x+g*b)*k,e[3]=(d*x-u*S-f*b)*k,e[4]=(s*T-a*O-c*w)*k,e[5]=(t*O-r*T+i*w)*k,e[6]=(h*y-p*S-g*v)*k,e[7]=(l*S-d*y+f*v)*k,e[8]=(a*D-o*T+c*C)*k,e[9]=(n*T-t*D-i*C)*k,e[10]=(p*x-m*y+g*_)*k,e[11]=(u*y-l*x-f*_)*k,e[12]=(o*w-a*E-s*C)*k,e[13]=(t*E-n*w+r*C)*k,e[14]=(m*v-p*b-h*_)*k,e[15]=(l*b-u*v+d*_)*k,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=De.set(r[0],r[1],r[2]).length(),o=De.set(r[4],r[5],r[6]).length(),s=De.set(r[8],r[9],r[10]).length();i<0&&(a=-a),Oe.copy(this);let c=1/a,l=1/o,u=1/s;return Oe.elements[0]*=c,Oe.elements[1]*=c,Oe.elements[2]*=c,Oe.elements[4]*=l,Oe.elements[5]*=l,Oe.elements[6]*=l,Oe.elements[8]*=u,Oe.elements[9]*=u,Oe.elements[10]*=u,t.setFromRotationMatrix(Oe),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=y,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=y,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}};let De=/*@__PURE__*/ new M,Oe=/*@__PURE__*/ new Ee,ke=/*@__PURE__*/ new M(0,0,0),Ae=/*@__PURE__*/ new M(1,1,1),je=/*@__PURE__*/ new M,Me=/*@__PURE__*/ new M,Ne=/*@__PURE__*/ new M,Pe=/*@__PURE__*/ new Ee,Fe=/*@__PURE__*/ new se;var Ie=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(j(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-j(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(j(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-j(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(j(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-j(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:E(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Pe.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Pe,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Fe.setFromEuler(this),this.setFromQuaternion(Fe,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Ie.DEFAULT_ORDER=`XYZ`;var Le=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}};let Re=0,ze=/*@__PURE__*/ new M,Be=/*@__PURE__*/ new se,Ve=/*@__PURE__*/ new Ee,He=/*@__PURE__*/ new M,Ue=/*@__PURE__*/ new M,We=/*@__PURE__*/ new M,Ge=/*@__PURE__*/ new se,Ke=/*@__PURE__*/ new M(1,0,0),qe=/*@__PURE__*/ new M(0,1,0),Je=/*@__PURE__*/ new M(0,0,1),Ye={type:`added`},Xe={type:`removed`},Ze={type:`childadded`,child:null},Qe={type:`childremoved`,child:null};var $e=class e extends ee{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Re++}),this.uuid=A(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new M,n=new Ie,r=new se,i=new M(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Ee},normalMatrix:{value:new N}}),this.matrix=new Ee,this.matrixWorld=new Ee,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Le,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Be.setFromAxisAngle(e,t),this.quaternion.multiply(Be),this}rotateOnWorldAxis(e,t){return Be.setFromAxisAngle(e,t),this.quaternion.premultiply(Be),this}rotateX(e){return this.rotateOnAxis(Ke,e)}rotateY(e){return this.rotateOnAxis(qe,e)}rotateZ(e){return this.rotateOnAxis(Je,e)}translateOnAxis(e,t){return ze.copy(e).applyQuaternion(this.quaternion),this.position.add(ze.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ke,e)}translateY(e){return this.translateOnAxis(qe,e)}translateZ(e){return this.translateOnAxis(Je,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Ve.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?He.copy(e):He.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),Ue.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ve.lookAt(Ue,He,this.up):Ve.lookAt(He,Ue,this.up),this.quaternion.setFromRotationMatrix(Ve),r&&(Ve.extractRotation(r.matrixWorld),Be.setFromRotationMatrix(Ve),this.quaternion.premultiply(Be.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(D(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Ye),Ze.child=e,this.dispatchEvent(Ze),Ze.child=null):D(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Xe),Qe.child=e,this.dispatchEvent(Qe),Qe.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Ve.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Ve.multiply(e.parent.matrixWorld)),e.applyMatrix4(Ve),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Ye),Ze.child=e,this.dispatchEvent(Ze),Ze.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ue,e,We),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ue,Ge,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};$e.DEFAULT_UP=/*@__PURE__*/ new M(0,1,0),$e.DEFAULT_MATRIX_AUTO_UPDATE=!0,$e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var et=class extends $e{constructor(){super(),this.isGroup=!0,this.type=`Group`}};let tt={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},nt={h:0,s:0,l:0},rt={h:0,s:0,l:0};function it(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var at=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=m){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,me.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=me.workingColorSpace){return this.r=e,this.g=t,this.b=n,me.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=me.workingColorSpace){if(e=te(e,1),t=j(t,0,1),n=j(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=it(i,r,e+1/3),this.g=it(i,r,e),this.b=it(i,r,e-1/3)}return me.colorSpaceToWorking(this,r),this}setStyle(e,t=m){function n(t){t!==void 0&&parseFloat(t)<1&&E(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:E(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);E(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=m){let n=tt[e.toLowerCase()];return n===void 0?E(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=he(e.r),this.g=he(e.g),this.b=he(e.b),this}copyLinearToSRGB(e){return this.r=ge(e.r),this.g=ge(e.g),this.b=ge(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=m){return me.workingToColorSpace(ot.copy(this),e),Math.round(j(ot.r*255,0,255))*65536+Math.round(j(ot.g*255,0,255))*256+Math.round(j(ot.b*255,0,255))}getHexString(e=m){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=me.workingColorSpace){me.workingToColorSpace(ot.copy(this),t);let n=ot.r,r=ot.g,i=ot.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=me.workingColorSpace){return me.workingToColorSpace(ot.copy(this),t),e.r=ot.r,e.g=ot.g,e.b=ot.b,e}getStyle(e=m){me.workingToColorSpace(ot.copy(this),e);let t=ot.r,n=ot.g,r=ot.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(nt),this.setHSL(nt.h+e,nt.s+t,nt.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(nt),e.getHSL(rt);let n=ne(nt.h,rt.h,t),r=ne(nt.s,rt.s,t),i=ne(nt.l,rt.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}};let ot=/*@__PURE__*/ new at;at.NAMES=tt;let st=/*@__PURE__*/ new M,ct=/*@__PURE__*/ new M,lt=/*@__PURE__*/ new M,ut=/*@__PURE__*/ new M,dt=/*@__PURE__*/ new M,ft=/*@__PURE__*/ new M,pt=/*@__PURE__*/ new M,mt=/*@__PURE__*/ new M,ht=/*@__PURE__*/ new M,gt=/*@__PURE__*/ new M,_t=/*@__PURE__*/ new Te,vt=/*@__PURE__*/ new Te,yt=/*@__PURE__*/ new Te;var bt=class e{constructor(e=new M,t=new M,n=new M){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),st.subVectors(e,t),r.cross(st);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){st.subVectors(r,t),ct.subVectors(n,t),lt.subVectors(e,t);let a=st.dot(st),o=st.dot(ct),s=st.dot(lt),c=ct.dot(ct),l=ct.dot(lt),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,ut)!==null&&ut.x>=0&&ut.y>=0&&ut.x+ut.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,ut)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,ut.x),s.addScaledVector(a,ut.y),s.addScaledVector(o,ut.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return _t.setScalar(0),vt.setScalar(0),yt.setScalar(0),_t.fromBufferAttribute(e,t),vt.fromBufferAttribute(e,n),yt.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(_t,i.x),a.addScaledVector(vt,i.y),a.addScaledVector(yt,i.z),a}static isFrontFacing(e,t,n,r){return st.subVectors(n,t),ct.subVectors(e,t),st.cross(ct).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return st.subVectors(this.c,this.b),ct.subVectors(this.a,this.b),st.cross(ct).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;dt.subVectors(r,n),ft.subVectors(i,n),mt.subVectors(e,n);let s=dt.dot(mt),c=ft.dot(mt);if(s<=0&&c<=0)return t.copy(n);ht.subVectors(e,r);let l=dt.dot(ht),u=ft.dot(ht);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(dt,a);gt.subVectors(e,i);let f=dt.dot(gt),p=ft.dot(gt);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(ft,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return pt.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(pt,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(dt,a).addScaledVector(ft,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},xt=class{constructor(e=new M(1/0,1/0,1/0),t=new M(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Ct.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Ct.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Ct.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,Ct):Ct.fromBufferAttribute(r,t),Ct.applyMatrix4(e.matrixWorld),this.expandByPoint(Ct);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),wt.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),wt.copy(e.boundingBox)),wt.applyMatrix4(e.matrixWorld),this.union(wt)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Ct),Ct.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(jt),Mt.subVectors(this.max,jt),Tt.subVectors(e.a,jt),Et.subVectors(e.b,jt),Dt.subVectors(e.c,jt),Ot.subVectors(Et,Tt),kt.subVectors(Dt,Et),At.subVectors(Tt,Dt);let t=[0,-Ot.z,Ot.y,0,-kt.z,kt.y,0,-At.z,At.y,Ot.z,0,-Ot.x,kt.z,0,-kt.x,At.z,0,-At.x,-Ot.y,Ot.x,0,-kt.y,kt.x,0,-At.y,At.x,0];return!Ft(t,Tt,Et,Dt,Mt)||(t=[1,0,0,0,1,0,0,0,1],!Ft(t,Tt,Et,Dt,Mt))?!1:(Nt.crossVectors(Ot,kt),t=[Nt.x,Nt.y,Nt.z],Ft(t,Tt,Et,Dt,Mt))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Ct).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Ct).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(St[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),St[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),St[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),St[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),St[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),St[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),St[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),St[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(St)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}};let St=[/*@__PURE__*/ new M,/*@__PURE__*/ new M,/*@__PURE__*/ new M,/*@__PURE__*/ new M,/*@__PURE__*/ new M,/*@__PURE__*/ new M,/*@__PURE__*/ new M,/*@__PURE__*/ new M],Ct=/*@__PURE__*/ new M,wt=/*@__PURE__*/ new xt,Tt=/*@__PURE__*/ new M,Et=/*@__PURE__*/ new M,Dt=/*@__PURE__*/ new M,Ot=/*@__PURE__*/ new M,kt=/*@__PURE__*/ new M,At=/*@__PURE__*/ new M,jt=/*@__PURE__*/ new M,Mt=/*@__PURE__*/ new M,Nt=/*@__PURE__*/ new M,Pt=/*@__PURE__*/ new M;function Ft(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){Pt.fromArray(e,a);let o=i.x*Math.abs(Pt.x)+i.y*Math.abs(Pt.y)+i.z*Math.abs(Pt.z),s=t.dot(Pt),c=n.dot(Pt),l=r.dot(Pt);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}let It=/*@__PURE__*/ new M,Lt=/*@__PURE__*/ new oe,Rt=0;var zt=class extends ee{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Rt++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=v,this.updateRanges=[],this.gpuType=1015,this.version=0,this._normalizationScale=e===void 0?void 0:re(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Lt.fromBufferAttribute(this,t),Lt.applyMatrix3(e),this.setXY(t,Lt.x,Lt.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)It.fromBufferAttribute(this,t),It.applyMatrix3(e),this.setXYZ(t,It.x,It.y,It.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)It.fromBufferAttribute(this,t),It.applyMatrix4(e),this.setXYZ(t,It.x,It.y,It.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)It.fromBufferAttribute(this,t),It.applyNormalMatrix(e),this.setXYZ(t,It.x,It.y,It.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)It.fromBufferAttribute(this,t),It.transformDirection(e),this.setXYZ(t,It.x,It.y,It.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?ie(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?ae(e,this.array):Math.round(e*t)}},Bt=class extends zt{constructor(e,t,n){super(new Uint16Array(e),t,n)}},Vt=class extends zt{constructor(e,t,n){super(new Uint32Array(e),t,n)}},Ht=class extends zt{constructor(e,t,n){super(new Float32Array(e),t,n)}};let Ut=/*@__PURE__*/ new xt,Wt=/*@__PURE__*/ new M,Gt=/*@__PURE__*/ new M;var Kt=class{constructor(e=new M,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?Ut.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Wt.subVectors(e,this.center);let t=Wt.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(Wt,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Gt.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Wt.copy(e.center).add(Gt)),this.expandByPoint(Wt.copy(e.center).sub(Gt))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}};let qt=0,Jt=/*@__PURE__*/ new Ee,Yt=/*@__PURE__*/ new $e,Xt=/*@__PURE__*/ new M,Zt=/*@__PURE__*/ new xt,Qt=/*@__PURE__*/ new xt,$t=/*@__PURE__*/ new M;var en=class e extends ee{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:qt++}),this.uuid=A(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(b(e)?Vt:Bt)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new N().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Jt.makeRotationFromQuaternion(e),this.applyMatrix4(Jt),this}rotateX(e){return Jt.makeRotationX(e),this.applyMatrix4(Jt),this}rotateY(e){return Jt.makeRotationY(e),this.applyMatrix4(Jt),this}rotateZ(e){return Jt.makeRotationZ(e),this.applyMatrix4(Jt),this}translate(e,t,n){return Jt.makeTranslation(e,t,n),this.applyMatrix4(Jt),this}scale(e,t,n){return Jt.makeScale(e,t,n),this.applyMatrix4(Jt),this}lookAt(e){return Yt.lookAt(e),Yt.updateMatrix(),this.applyMatrix4(Yt.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Xt).negate(),this.translate(Xt.x,Xt.y,Xt.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new Ht(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&E(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new xt);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)D(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new M(-1/0,-1/0,-1/0),new M(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Zt.setFromBufferAttribute(n),this.morphTargetsRelative?($t.addVectors(this.boundingBox.min,Zt.min),this.boundingBox.expandByPoint($t),$t.addVectors(this.boundingBox.max,Zt.max),this.boundingBox.expandByPoint($t)):(this.boundingBox.expandByPoint(Zt.min),this.boundingBox.expandByPoint(Zt.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&D(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Kt);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)D(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new M,1/0);else if(e){let n=this.boundingSphere.center;if(Zt.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Qt.setFromBufferAttribute(n),this.morphTargetsRelative?($t.addVectors(Zt.min,Qt.min),Zt.expandByPoint($t),$t.addVectors(Zt.max,Qt.max),Zt.expandByPoint($t)):(Zt.expandByPoint(Qt.min),Zt.expandByPoint(Qt.max))}Zt.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)$t.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared($t));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)$t.fromBufferAttribute(a,t),o&&(Xt.fromBufferAttribute(e,t),$t.add(Xt)),r=Math.max(r,n.distanceToSquared($t))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&D(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){D(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new zt(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new M,s[e]=new M;let l=new M,u=new M,d=new M,f=new oe,p=new oe,m=new oe,h=new M,g=new M;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new M,b=new M,x=new M,S=new M;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new zt(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new M,i=new M,a=new M,o=new M,s=new M,c=new M,l=new M,u=new M;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)$t.fromBufferAttribute(e,t),$t.normalize(),e.setXYZ(t,$t.x,$t.y,$t.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new zt(a,r,i)}if(this.index===null)return E(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},tn=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e===void 0?0:e.length/t,this.usage=v,this.updateRanges=[],this.version=0,this.uuid=A()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let r=0,i=this.stride;r<i;r++)this.array[e+r]=t.array[n+r];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=nn(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),r=new this.constructor(n,this.stride);return r.setUsage(this.usage),r}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=nn(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function nn(e){return e.buffer._uuid===void 0&&(e.buffer._uuid=A()),e.byteOffset===0&&e.byteLength===e.buffer.byteLength?e.buffer._uuid:e.buffer._uuid+`:`+e.byteOffset+`:`+e.byteLength}let rn=/*@__PURE__*/ new M;var an=class e{constructor(e,t,n,r=!1){this.isInterleavedBufferAttribute=!0,this.name=``,this.data=e,this.itemSize=t,this.offset=n,this.normalized=r,this._normalizationScale=e===void 0?void 0:re(e.array)}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)rn.fromBufferAttribute(this,t),rn.applyMatrix4(e),this.setXYZ(t,rn.x,rn.y,rn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)rn.fromBufferAttribute(this,t),rn.applyNormalMatrix(e),this.setXYZ(t,rn.x,rn.y,rn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)rn.fromBufferAttribute(this,t),rn.transformDirection(e),this.setXYZ(t,rn.x,rn.y,rn.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this.data.array[e+3]=i,this}clone(t){if(t===void 0){w(`InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return new zt(new this.array.constructor(e),this.itemSize,this.normalized)}return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new e(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){w(`InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t===void 0?ie(e,this.data.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?ae(e,this.data.array):Math.round(e*t)}};let on=/*@__PURE__*/ new M,sn=/*@__PURE__*/ new M,cn=/*@__PURE__*/ new N;var ln=class{constructor(e=new M(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=on.subVectors(n,t).cross(sn.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(on),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||cn.getNormalMatrix(e),r=this.coplanarPoint(on).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}};let un=0;var dn=class extends ee{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:un++}),this.uuid=A(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new at(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=_,this.stencilZFail=_,this.stencilZPass=_,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){E(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?E(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new at().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new ln().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new oe().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new oe().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},fn=class extends dn{constructor(e){super(),this.isSpriteMaterial=!0,this.type=`SpriteMaterial`,this.color=new at(0xffffff),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}};let pn,mn=/*@__PURE__*/ new M,hn=/*@__PURE__*/ new M,gn=/*@__PURE__*/ new M,_n=/*@__PURE__*/ new oe,vn=/*@__PURE__*/ new oe,yn=/*@__PURE__*/ new Ee,bn=/*@__PURE__*/ new M,xn=/*@__PURE__*/ new M,Sn=/*@__PURE__*/ new M,Cn=/*@__PURE__*/ new oe,wn=/*@__PURE__*/ new oe,Tn=/*@__PURE__*/ new oe;var En=class extends $e{constructor(e=new fn){if(super(),this.isSprite=!0,this.type=`Sprite`,pn===void 0){pn=new en;let e=new tn(new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),5);pn.setIndex([0,1,2,0,2,3]),pn.setAttribute(`position`,new an(e,3,0,!1)),pn.setAttribute(`uv`,new an(e,2,3,!1))}this.geometry=pn,this.material=e,this.center=new oe(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&D(`Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.`),hn.setFromMatrixScale(this.matrixWorld),yn.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),gn.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&hn.multiplyScalar(-gn.z);let n=this.material.rotation,r,i;n!==0&&(i=Math.cos(n),r=Math.sin(n));let a=this.center;Dn(bn.set(-.5,-.5,0),gn,a,hn,r,i),Dn(xn.set(.5,-.5,0),gn,a,hn,r,i),Dn(Sn.set(.5,.5,0),gn,a,hn,r,i),Cn.set(0,0),wn.set(1,0),Tn.set(1,1);let o=e.ray.intersectTriangle(bn,xn,Sn,!1,mn);if(o===null&&(Dn(xn.set(-.5,.5,0),gn,a,hn,r,i),wn.set(0,1),o=e.ray.intersectTriangle(bn,Sn,xn,!1,mn),o===null))return;let s=e.ray.origin.distanceTo(mn);s<e.near||s>e.far||t.push({distance:s,point:mn.clone(),uv:bt.getInterpolation(mn,bn,xn,Sn,Cn,wn,Tn,new oe),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};function Dn(e,t,n,r,i,a){_n.subVectors(e,n).addScalar(.5).multiply(r),i===void 0?vn.copy(_n):(vn.x=a*_n.x-i*_n.y,vn.y=i*_n.x+a*_n.y),e.copy(t),e.x+=vn.x,e.y+=vn.y,e.applyMatrix4(yn)}let On=/*@__PURE__*/ new M,kn=/*@__PURE__*/ new M,An=/*@__PURE__*/ new M,jn=/*@__PURE__*/ new M;var Mn=class{constructor(e=new M,t=new M(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,On)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=On.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(On.copy(this.origin).addScaledVector(this.direction,t),On.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){kn.copy(e).add(t).multiplyScalar(.5),An.copy(t).sub(e).normalize(),jn.copy(this.origin).sub(kn);let i=e.distanceTo(t)*.5,a=-this.direction.dot(An),o=jn.dot(this.direction),s=-jn.dot(An),c=jn.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(kn).addScaledVector(An,d),f}intersectSphere(e,t){if(e.radius<0)return null;On.subVectors(e.center,this.origin);let n=On.dot(this.direction),r=On.dot(On)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,On)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,ee,k,A,j,te;if(y>=b&&y>=x?(w=s,D=u,k=p,te=g,s>=0?(S=c,C=l,T=d,E=f,O=m,ee=h,A=_,j=v):(S=l,C=c,T=f,E=d,O=h,ee=m,A=v,j=_)):b>=x?(w=c,D=d,k=m,te=_,c>=0?(S=l,C=s,T=f,E=u,O=h,ee=p,A=v,j=g):(S=s,C=l,T=u,E=f,O=p,ee=h,A=g,j=v)):(w=l,D=f,k=h,te=v,l>=0?(S=s,C=c,T=u,E=d,O=p,ee=m,A=g,j=_):(S=c,C=s,T=d,E=u,O=m,ee=p,A=_,j=g)),w===0)return null;let ne=S/w,re=C/w,ie=1/w,ae=T-ne*D,oe=E-re*D,se=O-ne*k,M=ee-re*k,ce=A-ne*te,le=j-re*te,N=ce*M-le*se,ue=ae*le-oe*ce,de=se*oe-M*ae;if(r){if(N<0||ue<0||de<0)return null}else if((N<0||ue<0||de<0)&&(N>0||ue>0||de>0))return null;let fe=N+ue+de;if(fe===0)return null;let pe=ie*(N*D+ue*k+de*te);return(fe>0?pe<0:pe>0)?null:this.at(pe/fe,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Nn=class extends dn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new at(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ie,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}};let Pn=/*@__PURE__*/ new Ee,Fn=/*@__PURE__*/ new Mn,In=/*@__PURE__*/ new Kt,Ln=/*@__PURE__*/ new M,Rn=/*@__PURE__*/ new M,zn=/*@__PURE__*/ new M,Bn=/*@__PURE__*/ new M,Vn=/*@__PURE__*/ new M,Hn=/*@__PURE__*/ new M,Un=/*@__PURE__*/ new M,Wn=/*@__PURE__*/ new M;var Gn=class extends $e{constructor(e=new en,t=new Nn){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){Hn.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(Vn.fromBufferAttribute(s,e),a?Hn.addScaledVector(Vn,r):Hn.addScaledVector(Vn.sub(t),r))}t.add(Hn)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),In.copy(n.boundingSphere),In.applyMatrix4(i),Fn.copy(e.ray).recast(e.near),In.containsPoint(Fn.origin)===!1&&(Fn.intersectSphere(In,Ln)===null||Fn.origin.distanceToSquared(Ln)>(e.far-e.near)**2)||(Pn.copy(i).invert(),Fn.copy(e.ray).applyMatrix4(Pn),(n.boundingBox===null||Fn.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,Fn)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);r=qn(this,p,e,n,c,l,u,a,d,f),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);r=qn(this,a,e,n,c,l,u,i,s,f),r&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;r=qn(this,p,e,n,c,l,u,a,s,d),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;r=qn(this,a,e,n,c,l,u,i,o,d),r&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function Kn(e,t,n,r,i,a,o,s){let c;if(c=t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s),c===null)return null;Wn.copy(s),Wn.applyMatrix4(e.matrixWorld);let l=n.ray.origin.distanceTo(Wn);return l<n.near||l>n.far?null:{distance:l,point:Wn.clone(),object:e}}function qn(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,Rn),e.getVertexPosition(c,zn),e.getVertexPosition(l,Bn);let u=Kn(e,t,n,r,Rn,zn,Bn,Un);if(u){let e=new M;bt.getBarycoord(Un,Rn,zn,Bn,e),i&&(u.uv=bt.getInterpolatedAttribute(i,s,c,l,e,new oe)),a&&(u.uv1=bt.getInterpolatedAttribute(a,s,c,l,e,new oe)),o&&(u.normal=bt.getInterpolatedAttribute(o,s,c,l,e,new M),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new M,materialIndex:0};bt.getNormal(Rn,zn,Bn,t.normal),u.face=t,u.barycoord=e}return u}var Jn=class extends we{constructor(e=null,t=1,n=1,i,a,o,s,c,l=r,u=r,d,f){super(null,o,s,c,l,u,i,a,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Yn=class extends we{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Xn=class e extends en{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new Ht(p,3)),this.setAttribute(`normal`,new Ht(m,3)),this.setAttribute(`uv`,new Ht(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}};function Zn(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if($n(i))i.isRenderTargetTexture?(E(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if($n(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function Qn(e){let t={};for(let n=0;n<e.length;n++){let r=Zn(e[n]);for(let e in r)t[e]=r[e]}return t}function $n(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}var er=class extends dn{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new at(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new at(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new oe(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ie,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},tr=class extends er{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:``,PHYSICAL:``},this.type=`MeshPhysicalMaterial`,this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new oe(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return j(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new at(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new at(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new at(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return O(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){O(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:``,PHYSICAL:``},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}};function nr(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function rr(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var ir=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},ar=class extends ir{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:d,endingEnd:d}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case f:i=e,o=2*t-n;break;case p:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case f:a=e,s=2*n-t;break;case p:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},or=class extends ir{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},sr=class extends ir{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},cr=class extends ir{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=dr(n,t,g,y,r);i[p]=lr(x,o,_,b,m)}return i}};function lr(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function ur(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function dr(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=lr(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=ur(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var fr=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=nr(t,this.TimeBufferType),this.values=nr(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:nr(e.times,Array),values:nr(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),rr(e.settings)&&(n.settings={inTangents:nr(e.settings.inTangents,Array),outTangents:nr(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new sr(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new or(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new ar(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new cr(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case s:t=this.InterpolantFactoryMethodDiscrete;break;case c:t=this.InterpolantFactoryMethodLinear;break;case l:t=this.InterpolantFactoryMethodSmooth;break;case u:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return E(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return s;case this.InterpolantFactoryMethodLinear:return c;case this.InterpolantFactoryMethodSmooth:return l;case this.InterpolantFactoryMethodBezier:return u}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;rr(this.settings)&&(pr(this.settings.inTangents,e),pr(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;rr(this.settings)&&(mr(this.settings.inTangents,e),mr(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(D(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(D(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){D(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){D(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&x(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){D(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===l,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,rr(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function pr(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function mr(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}fr.prototype.ValueTypeName=``,fr.prototype.TimeBufferType=Float32Array,fr.prototype.ValueBufferType=Float32Array,fr.prototype.DefaultInterpolation=c;var hr=class extends fr{constructor(e,t,n){super(e,t,n)}};hr.prototype.ValueTypeName=`bool`,hr.prototype.ValueBufferType=Array,hr.prototype.DefaultInterpolation=s,hr.prototype.InterpolantFactoryMethodLinear=void 0,hr.prototype.InterpolantFactoryMethodSmooth=void 0;var gr=class extends fr{constructor(e,t,n,r){super(e,t,n,r)}};gr.prototype.ValueTypeName=`color`;var _r=class extends fr{constructor(e,t,n,r){super(e,t,n,r)}};_r.prototype.ValueTypeName=`number`;var vr=class extends ir{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)se.slerpFlat(i,0,a,c-o,a,c,s);return i}},yr=class extends fr{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new vr(this.times,this.values,this.getValueSize(),e)}};yr.prototype.ValueTypeName=`quaternion`,yr.prototype.InterpolantFactoryMethodSmooth=void 0;var br=class extends fr{constructor(e,t,n){super(e,t,n)}};br.prototype.ValueTypeName=`string`,br.prototype.ValueBufferType=Array,br.prototype.DefaultInterpolation=s,br.prototype.InterpolantFactoryMethodLinear=void 0,br.prototype.InterpolantFactoryMethodSmooth=void 0;var xr=class extends fr{constructor(e,t,n,r){super(e,t,n,r)}};xr.prototype.ValueTypeName=`vector`;let Sr=/* @__PURE__ */ RegExp(`[\\[\\]\\.:\\/]`,`g`),Cr=/* @__PURE__ */ RegExp(`^((?:[^\\[\\]\\.:\\/]+[\\/:])*)([^\\[\\]:\\/]+)?(?:\\.([^\\[\\]\\.:\\/]+)(?:\\[(.+)\\])?)?\\.([^\\[\\]\\.:\\/]+)(?:\\[(.+)\\])?$`),wr=[`material`,`materials`,`bones`,`map`];var Tr=class{constructor(e,t,n){let r=n||Er.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},Er=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(Sr,``)}static parseTrackName(e){let t=Cr.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);wr.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){E(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){D(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){D(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){D(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){D(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){D(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){D(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){D(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){D(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){D(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){D(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Er.Composite=Tr,Er.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},Er.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},Er.prototype.GetterByBindingType=[Er.prototype._getValue_direct,Er.prototype._getValue_array,Er.prototype._getValue_arrayElement,Er.prototype._getValue_toArray],Er.prototype.SetterByBindingTypeAndVersioning=[[Er.prototype._setValue_direct,Er.prototype._setValue_direct_setNeedsUpdate,Er.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Er.prototype._setValue_array,Er.prototype._setValue_array_setNeedsUpdate,Er.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Er.prototype._setValue_arrayElement,Er.prototype._setValue_arrayElement_setNeedsUpdate,Er.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Er.prototype._setValue_fromArray,Er.prototype._setValue_fromArray_setNeedsUpdate,Er.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?E(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);
/**
* @license
* Copyright 2010-2026 Three.js Authors
* SPDX-License-Identifier: MIT
*/
let Dr={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},P={common:{diffuse:{value:/*@__PURE__*/ new at(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:/*@__PURE__*/ new N},alphaMap:{value:null},alphaMapTransform:{value:/*@__PURE__*/ new N},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:/*@__PURE__*/ new N}},envmap:{envMap:{value:null},envMapRotation:{value:/*@__PURE__*/ new N},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:/*@__PURE__*/ new N}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:/*@__PURE__*/ new N}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:/*@__PURE__*/ new N},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:/*@__PURE__*/ new N},normalScale:{value:/*@__PURE__*/ new oe(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:/*@__PURE__*/ new N},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:/*@__PURE__*/ new N}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:/*@__PURE__*/ new N}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:/*@__PURE__*/ new N}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:/*@__PURE__*/ new at(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:/*@__PURE__*/ new at(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:/*@__PURE__*/ new N},alphaTest:{value:0},uvTransform:{value:/*@__PURE__*/ new N}},sprite:{diffuse:{value:/*@__PURE__*/ new at(0xffffff)},opacity:{value:1},center:{value:/*@__PURE__*/ new oe(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:/*@__PURE__*/ new N},alphaMap:{value:null},alphaMapTransform:{value:/*@__PURE__*/ new N},alphaTest:{value:0}}},Or={basic:{uniforms:/*@__PURE__*/ Qn([P.common,P.specularmap,P.envmap,P.aomap,P.lightmap,P.fog]),vertexShader:Dr.meshbasic_vert,fragmentShader:Dr.meshbasic_frag},lambert:{uniforms:/*@__PURE__*/ Qn([P.common,P.specularmap,P.envmap,P.aomap,P.lightmap,P.emissivemap,P.bumpmap,P.normalmap,P.displacementmap,P.fog,P.lights,{emissive:{value:/*@__PURE__*/ new at(0)},envMapIntensity:{value:1}}]),vertexShader:Dr.meshlambert_vert,fragmentShader:Dr.meshlambert_frag},phong:{uniforms:/*@__PURE__*/ Qn([P.common,P.specularmap,P.envmap,P.aomap,P.lightmap,P.emissivemap,P.bumpmap,P.normalmap,P.displacementmap,P.fog,P.lights,{emissive:{value:/*@__PURE__*/ new at(0)},specular:{value:/*@__PURE__*/ new at(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Dr.meshphong_vert,fragmentShader:Dr.meshphong_frag},standard:{uniforms:/*@__PURE__*/ Qn([P.common,P.envmap,P.aomap,P.lightmap,P.emissivemap,P.bumpmap,P.normalmap,P.displacementmap,P.roughnessmap,P.metalnessmap,P.fog,P.lights,{emissive:{value:/*@__PURE__*/ new at(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Dr.meshphysical_vert,fragmentShader:Dr.meshphysical_frag},toon:{uniforms:/*@__PURE__*/ Qn([P.common,P.aomap,P.lightmap,P.emissivemap,P.bumpmap,P.normalmap,P.displacementmap,P.gradientmap,P.fog,P.lights,{emissive:{value:/*@__PURE__*/ new at(0)}}]),vertexShader:Dr.meshtoon_vert,fragmentShader:Dr.meshtoon_frag},matcap:{uniforms:/*@__PURE__*/ Qn([P.common,P.bumpmap,P.normalmap,P.displacementmap,P.fog,{matcap:{value:null}}]),vertexShader:Dr.meshmatcap_vert,fragmentShader:Dr.meshmatcap_frag},points:{uniforms:/*@__PURE__*/ Qn([P.points,P.fog]),vertexShader:Dr.points_vert,fragmentShader:Dr.points_frag},dashed:{uniforms:/*@__PURE__*/ Qn([P.common,P.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Dr.linedashed_vert,fragmentShader:Dr.linedashed_frag},depth:{uniforms:/*@__PURE__*/ Qn([P.common,P.displacementmap]),vertexShader:Dr.depth_vert,fragmentShader:Dr.depth_frag},normal:{uniforms:/*@__PURE__*/ Qn([P.common,P.bumpmap,P.normalmap,P.displacementmap,{opacity:{value:1}}]),vertexShader:Dr.meshnormal_vert,fragmentShader:Dr.meshnormal_frag},sprite:{uniforms:/*@__PURE__*/ Qn([P.sprite,P.fog]),vertexShader:Dr.sprite_vert,fragmentShader:Dr.sprite_frag},background:{uniforms:{uvTransform:{value:/*@__PURE__*/ new N},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Dr.background_vert,fragmentShader:Dr.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:/*@__PURE__*/ new N}},vertexShader:Dr.backgroundCube_vert,fragmentShader:Dr.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Dr.cube_vert,fragmentShader:Dr.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Dr.equirect_vert,fragmentShader:Dr.equirect_frag},distance:{uniforms:/*@__PURE__*/ Qn([P.common,P.displacementmap,{referencePosition:{value:/*@__PURE__*/ new M},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Dr.distance_vert,fragmentShader:Dr.distance_frag},shadow:{uniforms:/*@__PURE__*/ Qn([P.lights,P.fog,{color:{value:/*@__PURE__*/ new at(0)},opacity:{value:1}}]),vertexShader:Dr.shadow_vert,fragmentShader:Dr.shadow_frag}};Or.physical={uniforms:/*@__PURE__*/ Qn([Or.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:/*@__PURE__*/ new N},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:/*@__PURE__*/ new N},clearcoatNormalScale:{value:/*@__PURE__*/ new oe(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:/*@__PURE__*/ new N},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:/*@__PURE__*/ new N},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:/*@__PURE__*/ new N},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:/*@__PURE__*/ new N},sheen:{value:0},sheenColor:{value:/*@__PURE__*/ new at(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:/*@__PURE__*/ new N},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:/*@__PURE__*/ new N},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:/*@__PURE__*/ new N},transmissionSamplerSize:{value:/*@__PURE__*/ new oe},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:/*@__PURE__*/ new N},attenuationDistance:{value:0},attenuationColor:{value:/*@__PURE__*/ new at(0)},specularColor:{value:/*@__PURE__*/ new at(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:/*@__PURE__*/ new N},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:/*@__PURE__*/ new N},anisotropyVector:{value:/*@__PURE__*/ new oe},anisotropyMap:{value:null},anisotropyMapTransform:{value:/*@__PURE__*/ new N}}]),vertexShader:Dr.meshphysical_vert,fragmentShader:Dr.meshphysical_frag},(/* @__PURE__ */ new N()).set(-1,0,0,0,1,0,0,0,1),(/* @__PURE__ */ new N()).set(-1,0,0,0,1,0,0,0,1),new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var kr=(function(){var e=`b9H79Tebbbe:6eO9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gouuuuuue999Gvuuuuueu9Gzuuuuuuuuuuu99uuuub9Gquuuuuuu99uueu9GPuuuuuuuuuuu99uueu9Gquuuuuuuu99ueu9Gruuuuuu99eu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9Gluuuub9GiuuueuiLQdilvorlwDiqkxmPszbHHbelve9Weiiviebeoweuecj:Gdkr:Bdxo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95bw8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bD8A9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9O9v9W9K9HtWbqQ9TW79O9V9Wt9F79P9T9W29P9M959t29V9W9W95bkX9TW79O9V9Wt9F79P9T9W29P9M959qV919UWbxQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bmX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2WbPa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbs59TW79O9V9Wt9F9NW9UWV9HtW9q9V79Pt9P9V9U9sW9T9H9Wbzl79IV9RbHDwebcekdCXq;y;WeQdbk;r:herYue99iuY99Xue9:D998Jjjjjbcj;sb9Rgs8Kjjjjbcbhzasc:Cefcbc;Kbz:tjjjb8AdnabaeSmbabaeadcdtzMjjjb8AkdnamcdGTmbalcrfci4cbyd1:H:cjbHjjjjbbhHasc:Cefasyd;8egecdtfaHBdbasaecefBd;8ecbhlcbhednadTmbabheadhOinaHaeydbci4fcb86bbaeclfheaOcufgOmbkcbhlabheadhOinaHaeydbgAci4fgCaCRbbgCceaAcrGgAtV86bbaCcu7aA4ceGalfhlaeclfheaOcufgOmbkcualcdtalcFFFFi0Ehekaecbyd1:H:cjbHjjjjbbhzasc:Cefasyd;8egecdtfazBdbasaecefBd;8ealcd4alfhOcehHinaHgecethHaeaO6mbkcbhXcuaecdtgOaecFFFFi0Ecbyd1:H:cjbHjjjjbbhHasc:Cefasyd;8egAcdtfaHBdbasaAcefBd;8eaHcFeaOz:tjjjbhQdnadTmbaecufhLcbhKindndnaQabaKcdtfgYydbgAc:v;t;h;Ev2aLGgOcdtfgCydbgHcuSmbceheinazaHcdtfydbaASmdaOaefhHaecefheaQaHaLGgOcdtfgCydbgHcu9hmbkkazaXcdtfaABdbaCaXBdbaXhHaXcefhXkaYaHBdbaKcefgKad9hmbkkaQcbyd:m:H:cjbH:bjjjbbasasyd;8ecufBd;8ekcbh8AcualcefgecdtaecFFFFi0Ecbyd1:H:cjbHjjjjbbhLasc:Cefasyd;8egecdtfaLBdbasaLBdNeasaecefBd;8ecuadcitadcFFFFe0Ecbyd1:H:cjbHjjjjbbhEasc:Cefasyd;8egecdtfaEBdbasaEBd:yeasaecefBd;8eascNefabadalcbz:cjjjbcualcdtgealcFFFFi0Eg3cbyd1:H:cjbHjjjjbbhOasc:Cefasyd;8egHcdtfaOBdbasaHcefBd;8ea3cbyd1:H:cjbHjjjjbbhQasc:Cefasyd;8egHcdtfaQBdbasaHcefBd;8eaOaQaialavazasc:Cefz:djjjbalcbyd1:H:cjbHjjjjbbhYasc:Cefasyd;8egHcdtfaYBdbasaHcefBd;8ea3cbyd1:H:cjbHjjjjbbhHasc:Cefasyd;8egAcdtfaHBdbasaAcefBd;8ea3cbyd1:H:cjbHjjjjbbhAasc:Cefasyd;8egCcdtfaABdbasaCcefBd;8eaHcFeaez:tjjjbh5aAcFeaez:tjjjbh8EdnalTmbindnaLa8AgAcefg8AcdtfydbgCaLaAcdtgefydbgHSmbaCaH9Rh8FaEaHcitfhaa8Eaefhha5aefhKcbhCindndnaaaCcitfydbgXaA9hmbaKaABdbahaABdbxekdnaLaXcdtggfgeclfydbgHaeydbgeSmbaHae9RhHaEaecitfheinaeydbaASmdaecwfheaHcufgHmbkka8EagfgeaAaXaeydbcuSEBdbaKaXaAaKydbcuSEBdbkaCcefgCa8F9hmbkka8Aal9hmbkaOhHaQhAa5hXa8EhCcbheindndnaeaHydbgK9hmbdnaeaAydbgK9hmbaXydbhKdnaCydbg8Fcu9hmbaKcu9hmbaYaefcb86bbxikdna8FcuSmbaKcuSmbaea8FSmbaOa8FcdtfydbaOaKcdtfydb9hmbaYaefcd86bbxikaYaefhadnaea8FSmbaeaKSmbaace86bbxikaacl86bbxdkdnaeaQaKcdtg8Ffydb9hmbdnaCydbgacuSmbaeaaSmbaXydbggcuSmbaeagSmba8Ea8FfydbghcuSmbahaKSmba5a8Ffydbg8FcuSmba8FaKSmbdnaOaacdtfydbgKaOa8Fcdtfydb9hmbaKaOagcdtfydbg8FSmba8FaOahcdtfydb9hmbaYaefcd86bbxlkaYaefcl86bbxikaYaefcl86bbxdkaYaefcl86bbxekaYaefaYaKfRbb86bbkaHclfhHaAclfhAaXclfhXaCclfhCalaecefge9hmbkdnamcaGTmbcbh8JindndnaYa8Jfg8KRbbg8Lc9:fPibebekdndndnaOa8Jcdtfydbgea8J9hmbdnaqmbcbh8FxdkdnazTmbcbh8Fa8JheinaqazaecdtgefydbfRbbce4a8FVceGh8FaQaefydbgea8J9hmbxikkcbh8Fa8JheinaqaefRbbce4a8FVceGh8FaQaecdtfydbgea8J9hmbxdkkaYaefRbbhexeka8JheindnaLaecdtg8AfgeclfydbgHaeydbgeSmbaHae9RhgaEaecitfhhaOa8AfhacbhKinahaKcitfydbgXhednindnaLaecdtgCfgeclfydbgHaeydbgeSmbaHae9RhHaEaecitfheaaydbhAdninaOaeydbcdtfydbaASmeaecwfheaHcufgHTmdxbkkcbhexdkaQaCfydbgeaX9hmbkceheka8FaeVh8FaKcefgKag9hmbkkaQa8Afydbgea8J9hmbka8Lcia8FceGEheka8Kae86bbka8Jcefg8Jal9hmbkkdnaqTmbdndnazTmbazheaOhHalhAindnaqaeydbfRbbceGTmbaYaHydbfcl86bbkaeclfheaHclfhHaAcufgAmbxdkkaqheaOhHalhAindnaeRbbceGTmbaYaHydbfcl86bbkaecefheaHclfhHaAcufgAmbkkaOhealhAaYhHindnaYaeydbfRbbcl9hmbaHcl86bbkaeclfheaHcefhHaAcufgAmbkkamceGTmbaYhealhHindnaeRbbce9hmbaecl86bbkaecefheaHcufgHmbkkcbh8Mcualcx2alc;v:Q;v:Qe0Ecbyd1:H:cjbHjjjjbbh8Nasc:Cefasyd;8egecdtfa8NBdbasaecefBd;8eascbBd:qeas9cb83i1ea8Naialavazasc1efz:ejjjbhydndnaDmbcbh8PcbhCxekcbhCawhecbhHindnaeIdbJbbbb9ETmbasaCcdtfaHBdbaCcefhCkaeclfheaDaHcefgH9hmbkcuaCal2gecdtaecFFFFi0Ecbyd1:H:cjbHjjjjbbh8Pasc:Cefasyd;8egecdtfa8PBdbasaecefBd;8ealTmbdnaCmbcbhCxekarcd4hgdnazTmbaCcdthhcbh8Fa8Phainaoaza8Fcdtfydbag2cdtfhKasheaahHaChAinaHaKaeydbcdtgXfIdbawaXfIdbNUdbaeclfheaHclfhHaAcufgAmbkaaahfhaa8Fcefg8Fal9hmbxdkkaCcdthhcbh8Fa8Phainaoa8Fag2cdtfhKasheaahHaChAinaHaKaeydbcdtgXfIdbawaXfIdbNUdbaeclfheaHclfhHaAcufgAmbkaaahfhaa8Fcefg8Fal9hmbkkcualc8S2gHalc;D;O;f8U0EgXcbyd1:H:cjbHjjjjbbheasc:Cefasyd;8egAcdtfaeBdbasaAcefBd;8eaecbaHz:tjjjbhIcbh8RcbhgdnaCTmbcbh8MaXcbyd1:H:cjbHjjjjbbhgasc:Cefasyd;8egecdtfagBdbasaecefBd;8eagcbaHz:tjjjb8AcuaCal2gecltgHaecFFFFb0Ecbyd1:H:cjbHjjjjbbh8Rasc:Cefasyd;8egecdtfa8RBdbasaecefBd;8ea8RcbaHz:tjjjb8AamcjjjjdGTmbcualcltgealcFFFFb0Ecbyd1:H:cjbHjjjjbbh8Masc:Cefasyd;8egHcdtfa8MBdbasaHcefBd;8ea8Mcbaez:tjjjb8AkdnadTmbcbhKabhHina8NaHclfydbg8Fcx2fgeIdba8NaHydbgacx2fgAIdbg8S:tgRa8NaHcwfydbghcx2fgXIdlaAIdlg8U:tg8VNaeIdla8U:tg8WaXIdba8S:tg8XN:tg8Ya8YNa8WaXIdwaAIdwg8Z:tg80NaeIdwa8Z:tg8Wa8VN:tg81a81Na8Wa8XNaRa80N:tg80a80NMMg8V:rhBa8Yh8Xa80h8Wa81hRdna8VJbbbb9EgATmba8YaB:vh8Xa80aB:vh8Wa81aB:vhRkaIaOaacdtfydbgXc8S2fgeaRaB:rg8VaRNNg83aeIdbMUdbaea8Wa8Va8WNgUNg85aeIdlMUdlaea8Xa8Va8XNg86Ng87aeIdwMUdwaeaRaUNgUaeIdxMUdxaea86aRNg88aeIdzMUdzaea8Wa86Ng89aeIdCMUdCaeaRa8Va8Xa8ZNaRa8SNa8Ua8WNMM:mg8:Ng86NgRaeIdKMUdKaea8Wa86Ng8WaeId3MUd3aea8Xa86Ng8XaeIdaMUdaaea86a8:Ng86aeId8KMUd8Kaea8VaeIdyMUdyaIaOa8Fcdtfydbg8Fc8S2fgea83aeIdbMUdbaea85aeIdlMUdlaea87aeIdwMUdwaeaUaeIdxMUdxaea88aeIdzMUdzaea89aeIdCMUdCaeaRaeIdKMUdKaea8WaeId3MUd3aea8XaeIdaMUdaaea86aeId8KMUd8Kaea8VaeIdyMUdyaIaOahcdtfydbgac8S2fgea83aeIdbMUdbaea85aeIdlMUdlaea87aeIdwMUdwaeaUaeIdxMUdxaea88aeIdzMUdzaea89aeIdCMUdCaeaRaeIdKMUdKaea8WaeId3MUd3aea8XaeIdaMUdaaea86aeId8KMUd8Kaea8VaeIdyMUdydna8MTmbdnaATmba8YaB:vh8Ya80aB:vh80a81aB:vh81ka8MaXcltfgeaBJbbbZNgRa80Ng8VaeIdlMUdlaeaRa8YNg8WaeIdwMUdwaeaRa81Ng8XaeIdbMUdbaeaRa8S:ma81Na8Ua80N:ta8Za8YN:tNgRaeIdxMUdxa8Ma8Fcltfgea8VaeIdlMUdlaea8WaeIdwMUdwaea8XaeIdbMUdbaeaRaeIdxMUdxa8Maacltfgea8VaeIdlMUdlaea8WaeIdwMUdwaea8XaeIdbMUdbaeaRaeIdxMUdxkaHcxfhHaKcifgKad6mbkkdnalTmbJq;x8J88J;n;m;m89J:v:;;w8ZamczGEamc;abGEh80cbhHaOhXazhKaIhea8NhAindnaHaXydb9hmbaHh8FdnazTmbaKydbh8Fka80hRdnaqTmbJbbjZa80aqa8FfRbbclGEhRkaecxfg8Fa8FIdbJbbbbMUdbaeczfg8Fa8FIdbJbbbbMUdbaecCfg8Fa8FIdbJbbbbMUdbaeaRaecyfg8FIdbg8YNgRaeIdbMUdbaeclfgaaRaaIdbMUdbaecwfgaaRaaIdbMUdbaecKfgaaaIdbaAIdbg8WaRN:tUdbaAcwfIdbh8Vaec3fgaaaIdbaRaAclfIdbg8XN:tUdbaecafgaaaIdbaRa8VN:tUdbaec8KfgaIdbh81a8Fa8YaRMUdbaaa81aRa8Va8VNa8Wa8WNa8Xa8XNMMNMUdbkaXclfhXaKclfhKaec8SfheaAcxfhAalaHcefgH9hmbkkdnadTmbcbh8Aabhainaba8Acdtfh8FcbhHinaYa8FaHc:G:G:cjbfydbcdtfydbgAfRbbhedndnaYaaaHfydbgXfRbbgKc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaKcufcFeGce0mba5aXcdtfydbaA9hmekdnaecufcFeGce0mba8EaAcdtfydbaX9hmekJbbacJbbacJbbbZaecFeGceSEaKcFeGceSEhUdna8Na8FaHc:K:G:cjbfydbcdtfydbcx2fgeIdwa8NaXcx2fgKIdwg86:tg8Sa8NaAcx2fghIdwa86:tg8Xa8XNahIdbaKIdbg8U:tg80a80NahIdlaKIdlg8Z:tg8Va8VNMMg81Na8Xa8Sa8XNaeIdba8U:tg83a80Na8VaeIdla8Z:tg85NMMg8WN:tg8Ya8YNa83a81Na80a8WN:tgRaRNa85a81Na8Va8WN:tg8Wa8WNMMgBJbbbb9ETmba8YaB:rgB:vh8Ya8WaB:vh8WaRaB:vhRkaUa81:rNgBa8Ya86NaRa8UNa8Za8WNMM:mg81Ng87a81Nh88a80a85Na8Va83N:tg81a81Na8Va8SNa8Xa85N:tg8Va8VNa8Xa83Na80a8SN:tg8Xa8XNMMg83:rh80a8Ya87Nh85a8Wa87Nh89aRa87Nh87a8WaBa8YNg8SNh8:a8SaRNhZaRaBa8WNgnNhca8Ya8SNh8Ya8WanNh8WaRaBaRNNh8Sdna83Jbbbb9ETmba81a80:vh81a8Xa80:vh8Xa8Va80:vh8VkaIaOaXcdtfydbc8S2fgeaeIdba8Sa8VaUa80:rNgRa8VNNMg80MUdbaea8Wa8XaRa8XNg8SNMg83aeIdlMUdlaea8Ya81aRa81Ng8WNMg8YaeIdwMUdwaeaca8Va8SNMg8SaeIdxMUdxaeaZa8Wa8VNMgUaeIdzMUdzaea8:a8Xa8WNMg8WaeIdCMUdCaea87a8VaRa81a86Na8Va8UNa8Za8XNMMg86:mNgRNMg8VaeIdKMUdKaea89a8XaRNMg8XaeId3MUd3aea85a81aRNMg81aeIdaMUdaaea88a86aRN:tgRaeId8KMUd8KaeaBaeIdyMUdyaIaOaAcdtfydbc8S2fgea80aeIdbMUdbaea83aeIdlMUdlaea8YaeIdwMUdwaea8SaeIdxMUdxaeaUaeIdzMUdzaea8WaeIdCMUdCaea8VaeIdKMUdKaea8XaeId3MUd3aea81aeIdaMUdaaeaRaeId8KMUd8KaeaBaeIdyMUdykaHclfgHcx9hmbkaacxfhaa8Acifg8Aad6mbkaCTmbcbhainJbbbbh80a8Nabaacdtfgeclfydbg8Fcx2fgHIdwa8Naeydbghcx2fgAIdwg8Z:tg8Va8VNaHIdbaAIdbg83:tg8Wa8WNaHIdlaAIdlg85:tg8Xa8XNMMg8Sa8Naecwfydbg8Acx2fgeIdwa8Z:tg8YNa8Va8YNa8WaeIdba83:tg81Na8XaeIdla85:tgBNMMgRa8VN:tJbbbbJbbjZa8Sa8Ya8YNa81a81NaBaBNMMg8UNaRaRN:tg86:va86Jbbbb9BEg86Nh88a8Ua8VNaRa8YN:ta86Nh89a8SaBNaRa8XN:ta86Nh8:a8Ua8XNaRaBN:ta86NhZa8Sa81NaRa8WN:ta86Nhna8Ua8WNaRa81N:ta86Nhca8WaBNa8Xa81N:tgRaRNa8Xa8YNa8VaBN:tgRaRNa8Va81Na8Wa8YN:tgRaRNMM:rJbbbZNhRa8PahaC2g8JcdtfhHa8Pa8AaC2gDcdtfhAa8Pa8FaC2g8KcdtfhXa8Z:mh9ca85:mhJa83:mh9eascjdfheaChKJbbbbhBJbbbbh86Jbbbbh8SJbbbbh8UJbbbbh8ZJbbbbh83Jbbbbh85Jbbbbh87JbbbbhUinaecwfaRa89aXIdbaHIdbg8Y:tg8XNa88aAIdba8Y:tg81NMg8VNUdbaeclfaRaZa8XNa8:a81NMg8WNUdbaeaRaca8XNana81NMg8XNUdbaecxfaRa9ca8VNaJa8WNa8Ya9ea8XNMMMg8YNUdbaRa8Va8WNNa8ZMh8ZaRa8Va8XNNa8UMh8UaRa8Wa8XNNa8SMh8SaRa8Ya8YNNaUMhUaRa8Va8YNNa87Mh87aRa8Wa8YNNa85Mh85aRa8Xa8YNNa83Mh83aRa8Va8VNNa86Mh86aRa8Wa8WNNaBMhBaRa8Xa8XNNa80Mh80aHclfhHaXclfhXaAclfhAaeczfheaKcufgKmbkagahc8S2fgea80aeIdbMUdbaeaBaeIdlMUdlaea86aeIdwMUdwaea8SaeIdxMUdxaea8UaeIdzMUdzaea8ZaeIdCMUdCaea83aeIdKMUdKaea85aeId3MUd3aea87aeIdaMUdaaeaUaeId8KMUd8KaeaRaeIdyMUdyaga8Fc8S2fgea80aeIdbMUdbaeaBaeIdlMUdlaea86aeIdwMUdwaea8SaeIdxMUdxaea8UaeIdzMUdzaea8ZaeIdCMUdCaea83aeIdKMUdKaea85aeId3MUd3aea87aeIdaMUdaaeaUaeId8KMUd8KaeaRaeIdyMUdyaga8Ac8S2fgea80aeIdbMUdbaeaBaeIdlMUdlaea86aeIdwMUdwaea8SaeIdxMUdxaea8UaeIdzMUdzaea8ZaeIdCMUdCaea83aeIdKMUdKaea85aeId3MUd3aea87aeIdaMUdaaeaUaeId8KMUd8KaeaRaeIdyMUdya8Ra8Jcltfh8FcbhHaChXina8FaHfgeascjdfaHfgAIdbaeIdbMUdbaeclfgKaAclfIdbaKIdbMUdbaecwfgKaAcwfIdbaKIdbMUdbaecxfgeaAcxfIdbaeIdbMUdbaHczfhHaXcufgXmbka8Ra8Kcltfh8FcbhHaChXina8FaHfgeascjdfaHfgAIdbaeIdbMUdbaeclfgKaAclfIdbaKIdbMUdbaecwfgKaAcwfIdbaKIdbMUdbaecxfgeaAcxfIdbaeIdbMUdbaHczfhHaXcufgXmbka8RaDcltfh8FcbhHaChXina8FaHfgeascjdfaHfgAIdbaeIdbMUdbaeclfgKaAclfIdbaKIdbMUdbaecwfgKaAcwfIdbaKIdbMUdbaecxfgeaAcxfIdbaeIdbMUdbaHczfhHaXcufgXmbkaacifgaad6mbkkcbhAdndnamcwGgTmbJbbbbh8ScbhScbh9hcbh9ixekcbhSa3cbyd1:H:cjbHjjjjbbh9iasc:Cefasyd;8egecdtfa9iBdbasaecefBd;8ecua9ialabadaOz:fjjjbgXcltaXcjjjjiGEcbyd1:H:cjbHjjjjbbh9hasc:Cefasyd;8egecdtfa9hBdbasaecefBd;8ea9haXa9ia8Nalz:gjjjbJFFuuh8SaXTmba9hheaXhHinaeIdbgRa8Sa8SaR9EEh8SaeclfheaHcufgHmbkaXhSkdnalTmbaLclfheaLydbhXaYhHalhKcbhAincbaeydbg8FaX9RaHRbbcpeGEaAfhAaHcefhHaeclfhea8FhXaKcufgKmbkaAce4hAkcuadaA9Rcifg6cx2a6c;v:Q;v:Qe0Ecbyd1:H:cjbHjjjjbbh9kasc:Cefasyd;8egecdtfa9kBdbasaecefBd;8ecua6cdta6cFFFFi0Ecbyd1:H:cjbHjjjjbbh0asc:Cefasyd;8egecdtfa0BdbasaecefBd;8ea3cbyd1:H:cjbHjjjjbbh9masc:Cefasyd;8egecdtfa9mBdbasaecefBd;8ealcbyd1:H:cjbHjjjjbbh9nasc:Cefasyd;8egecdtfa9nBdbasaecefBd;8eaxaxNayJbbjZamclGEgZaZN:vh87JbbbbhUdnadak9nmbdna6ci6mbaCclth9oa9kcwfh9pJbbbbh85JbbbbhUinascNefabadalaOz:cjjjbabh8Acbh9qcbh9rinaba9rcdtfhDcbheindnaOa8AaefydbgAcdtghfydbgXaOaDaec:W:G:cjbfydbcdtfydbgHcdtg8JfydbgKSmbaYaHfRbbgacv2aYaAfRbbg8FfRb;a:G:cjbg8La8Fcv2aafg8KRb;a:G:cjbg3VcFeGTmbdnaKaX9nmba8KRb;G:G:cjbcFeGmekdna8FcufcFeGce0mbaaTmba5ahfydbaH9hmekdna8FTmbaacufcFeGce0mba8Ea8JfydbaA9hmeka9ka9qcx2fgXaHaAa3cFeGgKEBdlaXaAaHaKEBdbaXaKa8LGcb9hBdwa9qcefh9qkaeclfgecx9hmbkdna9rcifg9rad9pmba8Acxfh8Aa9qcifa69nmekka9qTmdcbh8KinaIaOa9ka8Kcx2fghydbgKcdtgXfydbg8Ac8S2fgeIdwa8Nahydlg8Fcx2fgHIdwg8WNaeIdzaHIdbg8XNaeIdaMgRaRMMa8WNaeIdlaHIdlg8YNaeIdCa8WNaeId3MgRaRMMa8YNaeIdba8XNaeIdxa8YNaeIdKMgRaRMMa8XNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8V:va8VJbbbb9BEh8VdndnahydwgDmbJFFuuh86xekJbbbbJbbjZaIaOa8Fcdtfydbc8S2fgeIdyg81:va81Jbbbb9BEaeIdwa8NaKcx2fgHIdwg81NaeIdzaHIdbg80NaeIdaMgBaBMMa81NaeIdlaHIdlgBNaeIdCa81NaeId3Mg81a81MMaBNaeIdba80NaeIdxaBNaeIdKMg81a81MMa80NaeId8KMMM:lNh86ka8VaRNhBdnaCTmbagaKc8S2fgAIdwa8WNaAIdza8XNaAIdaMgRaRMMa8WNaAIdla8YNaAIdCa8WNaAId3MgRaRMMa8YNaAIdba8XNaAIdxa8YNaAIdKMgRaRMMa8XNaAId8KMMMhRa8Pa8FaC2gacdtfhHa8RaKaC2g8JcltfheaAIdyh81aChAinaHIdbg8Va8Va81NaecxfIdba8WaecwfIdbNa8XaeIdbNa8YaeclfIdbNMMMg8Va8VM:tNaRMhRaHclfhHaeczfheaAcufgAmbkdndnaDmbJbbbbh8Vxekaga8Fc8S2fgAIdwa8NaKcx2fgeIdwg8XNaAIdzaeIdbg8YNaAIdaMg8Va8VMMa8XNaAIdlaeIdlg81NaAIdCa8XNaAId3Mg8Va8VMMa81NaAIdba8YNaAIdxa81NaAIdKMg8Va8VMMa8YNaAId8KMMMh8Va8Pa8JcdtfhHa8RaacltfheaAIdyh80aChAinaHIdbg8Wa8Wa80NaecxfIdba8XaecwfIdbNa8YaeIdbNa81aeclfIdbNMMMg8Wa8WM:tNa8VMh8VaHclfhHaeczfheaAcufgAmbka8V:lh8VkaBaR:lMhBa86a8VMh86dndndnaYaKfRbbc9:fPddbekaQaXfydbgXaKSmbaOa8Fcdtfydbh8Jindndna5aXcdtgafydbgecuSmbaOaecdtfydba8JSmekdna8EaafydbgecuSmbaOaecdtfydba8JSmeka8FhekagaXc8S2fgAIdwa8Naecx2fgHIdwg8WNaAIdzaHIdbg8XNaAIdaMgRaRMMa8WNaAIdlaHIdlg8YNaAIdCa8WNaAId3MgRaRMMa8YNaAIdba8XNaAIdxa8YNaAIdKMgRaRMMa8XNaAId8KMMMhRa8PaeaC2cdtfhHa8RaXaC2cltfheaAIdyh81aChAinaHIdbg8Va8Va81NaecxfIdba8WaecwfIdbNa8XaeIdbNa8YaeclfIdbNMMMg8Va8VM:tNaRMhRaHclfhHaeczfheaAcufgAmbkaBaR:lMhBaQaafydbgXaK9hmbkkaYa8FfRbbci9hmeaDTmeaQa8FcdtfydbgXa8FSmeindndna5aXcdtgafydbgecuSmbaOaecdtfydba8ASmekdna8EaafydbgecuSmbaOaecdtfydba8ASmekaKhekagaXc8S2fgAIdwa8Naecx2fgHIdwg8WNaAIdzaHIdbg8XNaAIdaMgRaRMMa8WNaAIdlaHIdlg8YNaAIdCa8WNaAId3MgRaRMMa8YNaAIdba8XNaAIdxa8YNaAIdKMgRaRMMa8XNaAId8KMMMhRa8PaeaC2cdtfhHa8RaXaC2cltfheaAIdyh81aChAinaHIdbg8Va8Va81NaecxfIdba8WaecwfIdbNa8XaeIdbNa8YaeclfIdbNMMMg8Va8VM:tNaRMhRaHclfhHaeczfheaAcufgAmbka86aR:lMh86aQaafydbgXa8F9hmbxdkkdna8Ea5a5aXfydba8FSEaQaXfydbgacdtfydbgXcu9hmbaQa8FcdtfydbhXkagaac8S2fgAIdwa8NaXcx2fgeIdwg8WNaAIdzaeIdbg8XNaAIdaMgRaRMMa8WNaAIdlaeIdlg8YNaAIdCa8WNaAId3MgRaRMMa8YNaAIdba8XNaAIdxa8YNaAIdKMgRaRMMa8XNaAId8KMMMhRa8PaXaC2g8AcdtfhHa8RaaaC2g8JcltfheaAIdyh81aChAinaHIdbg8Va8Va81NaecxfIdba8WaecwfIdbNa8XaeIdbNa8YaeclfIdbNMMMg8Va8VM:tNaRMhRaHclfhHaeczfheaAcufgAmbkdndnaDmbJbbbbh8VxekagaXc8S2fgAIdwa8Naacx2fgeIdwg8XNaAIdzaeIdbg8YNaAIdaMg8Va8VMMa8XNaAIdlaeIdlg81NaAIdCa8XNaAId3Mg8Va8VMMa81NaAIdba8YNaAIdxa81NaAIdKMg8Va8VMMa8YNaAId8KMMMh8Va8Pa8JcdtfhHa8Ra8AcltfheaAIdyh80aChAinaHIdbg8Wa8Wa80NaecxfIdba8XaecwfIdbNa8YaeIdbNa81aeclfIdbNMMMg8Wa8WM:tNa8VMh8VaHclfhHaeczfheaAcufgAmbka8V:lh8VkaBaR:lMhBa86a8VMh86kaha86aBa86aB9DgeEUdwahaKa8FaeaDcb9hGgeEBdlaha8FaKaeEBdba8Kcefg8Ka9q9hmbkascjdfcbcj;qbz:tjjjb8Aa9phea9qhHinascjdfaeydbcA4cF8FGgAcFAaAcFA6EcdtfgAaAydbcefBdbaecxfheaHcufgHmbkcbhecbhHinascjdfaefgAydbhXaAaHBdbaXaHfhHaeclfgecj;qb9hmbkcbhea9phHinascjdfaHydbcA4cF8FGgAcFAaAcFA6EcdtfgAaAydbgAcefBdba0aAcdtfaeBdbaHcxfhHa9qaecefge9hmbkadak9RgAci9Uh9sdnalTmbcbhea9mhHinaHaeBdbaHclfhHalaecefge9hmbkkcbh9ta9ncbalz:tjjjbh3aAcO9Uh9ua9sce4h9rcbh8Lcbh8Kdnina9ka0a8Kcdtfydbcx2fg8JIdwgRa879Emea8La9s9pmeJFFuuh8Vdna9ra9q9pmba9ka0a9rcdtfydbcx2fIdwJbb;aZNh8VkdnaRa8V9ETmbaRaU9ETmba8La9u0mdkdna3aOa8JydlgDcdtg9vfg8AydbgAfg9wRbba3aOa8Jydbghcdtg9xfydbgefg9yRbbVmbaYahfRbbh9zdndnaLaecdtfgHclfydbgXaHydbgHSmbaXaH9RhXa8NaAcx2fh8Fa8Naecx2fhaaEaHcitfheindna9maeydbcdtfydbgHaASmba9maeclfydbcdtfydbgKaASmbaHaKSmba8NaKcx2fgKIdba8NaHcx2fgHIdbg8W:tgRaaIdlaHIdlg8X:tg80NaKIdla8X:tg8VaaIdba8W:tgBN:tg8YaRa8FIdla8X:tg86Na8Va8FIdba8W:tg8UN:tg8XNa8VaaIdwaHIdwg81:tg8ZNaKIdwa81:tg8Wa80N:tg80a8Va8FIdwa81:tg83Na8Wa86N:tg8VNa8WaBNaRa8ZN:tg81a8Wa8UNaRa83N:tgRNMMa8Ya8YNa80a80Na81a81NMMa8Xa8XNa8Va8VNaRaRNMMN:rJbbj8:N9FmikaecwfheaXcufgXmbkkdndndndna9zc9:fPdebdkahheina8AydbhAdndna5aecdtgHfydbgecuSmbaOaecdtfydbaASmekdna8EaHfydbgecuSmbaOaecdtfydbaASmekaDheka9maHfaeBdbaQaHfydbgeah9hmbxikkdna8Ea5a5a9xfydbaDSEaQa9xfydbghcdtfydbgecu9hmbaQa9vfydbheka9ma9xfaDBdbaehDka9mahcdtfaDBdbka9yce86bba9wce86bba8JIdwgRaUaUaR9DEhUa9tcefh9tcecda9zceSEa8Lfh8Lxeka9rcefh9rka8Kcefg8Ka9q9hmbkka9tTmddnalTmbcbh8Fcbhhindna9mahcdtgefydbgAahSmbaOaAcdtfydbh8AdnahaOaefydb9hg8JmbaIa8Ac8S2fgeaIahc8S2fgHIdbaeIdbMUdbaeaHIdlaeIdlMUdlaeaHIdwaeIdwMUdwaeaHIdxaeIdxMUdxaeaHIdzaeIdzMUdzaeaHIdCaeIdCMUdCaeaHIdKaeIdKMUdKaeaHId3aeId3MUd3aeaHIdaaeIdaMUdaaeaHId8KaeId8KMUd8KaeaHIdyaeIdyMUdya8MTmba8Ma8Acltfgea8MahcltfgHIdbaeIdbMUdbaeaHIdlaeIdlMUdlaeaHIdwaeIdwMUdwaeaHIdxaeIdxMUdxkaCTmbagaAc8S2fgeagahc8S2gDfgHIdbaeIdbMUdbaeaHIdlaeIdlMUdlaeaHIdwaeIdwMUdwaeaHIdxaeIdxMUdxaeaHIdzaeIdzMUdzaeaHIdCaeIdCMUdCaeaHIdKaeIdKMUdKaeaHId3aeId3MUd3aeaHIdaaeIdaMUdaaeaHId8KaeId8KMUd8KaeaHIdyaeIdyMUdya9oaA2haa8RhHaChXinaHaafgeaHa8FfgAIdbaeIdbMUdbaeclfgKaAclfIdbaKIdbMUdbaecwfgKaAcwfIdbaKIdbMUdbaecxfgeaAcxfIdbaeIdbMUdbaHczfhHaXcufgXmbka8JmbJbbbbJbbjZaIaDfgeIdygR:vaRJbbbb9BEaeIdwa8Na8Acx2fgHIdwgRNaeIdzaHIdbg8VNaeIdaMg8Wa8WMMaRNaeIdlaHIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8VNaeIdxa8WNaeIdKMgRaRMMa8VNaeId8KMMM:lNgRa85a85aR9DEh85ka8Fa9ofh8Fahcefghal9hmbkcbhHa5heindnaeydbgAcuSmbdnaHa9maAcdtgXfydbgA9hmbcuhAa5aXfydbgXcuSmba9maXcdtfydbhAkaeaABdbkaeclfhealaHcefgH9hmbkcbhHa8EheindnaeydbgAcuSmbdnaHa9maAcdtgXfydbgA9hmbcuhAa8EaXfydbgXcuSmba9maXcdtfydbhAkaeaABdbkaeclfhealaHcefgH9hmbkka85aUaCEh85cbhHabhecbhAindnaOa9maeydbcdtfydbg8FcdtfydbgXaOa9maeclfydbcdtfydbgacdtfydbgKSmbaXaOa9maecwfydbcdtfydbg8AcdtfydbghSmbaKahSmbabaHcdtfgXa8FBdbaXcwfa8ABdbaXclfaaBdbaHcifhHkaecxfheaAcifgAad6mbkdndnaTmbaHhdxekdnaHak0mbaHhdxekdna8Sa859FmbaHhdxekJFFuuh8ScbhdabhecbhAindna9ha9iaeydbgXcdtfydbcdtfIdbgRa859ETmbaeclf8Pdbh9AabadcdtfgKaXBdbaKclfa9A83dbaRa8Sa8SaR9EEh8SadcifhdkaecxfheaAcifgAaH6mbkkadak0mbxdkkascNefabadalaOz:cjjjbkdndnadak0mbadhaxekdnaTmbadhaxekdna8Sa879FmbadhaxekcehKina8SJbb;aZNgRa87aRa879DEh8WJbbbbhRdnaSTmba9hheaShHinaeIdbg8VaRa8Va8W9FEaRa8VaR9EEhRaeclfheaHcufgHmbkkJFFuuh8ScbhaabhecbhHindna9ha9iaeydbgAcdtfydbcdtfIdbg8Va8W9ETmbaeclf8Pdbh9AabaacdtfgXaABdbaXclfa9A83dba8Va8Sa8Sa8V9EEh8SaacifhakaecxfheaHcifgHad6mbkdnaKaaad9hVceGmbadhaxdkaRaUaUaR9DEhUaaak9nmecbhKaahda8Sa879FmbkkdnamcjjjjdGTmba9ncbalz:tjjjbh8AdnaaTmbabheaahHina8AaeydbgAfce86bba8AaOaAcdtfydbfce86bbaeclfheaHcufgHmbkkascNefabaaalaOz:cjjjbdndnalTmbcbhXindna8AaXfRbbTmbdnaYaXfRbbgecl0mbceaetcQGmekdnaOaXcdtg8FfydbgeaXSmba8NaXcx2fgHa8Naecx2fgeydwBdwaHae8Pdb83dbxekaIaXc8S2fgKIdygcacJL:3;rUNgRMh87aKIdwg9BaRMh8SaKIdlg9CaRMh8UaKIdbg9DaRMh81aKIdag9EaRa8NaXcx2fg8JIdwg88N:th8ZaKId3g9FaRa8JIdlg89N:th83aKIdKg9Ga8JIdbg8:aRN:th80JbbbbhnaKIdCg9HJbbbbMh85aKIdzg9IJbbbbMhBaKIdxg9JJbbbbMh86dndnaCTmbaXhAinJbbbba87agaAc8S2fgHIdygR:vaRJbbbb9BEhRa8RaAaC2cltfheaHIdaa87Na8ZMh8ZaHId3a87Na83Mh83aHIdKa87Na80Mh80aHIdCa87Na85Mh85aHIdza87NaBMhBaHIdxa87Na86Mh86aHIdwa87Na8SMh8SaHIdla87Na8UMh8UaHIdba87Na81Mh81aChHina8ZaecwfIdbg8VaecxfIdbg8YNaRN:th8Za83aeclfIdbg8Wa8YNaRN:th83a85a8Wa8VNaRN:th85a81aeIdbg8Xa8XNaRN:th81a80a8Xa8YNaRN:th80aBa8Xa8VNaRN:thBa86a8Xa8WNaRN:th86a8Sa8Va8VNaRN:th8Sa8Ua8Wa8WNaRN:th8UaeczfheaHcufgHmbkaQaAcdtfydbgAaX9hmbka8MTmba8MaXcltfgeIdxhxaeIdwh9caeIdlhJaeIdbhRxekJbbbbhxJbbbbh9cJbbbbhJJbbbbhRkaBa81:vg8Wa80Na8Z:ta85aBa86a81:vg8VN:tg8Za8Ua86a8VN:tg8Y:vg8Xa8Va80Na83:tg8UN:th83a9caRa8WN:taJaRa8VN:tg86a8XN:tg85a8SaBa8WN:ta8Za8XN:tgB:vg8S:mh8Za86a8Y:vg9c:mhJdnJbbbbaRaRa81:vg9eN:ta86a9cN:ta85a8SN:tg86:la87J:983:g81NgR9ETmba8Za83NaJa8UNa9ea80Nax:tMMa86:vhnka81:laR9ETmba8Y:laR9ETmbaB:laR9ETmba9e:manNa8W:ma8ZanNa83aB:vMgBNa8V:maJanNa8X:maBNa8Ua8Y:vMMg85Na80:ma81:vMMMh87aLa8FfgeclfydbgHaeydbge9RhhaEaecitfh8FJbbbbhRdnaHaeSgDmbJbbbbhRa8FheahhAina8Naeclfydbcx2fgHIdwa88:tg8Va8VNaHIdba8::tg8Va8VNaHIdla89:tg8Va8VNMMg8Va8Naeydbcx2fgHIdwa88:tg8Wa8WNaHIdba8::tg8Wa8WNaHIdla89:tg8Wa8WNMMg8WaRaRa8W9DEgRaRa8V9DEhRaecwfheaAcufgAmbkaR:rgRaRNhRkaBa88:tg8Va8VNa87a8::tg8Va8VNa85a89:tg8Va8VNMMaR9EmbaKId8KhndnaDmbina8Na8Fclfydbcx2fgeIdba8Na8Fydbcx2fgHIdbg8W:tgRa89aHIdlg8X:tg80NaeIdla8X:tg8Va8:a8W:tg86N:tg8YaRa85a8X:tg8SNa8Va87a8W:tg8UN:tg8XNa8Va88aHIdwg81:tg8ZNaeIdwa81:tg8Wa80N:tg80a8VaBa81:tg83Na8Wa8SN:tg8VNa8Wa86NaRa8ZN:tg81a8Wa8UNaRa83N:tgRNMMa8Ya8YNa80a80Na81a81NMMa8Xa8XNa8Va8VNaRaRNMMN:rJbbj8:N9Fmda8Fcwfh8FahcufghmbkkJbbbbJbbjZac:vacJbbbb9BEgRa9BaBNa9Ia87Na9EMg8Va8VMMaBNa9Ca85Na9HaBNa9FMg8Va8VMMa85Na9Da87Na9Ja85Na9GMg8Va8VMMa87NanMMM:lNaRa9Ba88Na9Ia8:Na9EMg8Va8VMMa88Na9Ca89Na9Ha88Na9FMg8Va8VMMa89Na9Da8:Na9Ja89Na9GMg8Va8VMMa8:NanMMM:lNJbb;aZNJ:983:g81M9Emba8JaBUdwa8Ja85Udla8Ja87UdbkaXcefgXal9hmbkdnaCmbcbhCxdkcbhXindna8AaXfRbbTmbaOaXcdtgefydbaX9hmbaYaXfhhaQaefh8Ja8NaXcx2fhAa8PaXaC2cdtfhDcbhEincuhLdnahRbbci9hmbaXhLa8JydbgeaXSmba8PaEcdtgHfhKaDaHfIdbhRaXhLinaLhHcuhLdnaKaeaC2cdtfIdbaR9CmbaHcuSmbaHhLagaec8S2fIdyagaHc8S2fIdy9ETmbaehLkaQaecdtfydbgeaX9hmbkka8PaEcdtfhKa8RaEcltfh8FaXheinaKaeaC2cdtfJbbbbJbbjZagaeaLaLcuSEgHc8S2fIdygR:vaRJbbbb9BEa8FaHaC2cltfgHIdwaAIdwNaHIdbaAIdbNaHIdlaAIdlNMMaHIdxMNUdbaQaecdtfydbgeaX9hmbkaEcefgEaC9hmbkkaXcefgXal9hmbxdkkaCmbcbhCkaiavaoarawaCala8Na8Pazasayasc1efaYa8Aaqz:hjjjbkdnamcjjjjlGTmbazmbaaTmbabhecbhLinaYaeydbgAfRbbc3thQaecwfgXydbhHcjjjj94hCdna5aAcdtgEfydbaeclfgKydbgOSmbcjjjj94cba8EaOcdtfydbaASEhCkaeaQaCVaAVBdbaYaOfRbbc3th8Fcjjjj94hCcjjjj94hQdna5aOcdtfydbaHSmbcjjjj94cba8EaHcdtfydbaOSEhQkaKa8FaQVaOVBdbaYaHfRbbc3thOdna5aHcdtfydbaASmbcjjjj94cba8EaEfydbaHSEhCkaXaOaCVaHVBdbaecxfheaLcifgLaa6mbkkdnazTmbaaTmbaaheinabazabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaZaU:rNUdbkdnasyd;8egHTmbaHcdtasc:Ceffc98fheinaeydbcbyd:m:H:cjbH:bjjjbbaec98fheaHcufgHmbkkascj;sbf8Kjjjjbaak;Yieouabydlhvabydbclfcbaicdtz:tjjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd1:H:cjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:tjjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd:m:H:cjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkabclfhbawclfhwaiaDcefgD9hmbkkk;:odvuv998Jjjjjbca9Rgocbyd1:G:cjbBdKaocb8Pdj:G:cjb83izaocbydN:G:cjbBdwaocb8Pd:m:G:cjb83ibdnadTmbaicd4hrdnabmbdnalTmbcbhwinaealawcdtfydbar2cdtfhDcbhiinaoczfaifgqaDaifIdbgkaqIdbgxaxak9EEUdbaoaifgqakaqIdbgxaxak9DEUdbaiclfgicx9hmbkawcefgwad9hmbxikkarcdthwcbhDincbhiinaoczfaifgqaeaifIdbgkaqIdbgxaxak9EEUdbaoaifgqakaqIdbgxaxak9DEUdbaiclfgicx9hmbkaeawfheaDcefgDad9hmbxdkkdnalTmbcbhwinabawcx2fgiaealawcdtfydbar2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinaoczfaifgqaDaifIdbgkaqIdbgxaxak9EEUdbaoaifgqakaqIdbgxaxak9DEUdbaiclfgicx9hmbkawcefgwad9hmbxdkkarcdthlcbhwaehDinabawcx2fgiaeawar2cdtfgqIdbUdbaiaqIdlUdlaiaqIdwUdwcbhiinaoczfaifgqaDaifIdbgkaqIdbgxaxak9EEUdbaoaifgqakaqIdbgxaxak9DEUdbaiclfgicx9hmbkaDalfhDawcefgwad9hmbkkJbbbbaoIdbaoIdzgx:tgkakJbbbb9DEgkaoIdlaoIdCgm:tgPaPak9DEgkaoIdwaoIdKgP:tgsasak9DEhsdnabTmbadTmbJbbbbJbbjZas:vasJbbbb9BEhkinabakabIdbax:tNUdbabclfgoakaoIdbam:tNUdbabcwfgoakaoIdbaP:tNUdbabcxfhbadcufgdmbkkdnavTmbavaPUdwavamUdlavaxUdbkask:WlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvyd:G:G:cjbcdtfydbcdtfydbhodnalawavfydbcdtfydbgqabaqcdtfgkydbgvSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnaoabaocdtfgkydbgvSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnaxabavfgDydbgvSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhkabhvcbhoindndnaoalydbgq9hmbdnaoavydbgq9hmbavakBdbakcefhkxdkavabaqcdtfydbBdbxekavabaqcdtfydbBdbkalclfhlavclfhvaeaocefgo9hmbkakk;jiilud99euabcbaecltz:tjjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakaqakIdlMUdlakaDakIdwMUdwakakIdxJbbjZMUdxaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhkaehrinakcxfgoIdbhDaocbBdbakakIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbakclfgoaDaoIdbNUdbakcwfgoaDaoIdbNUdbakczfhkarcufgrmbkkdnalTmbinavadydbcltfgkaicwfIdbakIdw:tgDaDNaiIdbakIdb:tgDaDNaiclfIdbakIdl:tgDaDNMMgDakIdxgqaqaD9DEUdxadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhkinabakIdbUdbakczfhkabclfhbaecufgembkkk:moerudnaoTmbaecd4hzdnavTmbaicd4hHavcdthOcbhAindnaPaAfRbbTmbaAhednaDTmbaDaAcdtfydbhekdnasTmbasaefRbbceGmekdnamaAfRbbclSmbabaeaz2cdtfgiaraAcx2fgCIdbakNaxIdbMUdbaiaCIdlakNaxIdlMUdlaiaCIdwakNaxIdwMUdwkadaeaH2cdtfhXaqheawhiavhCinaXaeydbcdtgQfaiIdbalaQfIdb:vUdbaeclfheaiclfhiaCcufgCmbkkawaOfhwaAcefgAao9hmbxdkkdnasmbcbheaDhiindnaPaefRbbTmbaehCdnaDTmbaiydbhCkamaefRbbclSmbabaCaz2cdtfgCarIdbakNaxIdbMUdbaCarclfIdbakNaxIdlMUdlaCarcwfIdbakNaxIdwMUdwkaiclfhiarcxfhraoaecefge9hmbxdkkdnaDTmbindnaPRbbTmbasaDydbgefRbbceGmbamRbbclSmbabaeaz2cdtfgearIdbakNaxIdbMUdbaearclfIdbakNaxIdlMUdlaearcwfIdbakNaxIdwMUdwkaPcefhPaDclfhDamcefhmarcxfhraocufgombxdkkazcdthicbheindnaPaefRbbTmbasaefRbbceGmbamaefRbbclSmbabarIdbakNaxIdbMUdbabclfarclfIdbakNaxIdlMUdbabcwfarcwfIdbakNaxIdwMUdbkarcxfhrabaifhbaoaecefge9hmbkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbkRbababaeadaialavaoarawaDaqakaxcjjjjdVamz:bjjjbk:g8Koque99due99duq998Jjjjjbc;Wb9Rgq8Kjjjjbcbhkaqcxfcbc;Kbz:tjjjb8Aaqcualcx2alc;v:Q;v:Qe0Ecbyd1:H:cjbHjjjjbbgxBdxaqceBd2axaialavcbcbz:ejjjb8AaqcualcdtalcFFFFi0Egmcbyd1:H:cjbHjjjjbbgiBdzaqcdBd2dndnJFF959eJbbjZawJbbjZawJbbjZ9DE:vawJ9VO:d869DEgw:lJbbb9p9DTmbaw:OhPxekcjjjj94hPkadci9Uhsarco9UhzdndnaombaPcd9imekdnalTmbaPcuf:YhwdnaoTmbcbhvaihHaxhOindndnaoavfRbbceGTmbavcjjjjlVhAxekdndnaOclfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhAxekcjjjj94hAkaAcqthAdndnaOcwfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaAaXVhAdndnaOIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaAaXcCtVhAkaHaABdbaHclfhHaOcxfhOalavcefgv9hmbxdkkaxhvaihOalhHindndnavIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhAxekcjjjj94hAkaAcCthAdndnavclfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaXcqtaAVhAdndnavcwfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaOaAaXVBdbavcxfhvaOclfhOaHcufgHmbkkadTmbcbhkaehvcbhOinakaiavclfydbcdtfydbgHaiavcwfydbcdtfydbgA9haiavydbcdtfydbgXaH9haXaA9hGGfhkavcxfhvaOcifgOad6mbkkarci9UhQdndnaz:Z:rJbbbZMgw:lJbbb9p9DTmbaw:Ohvxekcjjjj94hvkaQ:ZhLcbhKc:bwhzdninakaQ9pmeazaP9Rcd9imeavazcufgOavaO9iEaPcefavaP9kEhYdnalTmbaYcuf:YhwdnaoTmbcbhOaihHaxhvindndnaoaOfRbbceGTmbaOcjjjjlVhAxekdndnavclfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhAxekcjjjj94hAkaAcqthAdndnavcwfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaAaXVhAdndnavIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaAaXcCtVhAkaHaABdbaHclfhHavcxfhvalaOcefgO9hmbxdkkaxhvaihOalhHindndnavIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhAxekcjjjj94hAkaAcCthAdndnavclfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaXcqtaAVhAdndnavcwfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaOaAaXVBdbavcxfhvaOclfhOaHcufgHmbkkcbhOdnadTmbaehvcbhHinaOaiavclfydbcdtfydbgAaiavcwfydbcdtfydbgX9haiavydbcdtfydbgraA9haraX9hGGfhOavcxfhvaHcifgHad6mbkkdnas:ZgCaL:taY:Ygwaz:Y:tg8ANak:ZgEaO:Zg3:tNaEaL:tawaP:Y:tg5Na3aC:tNMg8EJbbbb9BmbaCaE:ta5a8Aa3aL:tNNNa8E:vawMhwkdndnaOaQ0mbaOhkaYhPxekaOhsaYhzkdndnaKcl0mbdnawJbbbZMgw:lJbbb9p9DTmbaw:Ohvxdkcjjjj94hvxekaPazfcd9ThvkaKcefgKcs9hmbkkdndndnakmbJbbjZhwcbhOcdhvaDmexdkalcd4alfhHcehOinaOgvcethOavaH6mbkcbhOaqcuavcdtgYavcFFFFi0Ecbyd1:H:cjbHjjjjbbgKBdCaqciBd2aqamcbyd1:H:cjbHjjjjbbgzBdKaqclBd2dndndndnalTmbaPcuf:YhwaoTmecbhOaihAaxhHindndnaoaOfRbbceGTmbaOcjjjjlVhXxekdndnaHclfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaXcqthXdndnaHcwfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:Ohrxekcjjjj94hrkaXarVhXdndnaHIdbawNJbbbZMgC:lJbbb9p9DTmbaC:Ohrxekcjjjj94hrkaXarcCtVhXkaAaXBdbaAclfhAaHcxfhHalaOcefgO9hmbxikkaKcFeaYz:tjjjb8AcbhPcbhvxdkaxhOaihHalhAindndnaOIdbawNJbbbZMgC:lJbbb9p9DTmbaC:OhXxekcjjjj94hXkaXcCthXdndnaOclfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:Ohrxekcjjjj94hrkarcqtaXVhXdndnaOcwfIdbawNJbbbZMgC:lJbbb9p9DTmbaC:Ohrxekcjjjj94hrkaHaXarVBdbaOcxfhOaHclfhHaAcufgAmbkkaKcFeaYz:tjjjbhravcufhocbhPcbhYindndndnaraiaYcdtgKfydbgAcm4aA7c:v;t;h;Ev2gvcs4av7aoGgHcdtfgXydbgOcuSmbcehvinaiaOcdtgOfydbaASmdaHavfhOavcefhvaraOaoGgHcdtfgXydbgOcu9hmbkkaXaYBdbaPhvaPcefhPxekazaOfydbhvkazaKfavBdbaYcefgYal9hmbkcuaPc8S2gOaPc;D;O;f8U0EhvkcbhXaqavcbyd1:H:cjbHjjjjbbgvBd3aqcvBd2avcbaOz:tjjjbhOdnadTmbaehiinaxaiclfydbgrcx2fgvIdbaxaiydbgocx2fgHIdbg3:tgCaxaicwfydbgYcx2fgAIdlaHIdlg8A:tgwNavIdla8A:tgEaAIdba3:tg8EN:tgLaLNaEaAIdwaHIdwg5:tg8FNavIdwa5:tgEawN:tgwawNaEa8ENaCa8FN:tgCaCNMMg8E:rhEJbbnnJbbjZazaocdtfydbgvazarcdtfydbgASavazaYcdtfydbgrSGgHEh8Fdna8EJbbbb9ETmbaLaE:vhLaCaE:vhCawaE:vhwkaOavc8S2fgvavIdbawa8FaE:rNgEawNNg8FMUdbavaCaEaCNgaNghavIdlMUdlavaLaEaLNg8ENggavIdwMUdwavawaaNgaavIdxMUdxava8EawNg8JavIdzMUdzavaCa8ENg8EavIdCMUdCavawaEaLa5Nawa3Na8AaCNMM:mg8ANg3NgwavIdKMUdKavaCa3NgCavId3MUd3avaLa3NgLavIdaMUdaava3a8ANg3avId8KMUd8KavaEavIdyMUdydnaHmbaOaAc8S2fgva8FavIdbMUdbavahavIdlMUdlavagavIdwMUdwavaaavIdxMUdxava8JavIdzMUdzava8EavIdCMUdCavawavIdKMUdKavaCavId3MUd3avaLavIdaMUdaava3avId8KMUd8KavaEavIdyMUdyaOarc8S2fgva8FavIdbMUdbavahavIdlMUdlavagavIdwMUdwavaaavIdxMUdxava8JavIdzMUdzava8EavIdCMUdCavawavIdKMUdKavaCavId3MUd3avaLavIdaMUdaava3avId8KMUd8KavaEavIdyMUdykaicxfhiaXcifgXad6mbkkcbhAaqcuaPcdtgvaPcFFFFi0Egicbyd1:H:cjbHjjjjbbgHBdaaqcoBd2aqaicbyd1:H:cjbHjjjjbbgiBd8KaqcrBd2aHcFeavz:tjjjbhYdnalTmbazhHinJbbbbJbbjZaOaHydbgXc8S2fgvIdygw:vawJbbbb9BEavIdwaxcwfIdbgwNavIdzaxIdbgCNavIdaMgLaLMMawNavIdlaxclfIdbgLNavIdCawNavId3MgwawMMaLNavIdbaCNavIdxaLNavIdKMgwawMMaCNavId8KMMM:lNhwdndnaYaXcdtgvfgXydbcuSmbaiavfIdbaw9ETmekaXaABdbaiavfawUdbkaHclfhHaxcxfhxalaAcefgA9hmbkkdndnaPmbJbbbbhwxekJbbbbhwinaiIdbgCawawaC9DEhwaiclfhiaPcufgPmbkaw:rhwkakcd4akfhOcehiinaigvcethiavaO6mbkcbhOaqcuavcdtgiavcFFFFi0Ecbyd1:H:cjbHjjjjbbgHBdyaHcFeaiz:tjjjbhXdnadTmbavcufhrcbhPcbhxindnazaeaxcdtfgvydbcdtfydbgiazavclfydbcdtfydbgOSmbaiazavcwfydbcdtfydbgvSmbaOavSmbaYavcdtfydbhAdndnaYaOcdtfydbgvaYaicdtfydbgi9pmbavaA9pmbaAhlaihoavhAxekdnaAai9pmbaAav9pmbaihlavhoxekavhlaAhoaihAkabaPcx2fgvaABdbavcwfaoBdbavclfalBdbdnaXaoc:3F;N8N2alc:F:b:DD27aAc;D;O:B8J27arGgOcdtfgvydbgicuSmbcehHinaHhvdnabaicx2fgiydbaA9hmbaiydlal9hmbaiydwaoSmikavcefhHaXaOavfarGgOcdtfgvydbgicu9hmbkkavaPBdbaPcefhPkaxcifgxad6mbkaPci2hOkcwhvaDTmekaDawUdbkavcdthvaqcxfc98fhiinaiavfydbcbyd:m:H:cjbH:bjjjbbavc98fgvmbkaqc;Wbf8KjjjjbaOk:3ldrue9:8Jjjjjbc;Wb9Rgr8Kjjjjbcbhwarcxfcbc;Kbz:tjjjb8AdnabaeSmbabaeadcdtzMjjjb8AkarcualcdtalcFFFFi0EgDcbyd1:H:cjbHjjjjbbgqBdxarceBd2aqcbaialavcbarcxfz:djjjbcualcx2alc;v:Q;v:Qe0Ecbyd1:H:cjbHjjjjbbhkarcxfaryd2gxcdtfakBdbaraxcefgmBd2akaialavcbcbz:ejjjb8AarcxfamcdtfaDcbyd1:H:cjbHjjjjbbgiBdbaraxcdfgvBd2arcxfavcdtfcuaialaeadaqz:fjjjbgecltaecjjjjiGEcbyd1:H:cjbHjjjjbbgqBdbaqaeaiakalz:gjjjbaxcifhkdnadTmbaoaoNhocbhwabhlcbheindnaqaialydbgvcdtfydbcdtfIdbao9ETmbalclf8PdbhPabawcdtfgDavBdbaDclfaP83dbawcifhwkalcxfhlaecifgead6mbkkdnakTmbaxcdtarcxffcwfhlinalydbcbyd:m:H:cjbH:bjjjbbalc98fhlakcufgkmbkkarc;Wbf8Kjjjjbawk:WCoDud99vue99vuv998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:tjjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd1:H:cjbHjjjjbbgqBdxawceBd2aqaeadaicbcbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd1:H:cjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd1:H:cjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhCcbhXadhQcbhLinaeaCcufgiaeai9iEaPcefaeaP9kEhDdndnadTmbaDcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMgK:lJbbb9p9DTmbaK:OhYxekcjjjj94hYkaYcCthYdndnaiclfIdbaONJbbbZMgK:lJbbb9p9DTmbaK:Oh8Axekcjjjj94h8Aka8AcqtaYVhYdndnaicwfIdbaONJbbbZMgK:lJbbb9p9DTmbaK:Oh8Axekcjjjj94h8AkaeaYa8AVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:tjjjbhEcbh3cbh5indnaEaxa5cdtfydbgYcm4aY7c:v;t;h;Ev2gics4ai7aAGgmcdtfg8AydbgecuSmbaeaYSmbcehiinaEamaifaAGgmcdtfg8AydbgecuSmeaicefhiaeaY9hmbkka8AaYBdba3aecuSfh3a5cefg5ad9hmbxdkkazcFeasz:tjjjb8Acbh3kdnaQ:ZgKaH:taD:YgOaC:Y:tg8ENaX:Zg8Fa3:Zga:tNa8FaH:taOaP:Y:tghNaaaK:tNMggJbbbb9BmbaKa8F:taha8EaaaH:tNNNag:vaOMhOkaPaDa3ar0giEhPaXa3aiEhXdna3arSmbaDaCaiEgCaP9Rcd9imbdndnaLcl0mbdnaOJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPaCfcd9Theka3aQaiEhQaLcefgLcs9hmekkdndnaXmbcihicbhDxekcbhiawakcbyd1:H:cjbHjjjjbbg5BdKawclBd2aPcuf:YhKdndnadTmbaqhiaxheadhmindndnaiIdbaKNJbbbZMgO:lJbbb9p9DTmbaO:OhYxekcjjjj94hYkaYcCthYdndnaiclfIdbaKNJbbbZMgO:lJbbb9p9DTmbaO:Oh8Axekcjjjj94h8Aka8AcqtaYVhYdndnaicwfIdbaKNJbbbZMgO:lJbbb9p9DTmbaO:Oh8Axekcjjjj94h8AkaeaYa8AVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:tjjjbhEcbhDcbh3indndndnaEaxa3cdtgCfydbgYcm4aY7c:v;t;h;Ev2gics4ai7aAGgmcdtfg8AydbgecuSmbcehiinaxaecdtgefydbaYSmdamaifheaicefhiaEaeaAGgmcdtfg8Aydbgecu9hmbkka8Aa3BdbaDhiaDcefhDxeka5aefydbhika5aCfaiBdba3cefg3ad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:tjjjb8AcbhDcbhekawaecbyd1:H:cjbHjjjjbbgeBd3awcvBd2aecbaiz:tjjjbh8Aavcd4hxdnadTmbdnalTmbaxcdthEa5hYaqhealhmadhAina8AaYydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaYclfhYaecxfheamaEfhmaAcufgAmbxdkka5hmaqheadhYina8Aamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaYcufgYmbkkdnaDTmba8AhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhYawcuaDcdtgCaDcFFFFi0Egicbyd1:H:cjbHjjjjbbgeBdaawcoBd2awaicbyd1:H:cjbHjjjjbbgEBd8KaecFeaCz:tjjjbh3dnadTmbaoJbbjZJbbjZaK:vaPceSENgOaONhKaxcdthxalheinaKaec;8:G:cjbalEgmIdwa8Aa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndna3aAcdtgifgmydbcuSmbaEaifIdbaO9ETmekamaYBdbaEaifaOUdbka5clfh5aqcxfhqaeaxfheadaYcefgY9hmbkkaba3aCzMjjjb8Acrhikaicdthiawcxfc98fheinaeaifydbcbyd:m:H:cjbH:bjjjbbaic98fgimbkkawc;Wbf8KjjjjbaDk:Pdidui99ducbhi8Jjjjjbca9Rglcbyd1:G:cjbBdKalcb8Pdj:G:cjb83izalcbydN:G:cjbBdwalcb8Pd:m:G:cjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:tjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk;Bidqui998Jjjjjbc;Wb9Rgl8Kjjjjbalcxfcbc;Kbz:tjjjb8Aadcd4adfhvcehoinaogrcethoarav6mbkalcuarcdtgoarcFFFFi0Ecbyd1:H:cjbHjjjjbbgvBdxavcFeaoz:tjjjbhwdnadTmbaicd4hDarcufhqcbhkindndnawcbaeakaD2cdtfgrydlgiaicjjjj94SEgocH4ao7c:F:b:DD2cbarydbgxaxcjjjj94SEgocH4ao7c;D;O:B8J27cbarydwgmamcjjjj94SEgrcH4ar7c:3F;N8N27aqGgvcdtfgrydbgocuSmbam::hPai::hsax::hzcehiinaihrdnaeaoaD2cdtfgiIdbaz9CmbaiIdlas9CmbaiIdwaP9BmikarcefhiawavarfaqGgvcdtfgrydbgocu9hmbkkarakBdbakhokabakcdtfaoBdbakcefgkad9hmbkkalydxcbyd:m:H:cjbH:bjjjbbalc;Wbf8Kjjjjbk9teiucbcbyd:q:H:cjbgeabcifc98GfgbBd:q:H:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:H:cjbgeabcrfc94GfgbBd:q:H:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikTeeucbabcbyd:q:H:cjbge9Rcifc98GaefgbBd:q:H:cjbdnabZbcztge9nmbabae9RcFFifcz4nb8Akkk:Kedbcj:Gdk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbeeeeeebebbeeebeebbbbebebbbbbbbbbbbbbbbbbbc1:Hdkxebbbdbbb:G:qbb`,t=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!=`object`)return{supported:!1};var n,r=WebAssembly.instantiate(i(e),{}).then(function(e){n=e.instance,n.exports.__wasm_call_ctors()});function i(e){for(var n=new Uint8Array(e.length),r=0;r<e.length;++r){var i=e.charCodeAt(r);n[r]=i>96?i-97:i>64?i-39:i+4}for(var a=0,r=0;r<e.length;++r)n[a++]=n[r]<60?t[n[r]]:(n[r]-60)*64+n[++r];return n.buffer.slice(0,a)}function a(e){if(!e)throw Error(`Assertion failed`)}function o(e){return new Uint8Array(e.buffer,e.byteOffset,e.byteLength)}function s(e,t,r,i){var a=n.exports.sbrk,s=a(r*4),c=a(r*i*4),l=new Uint8Array(n.exports.memory.buffer);l.set(o(t),c),e(s,c,r,i*4),l=new Uint8Array(n.exports.memory.buffer);var u=new Uint32Array(r);return new Uint8Array(u.buffer).set(l.subarray(s,s+r*4)),a(s-a(0)),u}function c(e,t,r){var i=n.exports.sbrk,a=i(t.length*4),s=i(r*4),c=new Uint8Array(n.exports.memory.buffer),l=o(t);c.set(l,a);var u=e(s,a,t.length,r);c=new Uint8Array(n.exports.memory.buffer);var d=new Uint32Array(r);new Uint8Array(d.buffer).set(c.subarray(s,s+r*4)),i(a-i(0));for(var f=0;f<t.length;++f)t[f]=d[t[f]];return[d,u]}function l(e){for(var t=0,n=0;n<e.length;++n){var r=e[n];t=t<r?r:t}return t}function u(e,t,r,i,a,s,c,l,u){var d=n.exports.sbrk,f=d(4),p=d(r*4),m=d(a*s),h=d(r*4),g=new Uint8Array(n.exports.memory.buffer);g.set(o(i),m),g.set(o(t),h);var _=e(p,h,r,m,a,s,c,l,u,f);g=new Uint8Array(n.exports.memory.buffer);var v=new Uint32Array(_);o(v).set(g.subarray(p,p+_*4));var y=/* @__PURE__ */ new Float32Array(1);return o(y).set(g.subarray(f,f+4)),d(f-d(0)),[v,y[0]]}function d(e,t,r,i,a,s,c,l,u,d,f,p,m){var h=n.exports.sbrk,g=h(4),_=h(r*4),v=h(a*s),y=h(a*l),b=h(u.length*4),x=h(r*4),S=d?h(a):0,C=new Uint8Array(n.exports.memory.buffer);C.set(o(i),v),C.set(o(c),y),C.set(o(u),b),C.set(o(t),x),d&&C.set(o(d),S);var w=e(_,x,r,v,a,s,y,l,b,u.length,S,f,p,m,g);C=new Uint8Array(n.exports.memory.buffer);var T=new Uint32Array(w);o(T).set(C.subarray(_,_+w*4));var E=/* @__PURE__ */ new Float32Array(1);return o(E).set(C.subarray(g,g+4)),h(g-h(0)),[T,E[0]]}function f(e,t,r,i,a,s,c,l,u,d,f,p,m){var h=n.exports.sbrk,g=h(4),_=h(a*s),v=h(a*l),y=h(u.length*4),b=h(r*4),x=d?h(a):0,S=new Uint8Array(n.exports.memory.buffer);S.set(o(i),_),S.set(o(c),v),S.set(o(u),y),S.set(o(t),b),d&&S.set(o(d),x);var C=e(b,r,_,a,s,v,l,y,u.length,x,f,p,m,g);S=new Uint8Array(n.exports.memory.buffer),o(t).set(S.subarray(b,b+C*4)),o(i).set(S.subarray(_,_+a*s)),o(c).set(S.subarray(v,v+a*l));var w=/* @__PURE__ */ new Float32Array(1);return o(w).set(S.subarray(g,g+4)),h(g-h(0)),[C,w[0]]}function p(e,t,r,i){var a=n.exports.sbrk,s=a(r*i);new Uint8Array(n.exports.memory.buffer).set(o(t),s);var c=e(s,r,i);return a(s-a(0)),c}function m(e,t,r,i,a,s,c,l){var u=n.exports.sbrk,d=u(l*4),f=u(r*i),p=a?u(r*s):0,m=new Uint8Array(n.exports.memory.buffer);m.set(o(t),f),a&&m.set(o(a),p);var h=e(d,f,r,i,p,s,c,l);m=new Uint8Array(n.exports.memory.buffer);var g=new Uint32Array(h);return o(g).set(m.subarray(d,d+h*4)),u(d-u(0)),g}function h(e,t,r,i,a,s,c,l,u){var d=n.exports.sbrk,f=d(4),p=d(r*4),m=d(a*s),h=d(r*4),g=c?d(a):0,_=new Uint8Array(n.exports.memory.buffer);_.set(o(i),m),_.set(o(t),h),c&&_.set(o(c),g);var v=e(p,h,r,m,a,s,g,l,u,f);_=new Uint8Array(n.exports.memory.buffer);var y=new Uint32Array(v);o(y).set(_.subarray(p,p+v*4));var b=/* @__PURE__ */ new Float32Array(1);return o(b).set(_.subarray(f,f+4)),d(f-d(0)),[y,b[0]]}function g(e,t,r,i,a,s,c){var l=n.exports.sbrk,u=l(r*4),d=l(a*s),f=l(r*4),p=new Uint8Array(n.exports.memory.buffer);p.set(o(i),d),p.set(o(t),f);var m=e(u,f,r,d,a,s,c);p=new Uint8Array(n.exports.memory.buffer);var h=new Uint32Array(m);return o(h).set(p.subarray(u,u+m*4)),l(u-l(0)),h}var _={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,Regularize:16,Permissive:32,RegularizeLight:64,_InternalDebug:1<<30};return{ready:r,supported:!0,compactMesh:function(e){a(e instanceof Uint32Array||e instanceof Int32Array||e instanceof Uint16Array||e instanceof Int16Array),a(e.length%3==0);var t=e.BYTES_PER_ELEMENT==4?e:new Uint32Array(e),r=c(n.exports.meshopt_optimizeVertexFetchRemap,t,l(e)+1);if(e!==t)for(var i=0;i<t.length;++i)e[i]=t[i];return r},generatePositionRemap:function(e,t){return a(e instanceof Float32Array),a(e.length%t==0),a(t>=3),s(n.exports.meshopt_generatePositionRemap,e,e.length/t,t)},simplify:function(e,t,r,i,o,s){a(e instanceof Uint32Array||e instanceof Int32Array||e instanceof Uint16Array||e instanceof Int16Array),a(e.length%3==0),a(t instanceof Float32Array),a(t.length%r==0),a(r>=3),a(i>=0&&i<=e.length),a(i%3==0),a(o>=0);for(var c=0,l=0;l<(s?s.length:0);++l)a(s[l]in _),c|=_[s[l]];var d=e.BYTES_PER_ELEMENT==4?e:new Uint32Array(e),f=u(n.exports.meshopt_simplify,d,e.length,t,t.length/r,r*4,i,o,c);return f[0]=e instanceof Uint32Array?f[0]:new e.constructor(f[0]),f},simplifyWithAttributes:function(e,t,r,i,o,s,c,l,u,f){a(e instanceof Uint32Array||e instanceof Int32Array||e instanceof Uint16Array||e instanceof Int16Array),a(e.length%3==0),a(t instanceof Float32Array),a(t.length%r==0),a(r>=3),a(i instanceof Float32Array),a(i.length==o*(t.length/r)),a(o>=0),a(c==null||c instanceof Uint8Array),a(c==null||c.length==t.length/r),a(l>=0&&l<=e.length),a(l%3==0),a(u>=0),a(Array.isArray(s)),a(o>=s.length),a(s.length<=32);for(var p=0;p<s.length;++p)a(s[p]>=0);for(var m=0,p=0;p<(f?f.length:0);++p)a(f[p]in _),m|=_[f[p]];var h=e.BYTES_PER_ELEMENT==4?e:new Uint32Array(e),g=d(n.exports.meshopt_simplifyWithAttributes,h,e.length,t,t.length/r,r*4,i,o*4,new Float32Array(s),c,l,u,m);return g[0]=e instanceof Uint32Array?g[0]:new e.constructor(g[0]),g},simplifyWithUpdate:function(e,t,r,i,o,s,c,l,u,d){a(e instanceof Uint32Array||e instanceof Int32Array||e instanceof Uint16Array||e instanceof Int16Array),a(e.length%3==0),a(t instanceof Float32Array),a(t.length%r==0),a(r>=3),a(i instanceof Float32Array),a(i.length==o*(t.length/r)),a(o>=0),a(c==null||c instanceof Uint8Array),a(c==null||c.length==t.length/r),a(l>=0&&l<=e.length),a(l%3==0),a(u>=0),a(Array.isArray(s)),a(o>=s.length),a(s.length<=32);for(var p=0;p<s.length;++p)a(s[p]>=0);for(var m=0,p=0;p<(d?d.length:0);++p)a(d[p]in _),m|=_[d[p]];var h=e.BYTES_PER_ELEMENT==4?e:new Uint32Array(e),g=f(n.exports.meshopt_simplifyWithUpdate,h,e.length,t,t.length/r,r*4,i,o*4,new Float32Array(s),c,l,u,m);if(e!==h)for(var p=0;p<g[0];++p)e[p]=h[p];return g},getScale:function(e,t){return a(e instanceof Float32Array),a(e.length%t==0),a(t>=3),p(n.exports.meshopt_simplifyScale,e,e.length/t,t*4)},simplifyPoints:function(e,t,r,i,o,s){return a(e instanceof Float32Array),a(e.length%t==0),a(t>=3),a(r>=0&&r<=e.length/t),i?(a(i instanceof Float32Array),a(i.length%o==0),a(o>=3),a(e.length/t==i.length/o),m(n.exports.meshopt_simplifyPoints,e,e.length/t,t*4,i,o*4,s||0,r)):m(n.exports.meshopt_simplifyPoints,e,e.length/t,t*4,void 0,0,0,r)},simplifySloppy:function(e,t,r,i,o,s){a(e instanceof Uint32Array||e instanceof Int32Array||e instanceof Uint16Array||e instanceof Int16Array),a(e.length%3==0),a(t instanceof Float32Array),a(t.length%r==0),a(r>=3),a(i==null||i instanceof Uint8Array),a(i==null||i.length==t.length/r),a(o>=0&&o<=e.length),a(o%3==0),a(s>=0);var c=e.BYTES_PER_ELEMENT==4?e:new Uint32Array(e),l=h(n.exports.meshopt_simplifySloppy,c,e.length,t,t.length/r,r*4,i,o,s);return l[0]=e instanceof Uint32Array?l[0]:new e.constructor(l[0]),l},simplifyPrune:function(e,t,r,i){a(e instanceof Uint32Array||e instanceof Int32Array||e instanceof Uint16Array||e instanceof Int16Array),a(e.length%3==0),a(t instanceof Float32Array),a(t.length%r==0),a(r>=3),a(i>=0);var o=e.BYTES_PER_ELEMENT==4?e:new Uint32Array(e),s=g(n.exports.meshopt_simplifyPrune,o,e.length,t,t.length/r,r*4,i);return s=e instanceof Uint32Array?s:new e.constructor(s)}}})();let{min:Ar,max:jr,abs:Mr,sqrt:Nr,hypot:Pr,sin:Fr,cos:Ir,PI:Lr,floor:Rr,ceil:zr}=Math,Br=Lr*2,Vr=(e,t,n)=>e<t?t:e>n?n:e,F=(e,t,n)=>e+(t-e)*n,I=(e,t,n)=>{let r=Vr((n-e)/(t-e),0,1);return r*r*(3-2*r)},Hr=(e,t)=>Math.exp(-(e*e)/(t*t));function Ur(e,t,n){let r=e*374761393+t*668265263+n*0x4bf19f61|0;return r=Math.imul(r^r>>>13,0x4bf19f61),((r^r>>>16)>>>0)/4294967296}let Wr=(e,t=0)=>Ur(e,t*17+3,91),Gr=(e,t,n,r)=>L(Math.sin(e)*t+r*1.7,n,Math.cos(e)*t+r);function L(e,t,n){let r=Rr(e),i=Rr(t),a=Rr(n),o=e-r,s=t-i,c=n-a,l=o*o*(3-2*o),u=s*s*(3-2*s),d=c*c*(3-2*c),f=Ur(r,i,a),p=Ur(r+1,i,a),m=Ur(r,i+1,a),h=Ur(r+1,i+1,a),g=Ur(r,i,a+1),_=Ur(r+1,i,a+1),v=Ur(r,i+1,a+1),y=Ur(r+1,i+1,a+1),b=f+(p-f)*l,x=m+(h-m)*l,S=g+(_-g)*l,C=v+(y-v)*l,w=b+(x-b)*u;return(w+(S+(C-S)*u-w)*d)*2-1}let Kr=(e,t,n)=>L(e,t,n)*.62+L(e*2.1+7,t*2.1,n*2.1)*.28+L(e*4.3,t*4.3+3,n*4.3)*.1,qr=e=>2.1*(e*e+.0042)**.25-1;function Jr(e,t,n){let r=Ir(e),i=Fr(e),a=Ir(t),o=Fr(t),s=Ir(n),c=Fr(n);return[a*s,-a*c,o,r*c+i*s*o,r*s-i*c*o,-i*a,i*c-r*s*o,i*s+r*c*o,r*a]}let Yr=(e,t)=>[e[0]*t[0]+e[1]*t[1]+e[2]*t[2],e[3]*t[0]+e[4]*t[1]+e[5]*t[2],e[6]*t[0]+e[7]*t[1]+e[8]*t[2]],Xr=(e,t)=>{let n=[];for(let r=0;r<3;r++)for(let i=0;i<3;i++)n[r*3+i]=e[r*3]*t[i]+e[r*3+1]*t[3+i]+e[r*3+2]*t[6+i];return n},Zr=(e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],Qr=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],$r=(e,t,n)=>[F(e[0],t[0],n),F(e[1],t[1],n),F(e[2],t[2],n)],ei=(e,t)=>typeof t==`number`?[e[0]-t,e[1]-t,e[2]-t,e[0]+t,e[1]+t,e[2]+t]:[e[0]-t[0],e[1]-t[1],e[2]-t[2],e[0]+t[0],e[1]+t[1],e[2]+t[2]],ti=(e,t)=>({f:(n,r,i)=>Nr((n-e[0])**2+(r-e[1])**2+(i-e[2])**2)-t,b:ei(e,t)});function R(e,t,n){let[r,i,a]=e,o=1/t[0],s=1/t[1],c=1/t[2],l=o*o,u=s*s,d=c*c,f=Ar(t[0],t[1],t[2]),p=(e,t,n)=>{let r=Nr(e*e*l+t*t*u+n*n*d);return r<.001?-f:r*(r-1)/Nr(e*e*l*l+t*t*u*u+n*n*d*d)};if(!n)return{f:(e,t,n)=>p(e-r,t-i,n-a),b:ei(e,t)};let m=Jr(...n),h=jr(t[0],t[1],t[2]);return{f:(e,t,n)=>(e-=r,t-=i,n-=a,p(m[0]*e+m[3]*t+m[6]*n,m[1]*e+m[4]*t+m[7]*n,m[2]*e+m[5]*t+m[8]*n)),b:ei(e,h)}}function ni(e,t,n,r=n){let[i,a,o]=e,s=t[0]-i,c=t[1]-a,l=t[2]-o,u=1/jr(1e-9,s*s+c*c+l*l),d=jr(n,r);return{f:(e,t,d)=>{e-=i,t-=a,d-=o;let f=Vr((e*s+t*c+d*l)*u,0,1);return e-=s*f,t-=c*f,d-=l*f,Nr(e*e+t*t+d*d)-(n+(r-n)*f)},b:[Ar(i,t[0])-d,Ar(a,t[1])-d,Ar(o,t[2])-d,jr(i,t[0])+d,jr(a,t[1])+d,jr(o,t[2])+d]}}function ri(e,t){let n=[],r=e.length-1;for(let i=0;i<=t;i++){let a=i/t*r,o=Ar(r-1,Rr(a)),s=a-o,c=e[jr(0,o-1)],l=e[o],u=e[o+1],d=e[Ar(r,o+2)],f=e=>.5*(2*l[e]+(u[e]-c[e])*s+(2*c[e]-5*l[e]+4*u[e]-d[e])*s*s+(3*l[e]-c[e]-3*u[e]+d[e])*s**3);n.push([f(0),f(1),f(2)])}return n}let ii=(e,t)=>{if(typeof e==`number`)return e;let n=e.length-1,r=t*n,i=Ar(n-1,Rr(r));return F(e[i],e[i+1],r-i)};function z(e,t,n={}){let r=n.n??jr(4,(e.length-1)*4),i=ri(e,r),a=i.map((e,n)=>ii(t,n/r)),o=new Float64Array(r*8),s=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let e=0;e<=r;e++)for(let t=0;t<3;t++)s[t]=Ar(s[t],i[e][t]-a[e]),s[t+3]=jr(s[t+3],i[e][t]+a[e]);for(let e=0;e<r;e++){let t=i[e],n=i[e+1],r=n[0]-t[0],a=n[1]-t[1],s=n[2]-t[2];o.set([t[0],t[1],t[2],r,a,s,1/jr(1e-9,r*r+a*a+s*s),0],e*8)}let c=n.flat,l=(n.k??1)-1,u=(l+1)**2,d=0,f=0,p=0;if(c){let e=Pr(...c);d=c[0]/e,f=c[1]/e,p=c[2]/e}return{c:!0,b:s,f:(e,t,n)=>{let i=1e9;for(let s=0;s<r;s++){let r=s*8,c=o[r+3],m=o[r+4],h=o[r+5],g=e-o[r],_=t-o[r+1],v=n-o[r+2],y=(g*c+_*m+v*h)*o[r+6];y=y<0?0:y>1?1:y,g-=c*y,_-=m*y,v-=h*y;let b=a[s]+(a[s+1]-a[s])*y,x;if(l){let e=g*d+_*f+v*p,t=jr(0,g*g+_*_+v*v-e*e),n=e*e*u,r=1/(b*b),i=Nr((t+n)*r);x=i<1e-4?-b/(l+1):i*(i-1)/(Nr(t+n*u)*r)}else x=Nr(g*g+_*_+v*v)-b;x<i&&(i=x)}return i}}}function ai(e,t,n,r){let i=r?Jr(...r):null,[a,o,s]=e,c=t[0]-n,l=t[1]-n,u=t[2]-n;return{f:(e,t,r)=>{if(e-=a,t-=o,r-=s,i){let n=i[0]*e+i[3]*t+i[6]*r,a=i[1]*e+i[4]*t+i[7]*r,o=i[2]*e+i[5]*t+i[8]*r;e=n,t=a,r=o}e=Mr(e)-c,t=Mr(t)-l,r=Mr(r)-u;let d=jr(e,0),f=jr(t,0),p=jr(r,0);return Nr(d*d+f*f+p*p)+Ar(jr(e,t,r),0)-n},b:ei(e,r?Pr(...t):t)}}function oi(e,t,n,r){let i=r?Jr(...r):null,[a,o,s]=e;return{f:(e,r,c)=>{if(e-=a,r-=o,c-=s,i){let t=i[0]*e+i[3]*r+i[6]*c,n=i[1]*e+i[4]*r+i[7]*c,a=i[2]*e+i[5]*r+i[8]*c;e=t,r=n,c=a}let l=Nr(e*e+c*c)-t;return Nr(l*l+r*r)-n},b:ei(e,t+n)}}function si(e,t){let n=Pr(...t),r=t[0]/n,i=t[1]/n,a=t[2]/n,o=e[0]*r+e[1]*i+e[2]*a;return{f:(e,t,n)=>e*r+t*i+n*a-o,b:[-9,-9,-9,9,9,9]}}let B=(e,t)=>({f:e,b:t,c:!0}),ci=(e,t,n=0)=>[Ar(e[0],t[0])-n,Ar(e[1],t[1])-n,Ar(e[2],t[2])-n,jr(e[3],t[3])+n,jr(e[4],t[4])+n,jr(e[5],t[5])+n],li=(e,t,n,r)=>{let i=jr(e[0]-t,0,t-e[3]),a=jr(e[1]-n,0,n-e[4]),o=jr(e[2]-r,0,r-e[5]);return Nr(i*i+a*a+o*o)};function V(e,...t){let n=t.length,r=t.map(e=>e.f),i=t.map(e=>e.b),a=t.map(e=>!!e.c||n>6),o=t[0].b;for(let e of t)o=ci(o,e.b);return o=ci(o,o,e*.3),{c:!0,b:o,f:(t,o,s)=>{let c=1e9;for(let l=0;l<n;l++){let n=-1;if(a[l]&&(n=li(i[l],t,o,s),n>c+e))continue;let u=r[l](t,o,s);if(n>0&&u<n&&(u=n),e>0){let t=e-Mr(c-u);c=(c<u?c:u)-(t>0?t*t/(4*e):0)}else u<c&&(c=u)}return c}}}let H=(...e)=>V(0,...e),U=(e,t,n=0)=>({c:!0,b:e.b,f:(r,i,a)=>{let o=e.f(r,i,a),s=t.b[0]>-8?li(t.b,r,i,a):-1;if(s>n+jr(0,-o))return o;let c=-t.f(r,i,a);if(s>0&&-c<s&&(c=-s),n<=0)return jr(o,c);let l=n-Mr(o-c);return jr(o,c)+(l>0?l*l/(4*n):0)}}),W=(e,t,n=0)=>({c:!0,b:[jr(e.b[0],t.b[0]),jr(e.b[1],t.b[1]),jr(e.b[2],t.b[2]),Ar(e.b[3],t.b[3]),Ar(e.b[4],t.b[4]),Ar(e.b[5],t.b[5])],f:(r,i,a)=>{let o=e.f(r,i,a),s=t.f(r,i,a);if(n<=0)return jr(o,s);let c=n-Mr(o-s);return jr(o,s)+(c>0?c*c/(4*n):0)}}),ui=(e,t)=>({c:e.c,b:ci(e.b,e.b,jr(0,t)),f:(n,r,i)=>e.f(n,r,i)-t}),G=(e,t,n)=>({c:!0,b:ci(e.b,e.b,t),f:(r,i,a)=>{let o=e.f(r,i,a);return o>t*3||o<-t*3?o:o-n(r,i,a)}}),K=e=>({c:!0,b:[Ar(e.b[0],-e.b[3]),e.b[1],e.b[2],jr(e.b[3],-e.b[0]),e.b[4],e.b[5]],f:(t,n,r)=>e.f(Mr(t),n,r)}),di=e=>({c:e.c,b:[-e.b[3],e.b[1],e.b[2],-e.b[0],e.b[4],e.b[5]],f:(t,n,r)=>e.f(-t,n,r)}),fi=(e,t,n)=>{let r=[0,0,0];return{c:!0,b:ci(e.b,e.b,t),f:(t,i,a)=>(r[0]=t,r[1]=i,r[2]=a,n(r),e.f(r[0],r[1],r[2]))}};function pi(e,t,n=[1,0,0,0,1,0,0,0,1],r=1){let i=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let a=0;a<8;a++){let o=Yr(n,[e.b[a&1?3:0]*r,e.b[a&2?4:1]*r,e.b[a&4?5:2]*r]);for(let e=0;e<3;e++)i[e]=Ar(i[e],o[e]+t[e]),i[e+3]=jr(i[e+3],o[e]+t[e])}let a=1/r;return{c:!0,b:i,f:(i,o,s)=>(i=(i-t[0])*a,o=(o-t[1])*a,s=(s-t[2])*a,e.f(n[0]*i+n[3]*o+n[6]*s,n[1]*i+n[4]*o+n[7]*s,n[2]*i+n[5]*o+n[8]*s)*r)}}function mi(e,t,n,r){let i=[e],a=e;for(;a<t;)a+=n*(r?r(a):1),i.push(a);for(;(i.length-1)%4;)a+=n,i.push(a);return Float64Array.from(i)}function hi(e,t){let n=e.f,r=t.cell,i=t.box??e.b,a=r*1.6,o=mi(i[0]-a,i[3]+a,r,t.dx),s=mi(i[1]-a,i[4]+a,r,t.dy),c=mi(i[2]-a,i[5]+a,r,t.dz),l=o.length,u=s.length,d=c.length,f=l,p=l*u,m=new Float32Array(l*u*d).fill(NaN),h=new Int32Array(l*u*d).fill(-1),g=[],_=[],v=(l-1)/4,y=(u-1)/4,b=(d-1)/4,x=new Uint8Array(v*y*b),S=[],C=(e,t,n)=>{if(e<0||t<0||n<0||e>=v||t>=y||n>=b)return;let r=e+(t+n*y)*v;x[r]||(x[r]=1,S.push(r))};for(let e=0;e<d-1;e+=4)for(let t=0;t<u-1;t+=4)for(let r=0;r<l-1;r+=4){let i=o[r],a=o[r+4],l=s[t],u=s[t+4],d=c[e],f=c[e+4];Mr(n((i+a)/2,(l+u)/2,(d+f)/2))<=Pr(a-i,u-l,f-d)/2*1.45&&C(r/4,t/4,e/4)}let w=(e,t,n)=>{let r=m[e]<0;for(let i=0;i<=4;i++)for(let a=0;a<=4;a++)if(m[e+i*t+a*n]<0!==r)return!0;return!1};for(;S.length;){let e=S.pop(),t=e%v*4,r=(e/v|0)%y*4,i=(e/(v*y)|0)*4;for(let e=i;e<=i+4;e++)for(let i=r;i<=r+4;i++)for(let r=t;r<=t+4;r++){let t=r+i*f+e*p;m[t]!==m[t]&&(m[t]=n(o[r],s[i],c[e]))}let a=t+r*f+i*p,l=t/4,u=r/4,d=i/4;w(a,f,p)&&C(l-1,u,d),w(a+4,f,p)&&C(l+1,u,d),w(a,1,p)&&C(l,u-1,d),w(a+4*f,1,p)&&C(l,u+1,d),w(a,1,f)&&C(l,u,d-1),w(a+4*p,1,f)&&C(l,u,d+1);for(let e=i;e<i+4;e++)for(let n=r;n<r+4;n++)for(let r=t;r<t+4;r++){let t=r+n*f+e*p,i=m[t],a=m[t+1],l=m[t+f],u=m[t+f+1],d=m[t+p],v=m[t+p+1],y=m[t+p+f],b=m[t+p+f+1],x=+(i<0)+ +(a<0)+ +(l<0)+ +(u<0)+ +(d<0)+ +(v<0)+ +(y<0)+ +(b<0);if(x===0||x===8)continue;let S=0,C=0,w=0,T=0,E=(e,t,n,r,i,a)=>{if(e<0==t<0)return;let o=e/(e-t);S+=n+(a===0?o:0),C+=r+(a===1?o:0),w+=i+(a===2?o:0),T++};E(i,a,0,0,0,0),E(l,u,0,1,0,0),E(d,v,0,0,1,0),E(y,b,0,1,1,0),E(i,l,0,0,0,1),E(a,u,1,0,0,1),E(d,y,0,0,1,1),E(v,b,1,0,1,1),E(i,d,0,0,0,2),E(a,v,1,0,0,2),E(l,y,0,1,0,2),E(u,b,1,1,0,2),h[t]=_.length/3,g.push(r,n,e),_.push(F(o[r],o[r+1],S/T),F(s[n],s[n+1],C/T),F(c[e],c[e+1],w/T))}}let T=_.length/3,E=Float32Array.from(_),D=new Float32Array(T*3),O=r*.35;for(let e=0;e<T;e++){let t=_[e*3],i=_[e*3+1],a=_[e*3+2],o=0,s=0,c=0;for(let e=0;e<4;e++){let l=n(t+O,i-O,a-O),u=n(t-O,i-O,a+O),d=n(t-O,i+O,a-O),f=n(t+O,i+O,a+O);o=l-u-d+f,s=-l-u+d+f,c=-l+u-d+f;let p=Pr(o,s,c)||1;if(o/=p,s/=p,c/=p,e<3){let e=jr(.35,p/(4*O)),n=Vr((l+u+d+f)/4/e,-r*.6,r*.6);t-=o*n,i-=s*n,a-=c*n}}E[e*3]=t,E[e*3+1]=i,E[e*3+2]=a,D[e*3]=o,D[e*3+1]=s,D[e*3+2]=c}let ee=[],k=(e,t,n,r,i)=>{if(e<0||t<0||n<0||r<0)return;if(!i){let e=t;t=r,r=e}let a=(e,t)=>(E[e*3]-E[t*3])**2+(E[e*3+1]-E[t*3+1])**2+(E[e*3+2]-E[t*3+2])**2;a(e,n)<=a(t,r)?ee.push(e,t,n,e,n,r):ee.push(e,t,r,t,n,r)};for(let e=0;e<g.length;e+=3){let t=g[e],n=g[e+1],r=g[e+2],i=t+n*f+r*p,a=m[i]<0;n&&r&&a!==m[i+1]<0&&k(h[i],h[i-f],h[i-f-p],h[i-p],a),t&&r&&a!==m[i+f]<0&&k(h[i],h[i-p],h[i-p-1],h[i-1],a),t&&n&&a!==m[i+p]<0&&k(h[i],h[i-1],h[i-1-f],h[i-f],a)}return{pos:E,nor:D,idx:Uint32Array.from(ee),n:T}}function gi(e,t,n,r=.008,i){let a=hi(e,{cell:n,...i?{box:i}:{}}),o=new Float32Array(a.n),s=a.pos;for(let e=0;e<a.n;e++)o[e]=t(s[e*3],s[e*3+1],s[e*3+2]);let c=/* @__PURE__ */ new Map,l=/* @__PURE__ */ new Map,u=(e,t)=>e<t?e*a.n+t:t*a.n+e,d=(e,n)=>{let r=u(e,n);if(!c.has(r)){let i=o[e]<0?e:n,a=i===e?n:e,l=e=>[F(s[i*3],s[a*3],e),F(s[i*3+1],s[a*3+1],e),F(s[i*3+2],s[a*3+2],e)],u=0,d=1;for(let e=0;e<9;e++){let e=(u+d)/2;t(...l(e))<0?u=e:d=e}c.set(r,l(u))}return r};for(let e=0;e<a.idx.length;e+=3){let t=[a.idx[e],a.idx[e+1],a.idx[e+2]],n=[];for(let e=0;e<3;e++){let r=t[e],i=t[(e+1)%3];o[r]<0!=o[i]<0&&n.push(d(r,i))}if(n.length===2)for(let[e,t]of[[n[0],n[1]],[n[1],n[0]]]){let n=l.get(e);n?n.push(t):l.set(e,[t])}}let f=/* @__PURE__ */ new Set,p=[],m=e=>{let t=[e];for(f.add(e);;){let e=l.get(t[t.length-1]).find(e=>!f.has(e));if(e===void 0)return t;f.add(e),t.push(e)}};for(let e of[!0,!1])for(let[t,n]of l){if(f.has(t)||e&&n.length!==1)continue;let i=m(t),a=!e&&i.length>2,o=i.map(e=>c.get(e)),s=o.length,l=(e,t)=>a?(e+t)%t:Vr(e,0,t-1);for(let e=0;e<4;e++)o=o.map((e,t)=>{let n=o[l(t-1,s)],r=o[l(t+1,s)];return[0,1,2].map(t=>e[t]*.5+(n[t]+r[t])*.25)});let u=a?[...o,o[0]]:o,d=[0];for(let e=1;e<u.length;e++)d.push(d[e-1]+Pr(u[e][0]-u[e-1][0],u[e][1]-u[e-1][1],u[e][2]-u[e-1][2]));let h=d[d.length-1];if(h<.05)continue;let g=jr(6,Math.round(h/r)),_=[],v=0;for(let e=0;e<(a?g:g+1);e++){let t=e/g*h;for(;v<d.length-2&&d[v+1]<t;)v++;let n=(t-d[v])/jr(1e-9,d[v+1]-d[v]),r=u[v],i=u[v+1];_.push([F(r[0],i[0],n),F(r[1],i[1],n),F(r[2],i[2],n)])}p.push({p:_,closed:a})}return p}function _i(e,t,n,r,i=8,a=.35){let o=[],s=[],c=[],l=t.f,u=.004;for(let{p:t,closed:d,c:f}of e){let e=t.length,p=o.length/3,m=t.map(([e,t,n])=>{if(f){let r=Pr(e-f[0],t-f[1],n-f[2])||1;return[(e-f[0])/r,(t-f[1])/r,(n-f[2])/r]}let r=l(e+u,t,n)-l(e-u,t,n),i=l(e,t+u,n)-l(e,t-u,n),a=l(e,t,n+u)-l(e,t,n-u),o=Pr(r,i,a)||1;return[r/o,i/o,a/o]}),h=t=>d?(t+e)%e:Vr(t,0,e-1),g=t.map((e,t)=>{let n=f?0:l(...e),r=m[t];return[e[0]-r[0]*n,e[1]-r[1]*n,e[2]-r[2]*n]});for(let e=0;e<2;e++)m=m.map((e,t)=>{let n=m[h(t-1)],r=m[h(t+1)],i=[e[0]*2+n[0]+r[0],e[1]*2+n[1]+r[1],e[2]*2+n[2]+r[2]],a=Pr(i[0],i[1],i[2])||1;return[i[0]/a,i[1]/a,i[2]/a]});for(let t=0;t<e;t++){let c=g[h(t-1)],l=g[h(t+1)],u=g[t],f=m[t],p=l[0]-c[0],_=l[1]-c[1],v=l[2]-c[2],y=_*f[2]-v*f[1],b=v*f[0]-p*f[2],x=p*f[1]-_*f[0],S=Pr(y,b,x)||1;y/=S,b/=S,x/=S;let C=d?1:Nr(Vr(Ar(t,e-1-t)/1.5,.02,1)),w=n*C,T=r*C,E=r*a;for(let e=0;e<i;e++){let t=e/i*Math.PI*2,a=Math.cos(t),c=Math.sin(t);o.push(u[0]+y*a*w+f[0]*(c*T+E),u[1]+b*a*w+f[1]*(c*T+E),u[2]+x*a*w+f[2]*(c*T+E));let l=y*a/n+f[0]*c/r,d=b*a/n+f[1]*c/r,p=x*a/n+f[2]*c/r,m=Pr(l,d,p);s.push(l/m,d/m,p/m)}}for(let t=0;t<(d?e:e-1);t++)for(let n=0;n<i;n++){let r=p+t*i+n,a=p+t*i+(n+1)%i,o=p+(t+1)%e*i+n,s=p+(t+1)%e*i+(n+1)%i;c.push(r,a,o,a,s,o)}}return vi(o,s,c)}function vi(e,t,n){for(let r=0;r<n.length;r+=3){let i=n[r]*3,a=n[r+1]*3,o=n[r+2]*3,s=e[a]-e[i],c=e[a+1]-e[i+1],l=e[a+2]-e[i+2],u=e[o]-e[i],d=e[o+1]-e[i+1],f=e[o+2]-e[i+2],p=e=>t[i+e]+t[a+e]+t[o+e];if((c*f-l*d)*p(0)+(l*u-s*f)*p(1)+(s*d-c*u)*p(2)<0){let e=n[r+1];n[r+1]=n[r+2],n[r+2]=e}}return{pos:new Float32Array(e),nor:new Float32Array(t),idx:new Uint32Array(n),n:e.length/3}}let yi=(e,t,n,r,i)=>{let a=e(t+i,n,r)-e(t-i,n,r),o=e(t,n+i,r)-e(t,n-i,r),s=e(t,n,r+i)-e(t,n,r-i),c=Pr(a,o,s)||1;return[a/c,o/c,s/c]};function bi(e,t,n=0){let r=[...t];for(let t=0;t<8;t++){let t=e.f(r[0],r[1],r[2])-n;if(Mr(t)<3e-4)break;let i=yi(e.f,r[0],r[1],r[2],.0015);r=[r[0]-i[0]*t,r[1]-i[1]*t,r[2]-i[2]*t]}return r}let xi=[[-1,-.3],[-1,.45],[-.94,.86],[-.84,1],[-.5,1],[-.17,1],[.17,1],[.5,1],[.84,1],[.94,.86],[1,.45],[1,-.3]];function Si(e,t,n,r,i={}){let a=[],o=[],s=[],c=t.f,l=i.g??.005,u=i.wave?[...xi.slice(0,4),...Array.from({length:11},(e,t)=>[-.7+t*.14,1]),...xi.slice(8)]:xi,d=u.length;for(let{p:t,closed:f}of e){let e=t.length,p=a.length/3,m=t=>f?(t+e)%e:Vr(t,0,e-1),h=t.map(e=>yi(c,e[0],e[1],e[2],l));for(let e=0;e<3;e++)h=h.map((e,t)=>{let n=h[m(t-1)],r=h[m(t+1)],i=[e[0]*2+n[0]+r[0],e[1]*2+n[1]+r[1],e[2]*2+n[2]+r[2]],a=Pr(...i)||1;return[i[0]/a,i[1]/a,i[2]/a]});let g=0,_=[];for(let a=0;a<e;a++){let o=t[m(a-1)],s=t[m(a+1)],d=t[a],p=h[a],v=[s[0]-o[0],s[1]-o[1],s[2]-o[2]],y=[v[1]*p[2]-v[2]*p[1],v[2]*p[0]-v[0]*p[2],v[0]*p[1]-v[1]*p[0]],b=Pr(...y)||1;a&&(g+=Pr(d[0]-t[a-1][0],d[1]-t[a-1][1],d[2]-t[a-1][2]));let x=f?1:Vr(Ar(a,e-1-a)/2,0,1),S=n*(.86+.14*Nr(x)),C=f||x>0?1:-.3;for(let[e,t]of u){let n=[d[0]+y[0]/b*e*S,d[1]+y[1]/b*e*S,d[2]+y[2]/b*e*S],a=p;for(let e=0;e<3;e++){let e=c(n[0],n[1],n[2]);a=yi(c,n[0],n[1],n[2],l),n[0]-=a[0]*e,n[1]-=a[1]*e,n[2]-=a[2]*e}let o=r*Ar(t,C)*(t>0&&i.wave?jr(.15,1+i.wave(g,e)):1);_.push([n[0]+a[0]*o,n[1]+a[1]*o,n[2]+a[2]*o])}}let v=(e,t)=>_[m(e)*d+Vr(t,0,d-1)];for(let t=0;t<e;t++)for(let e=0;e<d;e++){let n=v(t-1,e),r=v(t+1,e),i=v(t,e-1),s=v(t,e+1),c=[r[0]-n[0],r[1]-n[1],r[2]-n[2]],l=[s[0]-i[0],s[1]-i[1],s[2]-i[2]],u=[c[1]*l[2]-c[2]*l[1],c[2]*l[0]-c[0]*l[2],c[0]*l[1]-c[1]*l[0]],d=-(Pr(...u)||1);a.push(...v(t,e)),o.push(u[0]/d,u[1]/d,u[2]/d)}let y=(e>>1)*d+(d>>1),b=h[e>>1];if(o[(p+y)*3]*b[0]+o[(p+y)*3+1]*b[1]+o[(p+y)*3+2]*b[2]<0)for(let e=p*3;e<o.length;e++)o[e]=-o[e];for(let t=0;t<(f?e:e-1);t++)for(let n=0;n<d-1;n++){let r=p+t*d+n,i=r+1,a=p+(t+1)%e*d+n,o=a+1;s.push(r,i,a,i,o,a)}}return vi(a,o,s)}let Ci=(e,t,n=40,r=0)=>({closed:!1,p:ri(t,n).map(t=>bi(e,t,r))}),wi=(e,t,n,r,i,a=40)=>({closed:!0,p:Array.from({length:a},(o,s)=>{let c=s/a*Br,l=Ir(c),u=Fr(c),d=[n[0]*l+r[0]*u,n[1]*l+r[1]*u,n[2]*l+r[2]*u],f=i;for(let n=0;n<40;n++){let n=e.f(t[0]+d[0]*f,t[1]+d[1]*f,t[2]+d[2]*f);if(f-=n*.85,Mr(n)<3e-4)break}return[t[0]+d[0]*f,t[1]+d[1]*f,t[2]+d[2]*f]})}),Ti=(e,t,n)=>e.map(({p:e,closed:r})=>({closed:r,p:e.map((i,a)=>{let o=e.length,s=e[r?(a+o-1)%o:jr(0,a-1)],c=e[r?(a+1)%o:Ar(o-1,a+1)],l=yi(t.f,i[0],i[1],i[2],.005),u=[c[0]-s[0],c[1]-s[1],c[2]-s[2]],d=[u[1]*l[2]-u[2]*l[1],u[2]*l[0]-u[0]*l[2],u[0]*l[1]-u[1]*l[0]],f=Pr(...d)||1;return bi(t,[i[0]+d[0]/f*n,i[1]+d[1]/f*n,i[2]+d[2]/f*n])})}));function Ei(e,t){let n=[];for(let{p:r,closed:i}of e){let e=r.length;if(r.every(t)){n.push({p:r,closed:i});continue}let a=0;if(i)for(;a<e&&t(r[a]);)a++;let o=[];for(let i=0;i<=e;i++){let s=i<e?r[(a+i)%e]:null;s&&t(s)?o.push(s):(o.length>5&&n.push({p:o,closed:!1}),o=[])}}return n}function Di(e,t,n,r,i,a=0,o=0){let s=9,c=-9,l=0;for(let[e,t]of r)s=Ar(s,t),c=jr(c,t),l=jr(l,e);let u=9,d=-9,f=0;for(let e=0;e<24;e++){let r=e/24*Br-Lr;u=Ar(u,n(r)),d=jr(d,n(r)),f=jr(f,t(r))}let p=f+l+i*2+.004;return B((c,l,u)=>{let d=Math.atan2(c,u-e),f=Pr(c,u-e)-t(d),p=l-n(d),m=1e9;for(let e=0;e<r.length-1;e++){let t=r[e],n=r[e+1],i=n[0]-t[0],a=n[1]-t[1],o=f-t[0],s=p-t[1],c=Vr((o*i+s*a)/(i*i+a*a||1),0,1);m=Ar(m,Pr(o-i*c,s-a*c))}let h=a?jr(0,a+o*jr(0,p-s)-Mr(d))*Pr(c,u-e):0;return(Pr(m,h)-i)*.9},[-p,u+s-i*2,e-p,p,d+c+i*2,e+p])}let Oi=(e,t,n,r=30)=>({closed:!0,c:e,p:Array.from({length:r},(i,a)=>{let o=a/r*Math.PI*2,s=Math.cos(o)*t,c=Math.sin(o)*t;return n?[e[0]+n[0]*s+n[2]*c,e[1]+n[3]*s+n[5]*c,e[2]+n[6]*s+n[8]*c]:[e[0]+s,e[1],e[2]+c]})});function ki(e){let t=new Float32Array(e.n*6),n=new Float32Array(e.n*6),r=new Uint32Array(e.idx.length*2);t.set(e.pos),n.set(e.nor),r.set(e.idx);for(let r=0;r<e.n*3;r++){let i=r%3==0?-1:1;t[e.n*3+r]=e.pos[r]*i,n[e.n*3+r]=e.nor[r]*i}for(let t=0;t<e.idx.length;t+=3)r[e.idx.length+t]=e.idx[t]+e.n,r[e.idx.length+t+1]=e.idx[t+2]+e.n,r[e.idx.length+t+2]=e.idx[t+1]+e.n;return{pos:t,nor:n,idx:r,n:e.n*2}}let q=e=>(t,n,r,i)=>{i.i=[e,0,0,0],i.w=[1,0,0,0]};function Ai(e,...t){let n=[];return(r,i,a,o)=>{e(r,i,a,o);let s=0;n.length=0;for(let[e,o]of t){let t=Vr(o(r,i,a),0,1);t>.002&&(n.push([typeof e==`number`?e:e(r),t]),s+=t)}if(!s)return;let c=s>1?1/s:1,l=1-s*c;for(let e of n)e[1]*=c;for(let e=0;e<4;e++)o.w[e]*l>.002&&n.push([o.i[e],o.w[e]*l]);ji(n,o)}}function ji(e,t){e.sort((e,t)=>t[1]-e[1]);let n=0;for(let t=0;t<4;t++)n+=e[t]?.[1]??0;for(let r=0;r<4;r++)t.i[r]=e[r]?.[0]??0,t.w[r]=(e[r]?.[1]??0)/(n||1)}let Mi=.022,Ni=new at,J=e=>(Ni.setHex(e),[Ni.r,Ni.g,Ni.b]),Y=(e,t,n)=>{e[0]+=(t[0]-e[0])*n,e[1]+=(t[1]-e[1])*n,e[2]+=(t[2]-e[2])*n},Pi=(e,t)=>{e[0]*=t,e[1]*=t,e[2]*=t};function X(e,t){let n=e=>Vr(Math.round(e*t),0,255);return n(e>>16&255)<<16|n(e>>8&255)<<8|n(e&255)}function Z(e,t,n){let r=r=>Math.round(F(e>>r&255,t>>r&255,n))<<r;return r(16)|r(8)|r(0)}let Fi=null;function Ii(){if(Fi)return Fi;let t=/* @__PURE__ */ new Uint8Array(262144),n=(e,t,n,r)=>{let i=Math.floor(e),a=Math.floor(t),o=I(0,1,e-i),s=I(0,1,t-a),c=(e,t)=>Wr((e%n+n)%n+(t%n+n)%n*997,r);return F(F(c(i,a),c(i+1,a),o),F(c(i,a+1),c(i+1,a+1),o),s)},r=(e,t,n,r)=>{let i=Math.floor(e),a=Math.floor(t),o=9,s=9;for(let c=-1;c<=1;c++)for(let l=-1;l<=1;l++){let u=i+l,d=a+c,f=(u%n+n)%n+(d%n+n)%n*991,p=Math.hypot(u+.5+(Wr(f,r)-.5)*.85-e,d+.5+(Wr(f,r+1)-.5)*.85-t);p<o?(s=o,o=p):p<s&&(s=p)}return s-o};for(let e=0;e<256;e++)for(let i=0;i<256;i++){let a=i/256,o=e/256,s=(e*256+i)*4,c=a*24,l=o*24,u=Math.floor(c)+Math.floor(l)&1,d=Math.sin(c%1*Math.PI),f=Math.sin(l%1*Math.PI);t[s]=255*Vr((u?d*(.55+.45*f):f*(.55+.45*d))*.85+n(a*60,o*60,60,5)*.15,0,1),t[s+1]=255*Vr(I(0,.35,r(a*22,o*22,22,3))*.75+n(a*12,o*12,12,8)*.25,0,1),t[s+2]=255*Vr(n(a*64,o*64,64,11)*.5+n(a*24,o*24,24,12)*.3+n(a*9,o*9,9,13)*.2,0,1);let p=o*14,m=9,h=9,g=0;for(let e=-1;e<=1;e++){let t=Math.floor(p)+e,n=(t%2+2)%2*.5,r=Math.round(a*14-n);for(let e=-1;e<=1;e++){let i=((r+e)%14+14)%14+(t%14+14)%14*83,o=r+e+n+(Wr(i,21)-.5)*.16,s=t+.5+(Wr(i,22)-.5)*.16,c=Math.hypot(a*14-o,(p-s)*1.12);c<m?(h=m,m=c,g=p-s):c<h&&(h=c)}}t[s+3]=255*Vr(I(0,.32,h-m)*(.72-g*.45),0,1)}let s=new Jn(t,256,256,o);return s.wrapS=s.wrapT=e,s.generateMipmaps=!0,s.minFilter=a,s.magFilter=i,s.anisotropy=4,s.needsUpdate=!0,Fi=s}let Li=null;function Ri(){if(Li)return Li;let e=new er({vertexColors:!0,roughness:1,metalness:1});return e.onBeforeCompile=e=>{e.uniforms.uGrain={value:Ii()},e.vertexShader=`attribute vec4 aSurf; attribute vec4 aGrain; varying vec4 vSurf; varying vec4 vGrain; varying vec2 vGuv;\n${e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 vSurf = aSurf; vGrain = aGrain; vGuv = uv;`)}`;let t=Dr.lights_physical_pars_fragment.replace(`vec3 irradiance = dotNL * directLight.color;`,`float wl = dot( geometryNormal, directLight.direction ); float sk = max( vSurf.w, 0.0 );
       vec3 wrapW = vec3( 0.42, 0.16, 0.10 ) * sk;
       vec3 softNL = saturate( ( vec3( wl ) + wrapW ) / ( 1.0 + wrapW ) );
       vec3 irradiance = softNL * directLight.color;`);e.fragmentShader=`varying vec4 vSurf; varying vec4 vGrain; varying vec2 vGuv; uniform sampler2D uGrain;
float grainH( vec2 u ) { return dot( texture2D( uGrain, u, 0.6 ) - 0.5, vGrain ); }
${e.fragmentShader.replace(`#include <lights_physical_pars_fragment>`,t).replace(`#include <color_fragment>`,`#include <color_fragment>
 diffuseColor.rgb = clamp( diffuseColor.rgb, 0.0, 1.0 );`).replace(`#include <roughnessmap_fragment>`,`
#ifdef CLAY_PLAIN
 float gh = 0.0;
#else
 float gh = grainH( vGuv );
#endif
 float roughnessFactor = clamp( vSurf.x - gh * 40.0, 0.06, 1.0 );`).replace(`#include <metalnessmap_fragment>`,`float metalnessFactor = saturate( vSurf.y );
#ifdef CLAY_PLAIN
 metalnessFactor *= 0.55;
#endif
`).replace(`#include <normal_fragment_maps>`,`
#ifndef CLAY_PLAIN
      { vec2 dx = dFdx( vGuv ), dy = dFdy( vGuv );
        float bx = grainH( vGuv + dx ) - gh, by = grainH( vGuv + dy ) - gh;
        vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition );
        vec3 r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 );
        normal = normalize( abs( det ) * normal - sign( det ) * ( bx * r1 + by * r2 ) + vec3( 0.0, 0.0, 1e-12 ) ); }
#endif
      { vec3 vd = normalize( vViewPosition ); normal = normalize( normal + vd * max( 0.0, 0.1 - dot( normal, vd ) ) ); }`).replace(`#include <emissivemap_fragment>`,`totalEmissiveRadiance += diffuseColor.rgb * vSurf.z;
#ifdef CLAY_PLAIN
 totalEmissiveRadiance += diffuseColor.rgb * 0.05;
#endif
`).replace(`vec3 outgoingLight = totalDiffuse`,`float fz = max( - vSurf.w, 0.0 ); float nvw = saturate( dot( normal, normalize( vViewPosition ) ) );
      totalDiffuse *= 1.0 + fz * 2.2 * pow( 1.0 - nvw, 2.5 );
      vec3 outgoingLight = totalDiffuse`)}`},e.customProgramCacheKey=()=>`wl-clay`,Li=e}let zi=!1,Bi=kr.ready.then(()=>{zi=!0},()=>{}),Vi=null;function Hi(e){let t=Vi={out:[],play:!1,at:0};try{e()}finally{Vi=null}return t.out}function Ui(e){let t=new en,n=(e,n,r)=>{t.setAttribute(e,new zt(n,r))};return n(`position`,e.pos,3),n(`normal`,e.nor,3),n(`uv`,e.uv,2),n(`color`,e.col,3),n(`aSurf`,e.surf,4),n(`aGrain`,e.gr,4),e.si&&n(`skinIndex`,e.si,4),e.sw&&n(`skinWeight`,e.sw,4),t.setIndex(new zt(e.idx,1)),t.computeBoundingSphere(),t}let Wi=/* @__PURE__ */ new Map,Gi=(e,t=.005)=>zi?new Uint32Array(kr.simplify(e.idx,e.pos,3,0,t,[`ErrorAbsolute`])[0]):e.idx;var Ki=class{detail;key;bones;items=[];occ=[];constructor(e=1,t=``,n=0){this.detail=e,this.key=t,this.bones=n;let r=e;if(this.cells=1+(e-1)*.55,this.err=(t.startsWith(`head`)?18e-5:3e-4)*e*e,t){let e=`${t}@${r}`,n=Wi.get(e);this.known=n??null,Wi.delete(e),n&&Wi.set(e,n),this.key=e}}known=null;cells;err;part(e,t,n,r=null,i=!0){if(Vi?.play)return this;let a=this.items.length;return this.items.push({sc:this.known?.[a]??{raw:hi(e,{...n,cell:Math.min((n.shell??1)/2,n.cell*(1+(this.cells-1)*Vr((n.cell-.0032)/.0055,.06,1)))})},p:t,skin:r,seed:a*3.7}),i&&this.occ.push(e),this}loose=[];hang(e){return this.bones+this.loose.push(e)-1}shadow(e){return this.occ.push(e),this}raw(e,t,n=null){return this.items.push({sc:{raw:e,own:!0},p:t,skin:n,seed:this.items.length*3.7}),this}line(e,t,n=null){if(Vi?.play)return this;let r=this.items.length;return this.items.push({sc:this.known?.[r]??{raw:e()},p:t,skin:n,seed:r*3.7}),this}build(){return Ui(this.bake())}bake(){if(Vi?.play)return Vi.out[Vi.at++];let e=this.occ.length?H(...this.occ):null,t=this.items.some(e=>e.skin),n=[],r=[],i=[],a=[],o=[],s=[],c=[],l=[],u=[],d=[0,0,0],f={i:[0,0,0,0],w:[1,0,0,0]};for(let{sc:p,p:m,skin:h,seed:g}of this.items){let _=p.raw,{pos:v,nor:y}=_,b=_.idx,x=J(m.col),S=m.grain??[0,0,0,0],C=typeof m.uv==`object`?m.uv:[m.uv??8,m.uv??8,m.uv??8,m.uv??8],w=new Float32Array(_.n*3),T=h?new Float32Array(_.n*8):null,E=new Float32Array(_.n),D=p.ao??=new Float32Array(_.n).fill(-1),O=p.edge??=new Float32Array(_.n).fill(-9);for(let e=0;e<_.n;e++){let t=v[e*3],n=v[e*3+1],r=v[e*3+2];if(d[0]=x[0],d[1]=x[1],d[2]=x[2],m.tint?.(t,n,r,y[e*3],y[e*3+1],y[e*3+2],d),m.mot&&Pi(d,1+m.mot*(L(t*22+g,n*22,r*22)*.6+L(t*60,n*60+g,r*60)*.4)),w[e*3]=d[0],w[e*3+1]=d[1],w[e*3+2]=d[2],T){h(t,n,r,f);for(let t=0;t<4;t++)T[e*8+t]=f.i[t],T[e*8+4+t]=f.w[t]}}if(zi&&!p.own&&_.n>60){let e=new Float32Array(_.n*8);for(let t=0;t<_.n;t++){for(let n=0;n<3;n++)e[t*8+n]=y[t*3+n],e[t*8+3+n]=Math.sqrt(Vr(w[t*3+n],0,1));if(T)for(let n=0;n<4;n++){let r=T[t*8+n],i=T[t*8+4+n];e[t*8+6]+=i*(r*.618%1),e[t*8+7]+=i*(r*.7549%1)}}b=kr.simplifyWithAttributes(b,v,3,e,8,[.0035,.0035,.0035,.009,.009,.009,Mi,Mi],null,0,this.err*(m.fine??1),[`ErrorAbsolute`])[0]}let ee=new Uint8Array(_.n);for(let t=0;t<b.length;t++){let n=b[t];if(ee[n])continue;ee[n]=1;let r=v[n*3],i=v[n*3+1],a=v[n*3+2],o=y[n*3],s=y[n*3+1],c=y[n*3+2],l=1;if(d[0]=w[n*3],d[1]=w[n*3+1],d[2]=w[n*3+2],e){if(D[n]<0){let t=0;for(let[n,l]of qi)t+=Math.max(0,n-e.f(r+o*n,i+s*n,a+c*n))/n*l;D[n]=t}if(l=Vr(1-D[n]*(m.ao??1),.12,1),m.worn){if(O[n]<-8){let t=.007,o=e.f;O[n]=(o(r+t,i,a)+o(r-t,i,a)+o(r,i+t,a)+o(r,i-t,a)+o(r,i,a+t)+o(r,i,a-t))/(6*t)}let t=Vr((O[n]-.17)*3.2,-.6,1)*m.worn;if(t>0){let e=t*(.7+.5*L(r*90,i*90,a*90));Y(d,[Math.min(1,d[0]*2+.07),Math.min(1,d[1]*2+.06),Math.min(1,d[2]*2+.05)],Vr(e,0,1))}else Pi(d,1+t);E[n]=-t*.12}}w[n*3]=d[0]*F(1,l,.9),w[n*3+1]=d[1]*l,w[n*3+2]=d[2]*l}let k=/* @__PURE__ */ new Map,A=[m.rough??.8,m.metal??0,m.emi??0,m.soft?m.soft:-(m.fuzz??0)],j=(e,u)=>{let d=e*3+u,f=k.get(d);if(f!==void 0)return f;f=n.length/3,k.set(d,f);let p=v[e*3],m=v[e*3+1],h=v[e*3+2];if(n.push(p,m,h),r.push(y[e*3],y[e*3+1],y[e*3+2]),u===0?i.push(h*C[0],m*C[1]):u===1?i.push(p*C[2],h*C[3]):i.push(p*C[0],m*C[1]),a.push(w[e*3],w[e*3+1],w[e*3+2]),o.push(Vr(A[0]+E[e],.06,1),A[1],A[2],A[3]),s.push(...S),t){if(T)for(let t=0;t<4;t++)c.push(T[e*8+t]),l.push(T[e*8+4+t]);else c.push(0,0,0,0),l.push(1,0,0,0)}return f};for(let e=0;e<b.length;e+=3){let t=b[e],n=b[e+1],r=b[e+2],i=Math.abs(y[t*3]+y[n*3]+y[r*3]),a=Math.abs(y[t*3+1]+y[n*3+1]+y[r*3+1]),o=Math.abs(y[t*3+2]+y[n*3+2]+y[r*3+2]),s=i>a&&i>o?0:a>o?1:2;u.push(j(t,s),j(n,s),j(r,s))}}if(this.key)for(Wi.set(this.key,this.items.map(e=>e.sc));Wi.size>12;)Wi.delete(Wi.keys().next().value);let p=e=>new Float32Array(e),m={pos:p(n),nor:p(r),uv:p(i),col:p(a),surf:p(o),gr:p(s),si:t?new Uint16Array(c):null,sw:t?p(l):null,idx:new Uint32Array(u)};return Vi?.out.push(m),m}};let qi=[[.006,.16],[.016,.24],[.04,.3],[.09,.26]],Ji=.27,Yi=.27,Xi={human:{s:1,head:1,f:0,el:0,eye:0},elf:{s:1.12,head:1.02,f:0,el:0,eye:.02},orc:{s:1.15,head:1.1,f:0,el:0,eye:.025},goblin:{s:.76,head:.86,f:.07,el:.3,eye:-.03},lizardfolk:{s:1.07,head:1.04,f:0,el:0,eye:.012},mushroom:{s:.87,head:.92,f:.035,el:.15,eye:-.018}},Zi=[0,.47,0],Qi=[0,.62,0],$i=e=>Math.min(1,e.s),ea=e=>I(.56,.9,e);function ta(e,t,n,r){let i=$i(e),a=ea(n),o=Zi[1]+i*(Qi[1]-Zi[1]);return[F(i,e.s,a)*t,F(Zi[1]+i*(n-Zi[1]),o+e.s*(n-Qi[1]),a),F(i,e.s,a)*r+e.f]}function na(e,t,n){let r=Math.min(Math.abs(e),.2),i=n-(-.205-.075*I(.5,1.15,t)+.055*(r/.2)**2+.026),a=t-.486,o=Math.abs(e)-.241,s=Math.max(.045-Math.abs(a-o),0),c=Math.max(a,o,n-.225)+s*s/.18,l=Math.max(.06-Math.abs(i-c),0);return Math.min(i,c)-l*l/.24}let Q={body:0,sh1:1,sh2:2,up:3,fo:4,ha:5,fi:6,th:18,per:20,chest:41,count:42};function ra(e){let t=Jr(e.sx,0,e.sz),n=Xr(t,Jr(e.ex,0,e.ez)),r=Xr(n,Jr(e.hx,e.hy,e.hz)),i=Yr(t,[0,-1,0]),a=Yr(n,[0,-1,0]),o=Zr(e.S,[i[0]*Ji,i[1]*Ji,i[2]*Ji]),s=Zr(o,[a[0]*Yi,a[1]*Yi,a[2]*Yi]);return{...e,Mu:t,Mf:n,Mh:r,dU:i,dF:a,E:o,W:s}}function ia(e,t,n){let r=Jr(e,0,t),i=[r[0]*n[0]+r[3]*n[1]+r[6]*n[2],r[1]*n[0]+r[4]*n[1]+r[7]*n[2],r[2]*n[0]+r[5]*n[1]+r[8]*n[2]],a=Math.hypot(...i);return{ez:Math.asin(Vr(i[0]/a,-1,1)),ex:Math.atan2(-i[2],-i[1])}}let aa={S:[.2,1.12,0],sx:-.68,sz:.2,...ia(-.68,.2,[-.31,-.235,.92]),hx:-.14,hy:0,hz:.16,curl:.16,tip:.3},oa={S:[.27,1.07,.24],sx:-.787,sz:.067,ex:-.694,ez:-.1,hx:-.3,hy:0,hz:.05,curl:.42,tip:.5},sa=[{base:[-.03,-.079,.001],splay:-.18,rest:-.06,fold:.03,len:[.0425,.0265,.0225],r:.0094},{base:[-.0098,-.083,.0035],splay:-.05,rest:-.012,fold:.005,len:[.047,.0305,.023],r:.0096},{base:[.0103,-.0795,.0025],splay:.09,rest:.04,fold:-.02,len:[.0435,.0285,.0225],r:.009},{base:[.0288,-.0705,-.001],splay:.25,rest:.115,fold:-.05,len:[.0335,.021,.0195],r:.0079}],ca={human:{fat:1,long:1,claw:!1},elf:{fat:.9,long:1.08,claw:!1},orc:{fat:1.2,long:1,claw:!1},goblin:{fat:.9,long:1.16,claw:!0},lizardfolk:{fat:1.02,long:1.04,claw:!0},mushroom:{fat:1.16,long:.84,claw:!1}},la=[.1,.2,.13],ua=e=>F(1,e.fat,.85),da=(e,t)=>{let n=sa[e].base;return[n[0]*ua(t),n[1],n[2]*t.fat]},fa={at:[-.019,-.013,-.005],len:[.0415,.0325,.0275],r:[.0135,.0116,.0104,.0088]},pa={open:[[-.66,-.72,-.2],[-.5,-.86,-.12],[-.3,-.95,-.05],[-.8,0,.6],[-.85,0,.5],[-.88,0,.45]],rest:[[-.58,-.78,-.2],[-.32,-.94,-.12],[-.06,-.99,-.08],[-.8,0,.5],[-.88,0,.4],[-.9,0,.35]],fist:[[-.36,-.68,-.64],[.34,-.74,-.58],[.9,-.42,-.08],[-.9,0,.1],[-.75,.1,-.6],[-.35,-.2,-.9]],up:[[-.76,-.62,-.14],[-.98,-.16,.02],[-.98,.16,.06],[-.55,.45,.7],[-.1,.75,.65],[.1,.8,.6]]},ma=e=>[fa.at[0]*ua(e),fa.at[1],fa.at[2]],ha=e=>{let t=Math.hypot(...e)||1;return[e[0]/t,e[1]/t,e[2]/t]};function ga(e){let t=sa.map((t,n)=>{let r=Math.cos(t.splay),i=Math.sin(t.splay),a=[da(n,e)],o=[],s=[],c=t.r*e.fat,l=0;return t.len.forEach((t,n)=>{l+=la[n];let c=[i*Math.cos(l),-r*Math.cos(l),-Math.sin(l)],u=[i*Math.sin(l),-r*Math.sin(l),Math.cos(l)];o.push(c),s.push(u);let d=a[n];a.push([d[0]+c[0]*t*e.long,d[1]+c[1]*t*e.long,d[2]+c[2]*t*e.long])}),{p:a,d:o,up:s,r:[c,c*.965,c*.9,c*.8]}}),n=[ma(e)],r=[],i=[],a=F(1,e.long,.6);for(let e=0;e<3;e++){let t=ha(pa.open[e]),o=pa.open[e+3],s=o[0]*t[0]+o[1]*t[1]+o[2]*t[2],c=fa.len[e]*a;r.push(t),i.push(ha([o[0]-t[0]*s,o[1]-t[1]*s,o[2]-t[2]*s]));let l=n[e];n.push([l[0]+t[0]*c,l[1]+t[1]*c,l[2]+t[2]*c])}return t.push({p:n,d:r,up:i,r:fa.r.map(t=>t*e.fat)}),t}let _a=(e,t,n,r,i=0)=>[e[0]+t[0]*n+(r?r[0]*i:0),e[1]+t[1]*n+(r?r[1]*i:0),e[2]+t[2]*n+(r?r[2]*i:0)],va=(e,t)=>{let n=[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]];return[n[0],e[0],t[0],n[1],e[1],t[1],n[2],e[2],t[2]]};function ya(e){let t=e.fat,n=ua(e),r=ga(e),i=V(.016,z([[0,.05,0],[0,.012,0],[0,-.012,-.001]],[.0255*t,.0258*t,.027*t],{flat:[0,0,1],k:1.28,n:8}),...sa.map((n,r)=>{let i=da(r,e);return ni([i[0]*.62,-.012,0],[i[0]*.98,i[1]+.004,i[2]-.0015],.0122*t,.0104*t)}),R([-.021*n,-.034,-.0095],[.0145*t,.027,.0125*t],[0,0,-.42]),R([.0225*n,-.036,-.0075],[.0118*t,.029,.0112*t],[0,0,.08])),a=[],o=[];r.forEach((t,n)=>{let r=n===4,[i,s,c,l]=t.p,u=t.r,d=t.up,f=Math.hypot(...Qr(l,c)),p=_a(c,t.d[2],f-u[3]*.78),m=z([_a(i,t.d[0],r?.004:-.012),r?_a(i,t.d[0],.02):i,$r(i,s,r?.72:.5),s,$r(s,c,.5),c,$r(c,p,.5),p],[u[0]*.98,u[0],u[0]*(r?.92:.965),+u[1],u[1]*.955,+u[2],u[2]*.97,u[3]*.93],{n:28,flat:d[1],k:1.06});m=V(u[2]*.9,m,R(_a(c,t.d[2],f*.48,d[2],-u[2]*.1),[u[2]*.72,f*.3,u[2]*.72],[0,0,0]));let h=va(t.d[2],d[2]);if(e.claw)o.push(z([_a(p,t.d[2],-u[3]*.5,d[2],u[3]*.42),_a(p,t.d[2],.008,d[2],u[3]*.4),_a(p,t.d[2],.0165,d[2],-.0022)],[u[3]*.58,u[3]*.44,9e-4],{n:10}));else{let e=u[2]*.93,n=_a(c,t.d[2],f*.68,d[2],e*.88),i=f*(r?.35:.33);o.push(W(ui(m,62e-5),pi(ai([0,0,0],[e*.62,i,e*.6],e*.52),n,h),5e-4))}a.push(m)});let s=V(.009,i,...sa.map((n,r)=>{let i=da(r,e);return R([i[0],i[1]+.001,i[2]+.0026*t],[.0078*t,.0092,.0078*t])})),c=s.b;for(let e of a)c=[Math.min(c[0],e.b[0]),Math.min(c[1],e.b[1]),Math.min(c[2],e.b[2]),Math.max(c[3],e.b[3]),Math.max(c[4],e.b[4]),Math.max(c[5],e.b[5])];let l=[.0085,.0085,.0085,.0085,.019];return{skin:B((e,t,n)=>{let r=s.f(e,t,n),i=r;if(r>.13)return r-.06;for(let o=0;o<5;o++){let s=a[o].f(e,t,n),c=l[o]-Math.abs(r-s),u=Math.min(r,s)-(c>0?c*c/(4*l[o]):0);u<i&&(i=u)}return i},c),nails:H(...o)}}let ba=(e,t,n,r,i)=>{let a=i[0]-r[0],o=i[1]-r[1],s=i[2]-r[2],c=e-r[0],l=t-r[1],u=n-r[2],d=Vr((c*a+l*o+u*s)/(a*a+o*o+s*s),0,1);return Math.hypot(c-a*d,l-o*d,u-s*d)};function xa(e,t=!1,n=!1){let r=[e.dU[0]+e.dF[0],e.dU[1]+e.dF[1],e.dU[2]+e.dF[2]],i=Math.hypot(...r);return(a,o,s,c)=>{let l=a>0?0:Q.per,u=Math.abs(a),d=1;if(n){let t=Vr(((u-e.S[0])*e.dU[0]+(o-e.S[1])*e.dU[1]+(s-e.S[2])*e.dU[2])/Ji,0,1),n=e.S[1]+e.dU[1]*Ji*t-o;d=I(.19,.07,n)}if(!t){let t=Math.min(ba(u,o,s,e.S,e.E),ba(u,o,s,e.E,e.W)),r=Math.max(0,u-.1),i=Math.max(.5-o,0,o-1.1),a=Math.max(0,Math.abs(s)-.03),c=Math.hypot(r,i,a);d*=(n?I(.16,.92,c/(c+t+1e-6)):I(.38,.68,c/(c+t+1e-6)))*I(.6,.72,o),n&&(d*=F(1,F(.45,1,I(0,.11,u-F(.08,.215,I(1.13,.9,o)))),I(.02,.07,s)))}let f=((u-e.E[0])*r[0]+(o-e.E[1])*r[1]+(s-e.E[2])*r[2])/i,p=n?0:I(-.05,.05,f)*I(.6,.95,d);if(p>=1){c.i=[Q.fo+l,0,0,0],c.w=[1,0,0,0];return}let m=d*3,h=Math.min(2,Math.floor(m)),g=m-h,_=[Q.body,Q.sh1+l,Q.sh2+l,Q.up+l];c.i=[_[h],_[h+1],Q.fo+l,0],c.w=[(1-g)*(1-p),g*(1-p),p,0]}}function Sa(e,t){let n=e.Mh,r=ga(t),i=[0,0,0,0,0],a=(e,t,n,r,i,a)=>{let o=e.p[t];return(n-o[0])*a[0]+(r-o[1])*a[1]+(i-o[2])*a[2]},o=r.map(e=>[e.d[0],ha(Zr(e.d[0],e.d[1])),ha(Zr(e.d[1],e.d[2]))]);return(t,s,c,l)=>{let u=t>0?0:Q.per,d=Math.abs(t)-e.W[0],f=s-e.W[1],p=c-e.W[2],m=n[0]*d+n[3]*f+n[6]*p,h=n[1]*d+n[4]*f+n[7]*p,g=n[2]*d+n[5]*f+n[8]*p,_=I(.024,-.012,h);for(let e=0;e<5;e++){let t=r[e];i[e]=Math.min(ba(m,h,g,t.p[0],t.p[1])-t.r[0],ba(m,h,g,t.p[1],t.p[2])-t.r[1],ba(m,h,g,t.p[2],t.p[3])-t.r[2])}let v=0;for(let e=1;e<4;e++)i[e]<i[v]&&(v=e);let y=r[4],b=Q.th+u,x=I(.002,.034,a(y,0,m,h,g,y.d[0]))*I(.013,.002,i[4]);if(x>0&&i[4]<i[v]){let e=I(-.009,.009,a(y,1,m,h,g,o[4][1]))*x,t=I(-.007,.007,a(y,2,m,h,g,o[4][2]))*x;l.i=[_<1?Q.fo+u:Q.ha+u,b,b+1,b+2],l.w=[1-x,x-e,e-t,t],_<1&&(l.i=[Q.fo+u,b,Q.ha+u,0],l.w=[1-_,x*_,(1-x)*_,0]);return}let S=r[v],C=a(S,0,m,h,g,S.up[0]),w=I(-.012,.011,a(S,0,m,h,g,S.d[0])-.4*Math.max(0,-C)),T=I(-.0085,.0085,a(S,1,m,h,g,o[v][1]))*w,E=I(-.007,.007,a(S,2,m,h,g,o[v][2]))*w,D=Q.fi+u+v*3;if(T>0){l.i=[Q.ha+u,D,D+1,D+2],l.w=[1-w,w-T,T-E,E];return}let O=-1;for(let e=Math.max(0,v-1);e<=Math.min(3,v+1);e++)e!==v&&(O<0||i[e]<i[O])&&(O=e);let ee=.5*I(.006,0,i[O]-i[v]);l.i=[Q.ha+u,D,Q.fi+u+O*3,Q.fo+u],l.w=[(1-w)*_,w*(1-ee)*_,w*ee*_,1-_]}}let Ca={t:0,a:0,d:0};function wa(e,t,n,r){t=Math.abs(t);let i=(e,i,a)=>Vr(((t-e[0])*i[0]+(n-e[1])*i[1]+(r-e[2])*i[2])/a,-.3,1.4),a=i(e.S,e.dU,Ji),o=i(e.E,e.dF,Yi),s=I(-.12,.12,o),c=s>.5?e.Mf:e.Mu,l=s>.5?e.E:e.S,u=t-l[0],d=n-l[1],f=r-l[2];return Ca.t=F(Math.min(a,1),1+o,s),Ca.a=Math.atan2(c[0]*u+c[3]*d+c[6]*f,c[2]*u+c[5]*d+c[8]*f),Ca.d=Math.hypot(u,d,f),Ca}function Ta(e,t,n){return(r,i,a)=>{let o=wa(e,r,i,a),s=r>0?n:n+9,c=Math.cos(o.a),l=L(o.t*5.2+.7*c,Math.sin(o.a)*1.1+s,c*1.1),u=Math.exp(-(((o.t-1.02)/.24)**2)),d=Math.exp(-(((o.t-1.8)/.16)**2)),f=Math.exp(-(((o.t-.12)/.2)**2)),p=Math.sin(o.t*46+1.6*c+2.2*L(o.t*6,c*1.4+s,3))*(.55+.45*c);return t*(.0058*qr(l)*(.45+.6*u+.5*d+.4*f)+.0052*p*(u*.9+d*.75))}}function Ea(e,t){return(n,r,i)=>{let a=Math.atan2(n,i);return e*(.0085*qr(Gr(a+r*1.16,1.9,r*2.4+t,t))+.0036*qr(Gr(a-r*.87,4.6,r*6,t+4)))}}let Da=(e,t={})=>{let n=J(X(e,.55)),r=J(Z(e,0xffe8c8,.14));return{col:e,rough:.86,fuzz:.55,grain:[55e-5,0,4e-4,0],uv:13,mot:.1,ao:1.1,...t,tint:(e,i,a,o,s,c,l)=>{Y(l,n,.35*I(.2,-.9,s)),Y(l,r,.5*I(.3,1,s)),t.tint?.(e,i,a,o,s,c,l)}}},Oa=(e,t={})=>({col:e,rough:.52,grain:[0,.0011,5e-4,0],uv:12,mot:.16,worn:.55,ao:1.1,...t}),ka=(e,t={})=>({col:e,rough:.4,metal:.72,grain:[0,0,32e-5,0],uv:5,mot:.08,worn:.8,ao:1.15,...t}),Aa=(e,t={})=>{let n=e>>16&255;e>>8&255;let r=e&255,i=n>150&&n-r>60,a=Math.abs(n-r)<16&&n>140;return{col:e,rough:i||a?.4:.6,metal:i?.55:a?.6:.1,grain:[9e-4,0,0,0],uv:16,worn:.35,...t}},ja=0xc79a45,Ma={cell:.0098},Na={human:{r:.055,z:-.007},elf:{r:.047,z:-.007},orc:{r:.079,z:-.015},goblin:{r:.043,z:-.011},lizardfolk:{r:.065,z:-.02},mushroom:{r:.082,z:.004}};function Pa(e,t){let n=V(.05,Ia(e),z([[0,1.04,t.z],[0,1.12,t.z],[0,1.2,t.z]],[t.r*.7,t.r+.017,t.r+.0075],{n:8}));return U(W(n,si([0,1.172,t.z],[0,1,.34]),.007),ni([0,1.15,t.z],[0,1.3,t.z],t.r+5e-4),.005)}let Fa=(e,t,n)=>(r,i,a)=>{let o=Math.hypot(r,a-e.z),s=e.r+t-o,c=i-F(1.174,n,I(-.55,.45,(a-e.z)/(o+1e-6))),l=Math.max(0,.026-Math.abs(s-c))/.026;return Math.min(s,c)-l*l*.0065};function Ia(e){return V(.055,R([0,.985,-.002],[.158+e,.165,.102+e*.8]),R([0,.75,.012],[.138+e,.19,.105+e*1.1]),R([0,.56,0],[.168+e,.115,.13+e]),K(ni([.05,1.175,-.022],[.165,1.128,-.008],.042+e*.5,.056+e*.6)))}let La=e=>V(.045,R([0,.565,0],[.158+(e-.06),.1,.122+(e-.06)]),K(G(z([[.085,.54,.02],[.108,.55,.22],[.12,.52,.405],[.122,.42,.45],[.122,.26,.44],[.122,.1,.43]],[e+.022,e+.012,e,e*.9,e*.82,e*.7],{n:16}),.012,(e,t,n)=>.0065*qr(L(e*12,t*13,n*13+3))+.0035*Math.sin(t*90+2*L(e*9,t*9,n*9))*Hr(n-.33,.06)*I(.53,.47,t))));function Ra(e,t,n){let r=V(.02,ni([.122,.27,.436],[.122,.09,.43],.056,.046),R([.122,.05,.452],[.047,.05,.07]),R([.125,.036,.525],[.045,.036,.062]));e.part(K(G(W(r,si([0,.004,0],[0,-1,0]),.004),.006,(e,t,n)=>.0035*qr(L(e*14,t*34,n*14))*I(.06,.12,t)*I(.26,.2,t))),Oa(t),{cell:.013},q(Q.body)),e.part(K(oi([.122,.275,.436],.056,.013)),Oa(n),{cell:.0115},q(Q.body)),e.part(K(W(ui(r,.0045),B((e,t,n)=>Math.max(t-(n<.43?.026:.017),-t),[-.3,0,.3,.3,.03,.65]),.003)),Oa(1840144),{cell:.0095},q(Q.body))}let za=(e,t,n,r,i=.004)=>W(ui(e,t),B(n,r),i),Ba=[-.5,0,-.5,.5,1.4,.75],Va=e=>({on:Q.body,also:[Q.chest,ea(e[1])]});function Ha(e,t,n,r={}){let i=[];for(let a=0;a<t.length-1;a++){let o=!a,s=t[a+1];i.push(e.hang({at:t[a],to:s,...o?Va(t[0]):{on:i[a-1]},sag:1,hz:1.7+.5*a,drag:.22,max:1,wall:{on:s[1]>.7?Q.chest:Q.body,n,give:0},...r}))}return i}let Ua=(e,t,n,r=.012)=>Ai(e,...t.map((e,i)=>[e,(e,a)=>I(n[i]+r,n[i]-r,a)*(i+1<t.length?I(n[i+1]-r,n[i+1]+r,a):1)]));function Wa(e,t,n=56){return[{closed:!0,p:Array.from({length:n},(r,i)=>{let a=i/n*Br,o=Math.sin(a),s=Math.cos(a),c=.36,l=t(.2*o,.2*s);for(let n=0;n<40;n++){let n=e.f(o*c,l,s*c);if(c-=n*.9,l=t(o*c,s*c),Math.abs(n)<3e-4)break}return[o*c,l,s*c]})}]}function Ga(e,t,n,r=36){let i=n<1?e.Mu:e.Mf,a=n<1?$r(e.S,e.E,n):$r(e.E,e.W,n-1);return wi(t,a,[i[0],i[3],i[6]],[i[2],i[5],i[8]],.13,r)}let Ka=e=>[Zr(e.S,[0,.002,0]),$r(e.S,e.E,.5),e.E,$r(e.E,e.W,.5),e.W];function qa(e,t){let n=ca[t.species],r=ya(n),i=e.all?.0026:.003,a=t.species===`lizardfolk`,o=J(Z(t.skin,t.species===`human`||t.species===`elf`?0xc84a38:X(t.skin,.6),.5)),s=e.a.Mh,c=e.a.W,l=(e,t,n)=>{let r=Math.abs(e)-c[0],i=t-c[1],a=n-c[2];return[s[0]*r+s[3]*i+s[6]*a,s[1]*r+s[4]*i+s[7]*a,s[2]*r+s[5]*i+s[8]*a]},u=ga(n).flatMap((e,t)=>[...t<4?[[e.p[0],.011,.75]]:[],[e.p[1],.008,.7],[e.p[3],.01,.8]]),d={col:t.skin,fine:.3,rough:a?.42:.56,soft:a?.4:.85,mot:.05,ao:.75,grain:a?[0,0,3e-4,.0018]:[0,5e-5,22e-5,0],uv:a?11:14,tint:(e,t,n,r,i,a,s)=>{let c=l(e,t,n),d=0;for(let[e,t,n]of u)d=Math.max(d,n*Hr(Math.hypot(c[0]-e[0],c[1]-e[1],(c[2]-e[2])*.6),t));Y(s,o,.27*d)}},f=e=>{let t=pi(e,c,s);return H(t,di(t))},p=Sa(e.a,n);e.f.part(f(r.skin),d,{cell:i},p),e.f.part(f(r.nails),n.claw?{col:3813414,fine:.3,rough:.35,soft:.2}:{col:Z(t.skin,0xf8cfc2,t.species===`orc`?.12:.28),fine:.2,rough:.3,soft:.7,ao:.5},{cell:i*.72},p,!1)}function Ja(e,t,n,r){let i=n.a,a=t.outfitColor,o=n.all?.0072:.0082,s=Pa(r+.012,n.neck),c=Zr(i.W,[i.dF[0]*.012,i.dF[1]*.012,i.dF[2]*.012]),l=(e,t)=>[e[0],e[1]-t,e[2]],u=z([i.S,$r(i.S,i.E,.5),i.E,l($r(i.E,i.W,.5),.004),l(c,.002)],[.069,.066,.069,.066,.07],{n:14});u=V(.034,u,z([l(i.E,.012),l($r(i.E,i.W,.55),.026),l(c,.026)],[.05,.055,.06],{n:8}));let d=si(Zr(i.W,[-i.dF[0]*.012,-i.dF[1]*.012,-i.dF[2]*.012]),[i.dF[0],i.dF[1]+.28,i.dF[2]]),f=Ta(i,1.25,1),p=(e,t,n)=>Math.max(-.0035,f(e,t,n)),m=G(u,.014,p),h=W(ui(u,-.0205),si(Zr(i.W,[-i.dF[0]*.15,-i.dF[1]*.15,-i.dF[2]*.15]),[-i.dF[0],-i.dF[1],-i.dF[2]]),.02),g=$r(i.E,i.W,.22),_=l(i.W,.012),v=e=>[-e[0],e[1],e[2]],y=[1,-1].map(t=>e.hang({at:t>0?g:v(g),to:t>0?_:v(_),on:Q.fo+(t>0?0:Q.per),sag:.24,hz:2.1,drag:.24,max:.2,slip:.062})),b=Ai(n.skin,[e=>y[e>0?0:1],(e,t,n)=>{if(n<.1||t<.6)return 0;let r=wa(i,e,t,n);return r.t<1.15||r.d>.13||t<.66?0:.94*I(1.2,1.78,r.t)}]);e.part(K(z([$r(i.E,i.W,.3),$r(i.E,i.W,.7),Zr(i.W,[i.dF[0]*.012,i.dF[1]*.012,i.dF[2]*.012])],[.043,.036,.0265],{n:8})),{col:t.skin,rough:.56,soft:.85,mot:.05},{cell:.0078},n.skin);let x=()=>{let n=ui(m,8e-4),r=e=>gi(m,(t,n,r)=>d.f(t,n,r)+e,.011,.009,[.02,.62,.3,.42,1,.75]);e.line(()=>ki(Si(r(.021),n,.0175,.0052,{wave:(e,t)=>.28*I(.7,.86,Math.abs(t))})),Da(t.trimColor,{fuzz:.25,rough:.55}),b),e.line(()=>ki(_i(r(.0035),n,.0048,.0048,8,0)),Aa(t.trimColor),b)};if(n.all){e.part(K(U(W(m,d,.006),h,.006)),Da(a),{cell:o,shell:.0205},b),x();return}let S=V(.07,R([0,.56,0],[.19+r,.13,.15+r]),K(ni([.09,.545,.05],[.115,.535,.41],.098,.084)),ai([0,.53,.22],[.1,.066,.21],.05),ni([-.09,.505,.4],[.09,.505,.4],.08)),C=B((e,t,n)=>{let r=Vr((.52-t)/.48,0,1),i=.19+.035*r,a=.435+.025*r+.02*Math.cos(e*9),o=.016*(.35+r)*Math.sin(e*62+2.4*L(e*7,t*3,1));return Math.max(Math.hypot(Math.max(0,Math.abs(e)-i+.05),Math.max(0,Math.abs(n-a-o)-.012))-.05*(.6+.4*r),t-.55,.03-t)*.62},[-.27,.02,.33,.27,.56,.56]);S=G(V(.045,S,C),.014,(e,t,n)=>(.0055*qr(L(e*9,t*3+4,n*4))+.0042*Math.sin(e*52+2.2*L(e*5,2,n*4))*I(.12,.22,n))*I(.7,.55,t));let w=(e,t,n)=>1-I(.15,.09,Math.abs(e))*I(0,.05,n)*I(.83,.88,t),T=Ea(1,2),E=G(s,.014,(e,t,n)=>T(e,t,n)*w(e,t,n)),D=V(.03,E,K(u));D=G(D,.014,(e,t,n)=>{let r=Math.atan2(e,n);return p(e,t,n)*I(.17,.24,Math.abs(e))*I(.7,.8,t)+.0042*w(e,t,n)*Math.sin(r*21+4*Gr(r,2,t*8,0))*Hr(t-.79,.075)*I(.23,.15,Math.abs(e))}),D=W(D,Ya(d),.006),D=U(D,K(h),.006);let O=.905,ee=B((e,t,n)=>Math.max(Math.abs(e)-.36*Math.max(0,t-O),O-t,.02-n),[-.13,O,.02,.13,1.3,.3]),k=H(D,V(.05,E,S)),A=U(k,ee,.008),j=e.hang({at:[0,.5,.47],to:[0,.08,.49],on:Q.body,also:[Q.chest,.14],sag:.6,hz:1.1,drag:.3,max:.12});e.part(A,Da(a,{tint:(e,t,n,r,i,a,o)=>{h.f(Math.abs(e),t,n)<.003&&Pi(o,.55)}}),{cell:.0087,shell:.0205},Ai(b,[j,(e,t,n)=>n>.36?.9*I(.46,.2,t):0])),e.part(W(Pa(r+.0035,n.neck),B((e,t,n)=>Math.max(Math.abs(e)-.12,.88-t,-n),[-.12,.88,0,.12,1.25,.3])),Da(Z(a,0xf0e4cc,.72)),{cell:.0085},q(Q.body));let te=ui(k,5e-4),ne=n.neck.r,re=n.neck.z,ie=(e,t)=>Ci(te,[[e*(ne+.022),1.168,re+.02],[e*(ne+.02),1.14,re+ne*.8],[e*.0615,1.06,.13],...t],34),ae=Da(t.trimColor,{fuzz:.2,rough:.52}),oe=(e,t)=>.3*I(.72,.88,Math.abs(t));e.line(()=>Si([ie(-1,[[-.0195,.945,.14],[.001,.888,.14]])],te,.0145,.0048,{wave:oe}),ae,n.skin),e.line(()=>Si([ie(1,[[.0195,.945,.14],[-.0095,.865,.14],[-.036,.79,.14]])],te,.0145,.0072,{wave:oe}),ae,n.skin),x();let se=V(.03,s,W(k,B((e,t)=>Math.abs(t-.79)-.09,Ba))),M=(e,t)=>.79-t*.06,ce=Da(t.trimColor,{fuzz:.35,rough:.62});e.line(()=>Si(Wa(se,M,90),se,.0365,.0088,{wave:(e,t)=>.34*Math.cos(t*9.2+.9*Math.sin(e*9))-.18}),ce,q(Q.body));let le=.075,N=io(se,le,.785)+.013,ue=Ha(e,[[le,.782,N+.006],[.08299999999999999,.7,N+.022],[.089,.615,N+.024]],[0,0,1],{max:.9});if(e.part(G(V(.006,z([[le,.778,N+.004],[.088,.735,N+.02],[.087,.67,N+.022],[.096,.612,N+.024]],[.013,.021,.0235,.025],{flat:[.2,.05,1],k:3,n:16}),z([[le,.778,N+.002],[.06,.735,N+.016],[.051,.69,N+.016],[.048,.652,N+.017]],[.012,.018,.0205,.0215],{flat:[-.2,.05,1],k:3,n:14})),.003,(e,t)=>.0017*Math.sin((e-.12*t)*520)),ce,{cell:.0066},Ua(q(Q.body),ue,[.768,.7])),e.part(G(R([le,.784,N],[.027,.0235,.0195]),.003,(e,t)=>.0018*Math.sin((e*.8+t)*330)),ce,{cell:.0064},q(Q.body)),t.hat!==`hood`){let t=e=>1.168-.05*I(.5,1,Math.cos(e))*Math.cos(e)-.012*I(0,-1,Math.cos(e)),n=e=>ne+.034+.016*I(.3,1,Math.cos(e))+.012*I(0,-1,Math.cos(e)),r=(e,r,i)=>z(Array.from({length:21},(i,a)=>{let o=a/20*Br,s=n(o)+r;return[Math.sin(o)*s*1.04,t(o)+e,re+Math.cos(o)*s]}),Array.from({length:21},(e,t)=>i*(1+.28*I(.2,-1,Math.cos(t/20*Br)))),{n:60}),i=V(.03,R([0,1.1,re-ne-.058],[.082,.062,.03],[.22,0,0]),R([0,1.055,re-ne-.062],[.042,.05,.024],[.1,0,0])),o=G(V(.02,V(.006,r(.013,-.012,.019),r(-.011,.012,.0225),r(.005,.006,.02)),i),.01,(e,t,n)=>{let r=Math.atan2(e,n-re);return .004*qr(Gr(r+t*2.5,1.6,t*6,7))+.0032*Math.sin((t+.018*Math.cos(r*2))*150)*I(.2,-.7,Math.cos(r))}),s=e.hang({at:[0,1.14,re-ne-.045],to:[0,1.02,re-ne-.066],on:Q.chest,sag:.7,hz:2,drag:.3,max:.22,wall:{on:Q.chest,n:[0,0,-1],give:.002}});e.part(o,Da(X(a,.8)),{cell:.0082},Ai(q(Q.chest),[s,(e,t,n)=>.9*I(1.13,1.05,t)*I(re-ne*.6,re-ne-.02,n)]))}e.line(()=>Si(gi(A,(e,t,n)=>Math.max(.052-t,.36-n),.014,.012,[-.32,0,.3,.32,.12,.6]),A,.016,.005),Aa(t.trimColor),Ai(q(Q.body),[j,()=>.9])),Xa(e,[0,.892,io(k,0,.892)+.011],.0165,t.trimColor)}let Ya=e=>B((t,n,r)=>r>.2&&n>.7?e.f(Math.abs(t),n,r):-1,[-9,-9,-9,9,9,9]);function Xa(e,t,n,r){e.part(V(.002,oi(t,n,n*.26,[Math.PI/2,0,0]),...Array.from({length:8},(e,r)=>ti([t[0]+Math.sin(r*Br/8)*n*1.22,t[1]+Math.cos(r*Br/8)*n*1.22,t[2]],n*.2)),R([t[0],t[1],t[2]-n*.3],[n,n,n*.4])),ka(Z(r,ja,.5),{rough:.28}),{cell:.0034},q(Q.body),!1),e.part(R([t[0],t[1],t[2]+n*.05],[n*.74,n*.74,n*.5]),{col:0xb02a3a,rough:.08,emi:.18,soft:.8},{cell:.0034},q(Q.body),!1)}function Za(e,t,n,r=1){return G(z(Ka(e),[t*1.06,t,t,t*.92,t*.72],{n:14}),.014,Ta(e,r,n))}function Qa(e,t,n,r,i){let a=t.a,o=t.all?.0062:.0072,s=(e,t,n)=>((Math.abs(n)-a.E[0])*a.dF[0]+(e-a.E[1])*a.dF[1]+(t-a.E[2])*a.dF[2])/Yi+1,c=W(ui(n,.0072),B((e,t,n)=>{let r=s(t,n,e);return Math.max(1.3-r,r-1.92)*Yi},[-.45,.62,.1,.45,1.05,.8]),.006),l=z(Ka(a),[.064,.06,.06,.055,.044],{n:14}),u=V(.004,ui(W(n,B(e=>-e,[0,.6,-.3,.5,1.4,.8])),.0066),ui(l,-.02));e.part(c,Oa(r),{cell:o},t.skin),e.line(()=>ki(_i([Ga(a,u,1.312),Ga(a,u,1.908)],u,.0056,.0056,8,.1)),Oa(X(r,.7)),t.skin),e.line(()=>ki(Si([Ga(a,u,1.5),Ga(a,u,1.73)],u,.0078,.0046)),Oa(i,{metal:0}),t.skin);let d=[];for(let e of[1.5,1.73]){let t=$r(a.E,a.W,e-1),n=a.Mf,r=Yr(n,[.45,0,.89]),i=wi(u,t,[r[0],r[1],r[2]],[n[1],n[4],n[7]],.12,4).p[0];d.push(pi($a(.0112,.0098,.0021),Zr(i,[r[0]*.0058,r[1]*.0058,r[2]*.0058]),Xr(n,Jr(Math.PI/2,0,-.47))))}e.part(K(H(...d)),ka(ja,{rough:.3}),{cell:.003},t.skin,!1)}let $a=(e,t,n)=>B((r,i,a)=>{let o=Math.abs(r)-e,s=Math.abs(a)-t,c=Math.hypot(Math.max(o,0),Math.max(s,0))+Math.min(Math.max(o,s),0);return Math.hypot(c,i)-n},[-e-n,-n,-t-n,e+n,n,t+n]),eo=Jr(Math.PI/2,0,0);function to(e,t,n,r,i=0,a=ja){e.part(H(pi($a(n,r,.0038),t,Xr(Jr(0,0,i),eo)),ni(Zr(t,[-n*Math.cos(i),-n*Math.sin(i),0]),Zr(t,[n*.9*Math.cos(i),n*.9*Math.sin(i),.004]),.0028,.0022)),ka(a,{rough:.3}),{cell:.0036},q(Q.body),!1)}let no=(e,t,n)=>ni(Zr(e.S,[e.dU[0]*n-.004,e.dU[1]*n,e.dU[2]*n]),Zr(e.S,[e.dU[0]*.26,e.dU[1]*.26,e.dU[2]*.26]),t,t*1.06);function ro(e,t,n,r){let i=n.a,a=t.outfitColor,o=Za(i,.056+r*.5,3,1.15),s=Z(X(a,.8),0xd8c8a4,.62),c=K(o),l=Oa(X(a,.62));if(n.all){e.part(c,Da(s),{cell:.007},n.skin),Qa(e,n,c,a,t.trimColor);return}let u=Pa(r+.004,n.neck),d=n.neck.r,f=Fa(n.neck,.033,1.08);e.part(W(V(.03,G(u,.01,Ea(.6,5)),c),si([0,.72,0],[0,-1,0]),.004),Da(s),Ma,n.skin);let p=(e,t,n)=>Math.max(Math.abs(e)-.013-.27*Math.max(0,t-.97),.86-t,.02-n),m=(e,t,n)=>{let i=Math.abs(e),a=.55+.014*Math.sin(Math.atan2(e,n)*2+.6),o=Math.hypot((t-1.075)*.92,n*.95);return Math.max(a-t,f(e,t,n),i>.12?Math.min(i-.178-r,.082-o+(i-.178-r)*.2):-1)},h=ui(u,.0135),g=(e,t,n)=>Math.max(m(e,t,n),-p(e,t,n)),_=[-.24,.52,-.25,.24,1.26,.25],v=W(h,B(m,_),.009);v=U(v,B(p,[-.12,.86,.02,.12,1.3,.3]),.007),v=G(v,.006,(e,t,n)=>.0042*qr(Gr(Math.atan2(e,n),2.2,t*9,8))*I(.95,.75,t)-.0024*Hr(Math.abs(e)-.088-.06*(t-.8),.005)*I(0,.03,n)),e.part(v,Oa(a),{cell:.0088},n.skin),e.line(()=>_i(Ei(gi(h,(e,t,n)=>g(e,t,n)+.004,.012,.009,_),e=>(Math.abs(e[0])<.165+r||e[1]<.85)&&(e[1]<1.1||e[2]>n.neck.z+.052)),h,.0052,.0052,8,0),l,n.skin);let y=[],b=Oa(Z(t.trimColor,4861976,.4),{worn:.2});for(let e=0;e<5;e++){let t=.882+e*.045,n=.024+.27*Math.max(0,t-.97),r=.024+.27*Math.max(0,t-.94),i=io(h,n,t),a=io(h,r,t+.03);y.push(ni([-n,t,i+.001],[r,t+.03,a+.0032],.0036),ni([n,t,i+.0042],[-r,t+.03,a+.0052],.0036))}e.part(H(...y),b,{cell:.0044},q(Q.body),!1);let x=1.092,S=io(h,.03,x)+.006,C=Ha(e,[[0,x,S],[0,1.0270000000000001,S+.006]],[0,0,1],{hz:2.6,max:.9});e.part(H(z([[.034,1.102,S-.002],[.012,1.096,S+.001],[.002,1.088,S+.004],[-.012,1.058,S+.006],[-.017,1.024,S+.006]],.0034,{n:16}),z([[-.034,1.102,S-.002],[-.012,1.096,S+.003],[0,1.088,S+.006],[.01,1.064,S+.008],[.013,1.038,S+.007]],.0034,{n:16}),ti([0,1.09,S+.004],.0074),ni([-.017,1.026,S+.006],[-.018,1.014,S+.006],.0044,.0036),ni([.013,1.04,S+.007],[.014,1.028,S+.007],.0044,.0036)),b,{cell:.0038},Ua(q(Q.body),C,[1.086],.008),!1);let w=(e,t)=>no(i,e,t),T=[[w(.083+r*.6,.004),.3],[w(.0755+r*.6,.03),.52]],E=e=>B((t,n,r)=>{let a=[Math.abs(t)-i.S[0],n-i.S[1],r-i.S[2]];return a[0]*i.dU[0]+a[1]*i.dU[1]+a[2]*i.dU[2]-e*Ji},[0,.8,-.25,.45,1.35,.35]);e.part(K(H(...T.map(([e,t])=>W(e,E(t),.007)))),Oa(X(a,.86)),{cell:.0078},n.skin);let D=(e,t)=>[Ga(i,e,t-.012,40)];e.line(()=>ki(_i(T.flatMap(([e,t])=>D(e,t)),H(...T.map(([e,t])=>W(e,E(t),.004))),.0048,.0048,8,.1)),l,n.skin);let O=[];{let e=Ga(i,T[0][0],.21,24);for(let t of e.p)t[1]>1.04&&O.push(ti(t,.0056))}e.part(K(H(...O)),ka(ja),{cell:.0042},n.skin,!1);let ee=V(.02,h,Ia(r+.0175)),k=[-.545,-.838,0],A=[.838,-.545,0],j=[d+.066,1.19,0],te=(e,t)=>(e-j[0])*A[0]+(t-j[1])*A[1],ne=()=>gi(ee,(e,t)=>te(e,t),.014,.012,[-.3,.6,-.3,.3,1.3,.3]).filter(e=>e.p.length>40),re=t.trimColor;e.line(()=>Si(ne(),ee,.0235,.0066,{wave:(e,t)=>.16*I(.62,.8,Math.abs(t))}),Oa(re,{metal:0}),n.skin),e.line(()=>{let e=ne(),t=ui(ee,.0074);return _i(Ei([...Ti(e,t,.0165),...Ti(e,t,-.0165)],e=>Math.abs(e[0])<.135+r),t,.0013,.0013,5,.3)},{col:Z(re,0xf0e0c0,.6),rough:.8},n.skin);let ie=.33,ae=j[0]+k[0]*ie,oe=j[1]+k[1]*ie;to(e,[ae,oe,io(ee,ae,oe)+.0095],.0175,.028,Math.atan2(k[1],k[0])+Math.PI);let se=(e,t)=>.675-t*.05,M=V(.02,W(v,B((e,t)=>Math.abs(t-.675)-.08,Ba)),Ia(r+.0175)),ce=Oa(X(a,.5));e.line(()=>Si(Wa(M,se,72),M,.0205,.0085,{wave:(e,t)=>.14*I(.62,.8,Math.abs(t))}),ce,q(Q.body));let le=io(M,0,.668)+.011;to(e,[0,.668,le],.021,.018);let N=Ha(e,[[.034,.666,le],[.05,.578,le+.014]],[0,0,1],{max:.8});e.part(z([[.014,.668,le-.001],[.032,.667,le+.003],[.045,.647,le+.009],[.049,.612,le+.013],[.05,.572,le+.014]],[.0165,.0165,.0165,.0165,.0135],{flat:[.12,.1,1],k:4.2,n:18}),ce,{cell:.0058},Ua(q(Q.body),N,[.655]));for(let[t,n]of[[-.102,.034],[.112,.03]]){let r=io(M,t,.665)+.019,i=e.hang({at:[t,.672,r-.012],to:[t,.6,r+.004],...Va([t,.672,r]),sag:.9,hz:2.3,drag:.25,max:.5,wall:{on:Q.body,n:[t*4,0,1]}}),o=q(i);e.part(V(.012,ai([t,.622,r],[n,.034,.0195],.0165,[0,t*3,0]),ni([t,.666,r-.006],[t,.672,r-.012],.012)),Oa(X(a,.76)),{cell:.0066},o),e.part(G(W(ai([t,.634,r+.002],[n*1.08,.03,.022],.017,[.04,t*3,0]),si([t,.618,r],[0,-1,0]),.006),.002,()=>0),Oa(X(a,.6)),{cell:.0062},o),e.part(ti([t,.626,r+.0235],.0056),ka(ja),{cell:.0036},o,!1)}t.hat!==`hood`&&oo(e,Da(s),n.neck,.034,.03),Qa(e,n,c,a,t.trimColor),e.part(La(.062),Da(X(a,.42)),{cell:.0135},q(Q.body)),Ra(e,3810840,2759184)}function io(e,t,n){let r=.4;for(let i=0;i<40;i++){let i=e.f(t,n,r);if(i<6e-4||(r-=Math.max(6e-4,i*.7),r<-.1))break}return r}let ao=(e,t)=>n=>e-t*(.5+.5*Math.cos(n));function oo(e,t,n,r,i){let a=Di(n.z,()=>n.r+.0055,ao(1.186,.03),[[.001,-.02],[0,r*.55],[.003,r*.86],[.0085,r*.93],[.015,r*.72],[.015+i,r*.72-i*.95]],.0046,.34,9);e.part(G(a,.003,(e,t,n)=>.0012*Gr(Math.atan2(e,n),3,t*18,2)),t,{cell:.0046},q(Q.chest))}function so(e,t,n,r){let i=n.a,a=Z(t.outfitColor,0x9a9ca4,.55),o=X(t.outfitColor,.42),s=K(Za(i,.052+r*.5,6,.8)),c=ka(a),l=Aa(t.trimColor,{metal:.85,rough:.3,grain:[0,0,6e-4,0],worn:.6}),u=(e,t,n,r=0)=>{let a=t<1?$r(i.S,i.E,t):$r(i.E,i.W,t-1),o=n<=1?$r(i.S,i.E,n):$r(i.E,i.W,n-1),s=Qr(o,a),c=Math.hypot(...s),l=[s[0]/c,s[1]/c,s[2]/c];return B((t,n,i)=>{let o=t-a[0],s=n-a[1],u=i-a[2],d=o*l[0]+s*l[1]+u*l[2],f=Math.hypot(o-l[0]*d,s-l[1]*d,u-l[2]*d),p=Vr(d/c,0,1),m=e*(1+r*(p-.5)*2*Math.abs(p-.5)*2);return Math.max(f-m,-d,d-c)+0},[Math.min(a[0],o[0])-e*1.4,Math.min(a[1],o[1])-e*1.4,Math.min(a[2],o[2])-e*1.4,Math.max(a[0],o[0])+e*1.4,Math.max(a[1],o[1])+e*1.4,Math.max(a[2],o[2])+e*1.4])},d=(e,t=.004)=>ui({...e,f:e.f},t),f=e=>(t,n,r,i)=>{i.i=[e+(t>0?0:Q.per),0,0,0],i.w=[1,0,0,0]},p=K(d(u(.0555+r*.5,.42,.8))),m=K(H(d(u(.056+r*.4,1.24,1.9,.14)),d(u(.0605+r*.4,1.8,1.94,.1)))),h=pi(R([0,0,0],[.0165,.056,.05]),Zr(i.E,[.05+r*.6,.002,-.004]),i.Mf),g=K(V(.016,R(Zr(i.E,[.004,-.004,-.008]),[.063+r*.65,.061+r*.65,.063+r*.65]),h,R(Zr(i.E,[.066+r*.6,.002,-.004]),[.012,.015,.015]))),_=e=>()=>ki(_i(e.map(([e,t])=>Oi(e<1?$r(i.S,i.E,e):$r(i.E,i.W,e-1),t+r*.45,e<1?i.Mu:i.Mf)),s,.0046,.0046,8,0)),v=n.all?.006:.0078,y=()=>{e.part(p,c,{cell:v},f(Q.up)),e.part(m,c,{cell:v},f(Q.fo)),e.part(g,c,{cell:v*.86},f(Q.fo)),e.line(_([[.42,.0592],[.8,.0592]]),l,f(Q.up)),e.line(_([[1.24,.0565],[1.94,.0672]]),l,f(Q.fo))};if(n.all){e.part(s,Da(o),{cell:.0075},n.skin),y();return}let b=Ia(r+.002);e.part(V(.03,Pa(r+.002,n.neck),s),Da(o),{cell:.0115},n.skin),y();let x=G(V(.05,ui(Pa(r+.002,n.neck),.015),R([0,.98,.05],[.135+r,.125,.085+r])),.012,(e,t,n)=>.0085*Math.exp(-Math.abs(e)/.024)*I(.02,.08,n)*I(.7,.82,t)-.004*Hr(Math.abs(e)-.092+.3*(t-.95)**2,.011)*I(.03,.08,n)),S=Fa(n.neck,.02,1.12),C=B((e,t,n)=>{let i=Math.abs(e),a=Math.hypot((t-1.09)*.9,n*.9);return Math.max(.742-.03*Hr(e,.05)*(n>0)-t,S(e,t,n),i>.1?Math.min(i-.16-r*.6,.095-a+(i-.16)*.15):-1)},[-.24,.7,-.25,.24,1.28,.27]),w=W(x,C,.007),T=[],E=[];for(let e=0;e<4;e++){let t=.745-e*.047,n=.0115+e*.0055;T.push(W(ui(V(.04,b,R([0,.6,.02],[.178+r,.15,.142+r])),n),B((e,n,r)=>Math.abs(n-t+.012*Hr(e,.07)*(r>0))-.0285,[-.32,t-.06,-.3,.32,t+.06,.3]),.005)),E.push(...Wa(ui(V(.04,b,R([0,.6,.02],[.178+r,.15,.142+r])),n),(n,r)=>t-(e<3?.0125:.0265)-.012*Hr(n,.07)*(r>0)))}e.part(H(...T),c,{cell:.0074},q(Q.body)),e.line(()=>_i(E,H(...T),.0034,.0034,6,0),l,q(Q.body));let D=[[.097+r*.6,0,0,.28],[.0895+r*.6,.03,0,.47],[.082+r*.6,.06,0,.66]],O=([e,t])=>no(i,e,t),ee=(e,t,n)=>(Math.abs(e)-i.S[0])*i.dU[0]+(t-i.S[1])*i.dU[1]+(n-i.S[2])*i.dU[2],k=e=>W(O(e),B((t,n,r)=>ee(t,n,r)-e[3]*Ji,[.04,.85,-.25,.46,1.34,.36]),.005),A=Zr(i.S,[i.dU[0]*-.02,i.dU[1]*-.02+.05,i.dU[2]*-.02]),j=$r(i.S,i.E,.7),[te,ne]=[1,-1].map(t=>e.hang({at:[A[0]*t,A[1],A[2]],to:[j[0]*t,j[1],j[2]],on:Q.sh2+(t>0?0:Q.per),also:[Q.up+(t>0?0:Q.per),.6],sag:.05,hz:5.5,drag:.2,max:.11})),re=(e,t,n,r)=>{r.i=[e>0?te:ne,0,0,0],r.w=[1,0,0,0]};e.part(K(H(...D.map(k))),c,{cell:.0072},re),e.line(()=>ki(_i(D.flatMap(e=>{let t=O(e);return[Ga(i,t,e[3]-.012,44)]}),H(...D.map(k)),.0046,.0046,8,.1)),l,re);let ie=n.neck.r+.013,ae=e=>(t.species===`mushroom`?1.16:1.187)-.022*I(.1,1,Math.cos(e))+.008*Math.abs(Math.sin(e));e.part(w,c,{cell:.0085},q(Q.body));let oe=ui(w,.0064),se=(e,t,r)=>Math.hypot(e,r-n.neck.z)-ie-.05,M=V(.012,W(oe,B((e,t,n)=>Math.max(se(e,t,n),.99-t),[-.22,.98,-.22,.22,1.3,.22]),.003),Di(n.neck.z,()=>ie,ae,[[.002,-.05],[0,.028]],.0058));e.part(M,c,{cell:.0052},q(Q.chest));let ce=(e,t,r)=>({closed:!0,p:Array.from({length:64},(i,a)=>{let o=a/64*Br,s=ie+e;return[Math.sin(o)*s,t(o)+r,n.neck.z+Math.cos(o)*s]})});e.line(()=>_i([ce(0,ae,.03),...gi(oe,se,.011,.009,[-.22,.99,-.22,.22,1.26,.22])],M,.0058,.0058,10,0),l,q(Q.chest));let le=.985,N=za(w,.0052,(e,t,n)=>{let r=Math.hypot(e,t-le),i=Math.atan2(e,t-le),a=.046+.016*Math.abs((i/Br*10+20)%1-.5)*-2+.012;return Math.max(Math.min(Math.max(r-.0265,.0205-r),Math.max(r-a,.031-r),r-.0125),-n)},[-.07,.915,0,.07,1.055,.3],.0015);e.part(N,l,{cell:.0044},q(Q.body),!1);let ue=[];for(let e=0;e<7;e++){let t=F(-.125,.125,e/6),n=.772-.02*Hr(t,.05);ue.push(ti([t,n,io(w,t,n)+5e-4],.0055))}e.part(H(...ue),l,{cell:.004},q(Q.body),!1);let de=La(.06);e.part(de,Da(o),{cell:.0135},q(Q.body));let fe=e=>.006*Math.exp(-Math.abs(e-.122)/.012),pe=G(W(z([[.122,.46,.45],[.122,.3,.448],[.122,.1,.437]],[.062,.064,.05],{n:6}),B((e,t)=>Math.max(.105-t,t-.435),Ba),.006),.008,(e,t,n)=>fe(e)*I(.44,.49,n)),me=W(z([[.1,.555,.06],[.112,.548,.24],[.12,.525,.4]],[.097,.0885,.0775],{n:6}),B((e,t,n)=>Math.max(.1-n,n-.375),Ba),.006),he=G(R([.122,.5,.445],[.073,.068,.062]),.008,(e,t,n)=>fe(e)*I(.45,.49,n)),ge=R([.188,.497,.43],[.012,.045,.042]);e.part(K(H(pe,me,V(.008,he,ge))),c,{cell:.0105},q(Q.body)),e.line(()=>ki(_i([Oi([.122,.436,.45],.0655),Oi([.122,.105,.437],.052),Oi([.1195,.529,.372],.0795,Jr(Math.PI/2+.12,0,0))],de,.0052,.0052,8,0)),l,q(Q.body)),Ra(e,3811872,a)}function co(e,t,n,r){let i=n.a,a=t.outfitColor,o=0xb8a684,s=z(Ka(i),[.064+r*.5,.062,.065,.062,.056],{n:14}),c=(e,t)=>.34+.2*Math.sin(3*e+t*2.1)+.13*Math.sin(5*e+t*4.7+1)+.09*Math.sin(11*e+t),l=(e,t)=>B((n,r,a)=>{let o=wa(i,n,r,a);return(o.t-e-.1*c(o.a,t+(n>0?0:3)))*.17},[-.5,.6,-.2,.5,1.4,.8]),u=Ta(i,1.35,11),d=K(G(s,.014,(e,t,n)=>Math.max(-.0035,u(e,t,n)))),f=W(d,l(1.32,1),.007),p=z([$r(i.E,i.W,.2),$r(i.E,i.W,.5),Zr(i.W,[i.dF[0]*.01,i.dF[1]*.01,i.dF[2]*.01])],[.036,.0425,.0325],{n:6}),m=K(G(p,.006,(e,t,n)=>{let r=wa(i,e,t,n),a=r.t*6.2+r.a/Br+.12*L(r.t*9,r.a,2),o=a-Math.floor(a);return .0042*(o-.4)*I(0,.1,o)+.0012*Gr(r.a,5,r.t*60,3)})),h=(e={})=>Da(a,{grain:[.0011,0,8e-4,0],uv:8,mot:.24,...e}),g=n.all?.0068:.0082;e.part(m,Da(o,{grain:[.0013,0,3e-4,0],uv:10,mot:.2}),{cell:n.all?.0056:.0068},n.skin);{let t=$r(i.E,i.W,.5),r=[t[0],t[1]-.034,t[2]],a=[t[0]+.006,r[1]-.062,r[2]+.004],s=e=>[-e[0],e[1],e[2]],[c,l]=[1,-1].map(t=>e.hang({at:t>0?r:s(r),to:t>0?a:s(a),on:Q.fo+(t>0?0:Q.per),sag:1,hz:2.4,drag:.2,max:1.4}));e.part(K(z([[r[0]-.004,r[1]+.012,r[2]-.02],[r[0],r[1]-.004,r[2]-.004],[r[0]+.003,r[1]-.03,r[2]],a],[.012,.0145,.0145,.0115],{flat:[.2,.1,1],k:3.4,n:16})),Da(o,{grain:[.0013,0,3e-4,0],uv:10,mot:.2}),{cell:.0046},Ai(n.skin,[e=>e>0?c:l,(e,t)=>I(r[1]+.002,r[1]-.014,t)]),!1)}if(n.all){e.part(f,h(),{cell:g},n.skin);return}let _=Pa(r+.01,n.neck),v=B((e,t,n)=>{let r=Math.atan2(e,n),i=c(e*26+(e>0?1.3:0),5),a=n-.235-.075*i;return Math.max(.47+.07*c(r,2)-.02-t,a)*.5},Ba),y=V(.05,R([0,.57,.005],[.2+r,.14,.158+r]),K(ni([.09,.55,.05],[.11,.55,.27],.092,.086))),b=V(.03,G(V(.05,_,y),.016,(e,t,n)=>Ea(1.25,9)(e,t,n)+.006*Math.sin(Math.atan2(e,n)*17+5*L(e*6,t*5,n*6))*Hr(t-.7,.09)),f);b=W(b,v,.004);let x=B((e,t,n)=>Math.max(Math.abs(e+.008*Math.sin(t*60))-.005-.2*Math.max(0,t-1.06),1.03-t,-n),[-.12,1.03,0,.12,1.3,.3]),S=b;b=U(b,x,.006);let[C,w]=[1,-1].map(t=>e.hang({at:[t*.175,.61,.07],to:[t*.195,.475,.08],on:Q.body,also:[Q.chest,.5],sag:.5,hz:1.7,drag:.25,max:.35,wall:{on:Q.body,n:[t,0,.3],give:.003}})),T=Ai(n.skin,[e=>e>0?C:w,(e,t)=>.9*I(.59,.5,t)*I(.08,.16,Math.abs(e))]);e.part(b,h(),Ma,T),e.part(W(Pa(r-.001,n.neck),B((e,t,n)=>Math.max(S.f(e,t,n)+.011,.9-t,-.03-n),[-.32,.88,-.06,.32,1.3,.3]),.004),Da(Z(X(a,.5),9075296,.5)),{cell:.011},n.skin);let E=(t,n,r,i,a,o)=>{let s=(e,r)=>[(e-t)*Math.cos(a)+(r-n)*Math.sin(a),-(e-t)*Math.sin(a)+(r-n)*Math.cos(a)],c=za(b,.0046,(e,t,n)=>{let[a,o]=s(e,t),c=Math.abs(a)-r+.008+.0015*Math.sin(o*130),l=Math.abs(o)-i+.008+.0015*Math.sin(a*110);return Math.max(Math.hypot(Math.max(c,0),Math.max(l,0))+Math.min(Math.max(c,l),0)-.008,-n)},[t-.08,n-.08,0,t+.08,n+.08,.32],.0045);e.part(c,Da(o,{grain:[.0016,0,0,0],uv:7}),{cell:.0052},T);let l=[],u=H(c,b),d=(e,r)=>{let i=t+e*Math.cos(a)-r*Math.sin(a),o=n+e*Math.sin(a)+r*Math.cos(a);return[i,o,io(u,i,o)+.0012]},f=(e,t)=>{for(let n=0;n<e;n++){let[r,i]=t((n+.5)/e*2-1);l.push(ni(r,i,.0017))}};for(let e of[-1,1])f(4,t=>[d(t*r*.92,e*(i-.006)),d(t*r*.92+.003,e*(i+.007))]),f(4,t=>[d(e*(r-.006),t*i*.92),d(e*(r+.007),t*i*.92+.003)]);e.part(H(...l),{col:0xe0d2ae,rough:.8},{cell:.0031},T,!1)};E(-.088,.865,.032,.029,.2,Z(t.trimColor,a,.42)),E(.074,.806,.025,.029,-.15,Z(t.trimColor,a,.6));let D=[],O=.158+r,ee=.128+r;for(let e=0;e<2;e++){let t=[];for(let n=0;n<=120;n++){let r=n/120*Br,i=r*21+e*Math.PI;t.push([Math.sin(r)*(O+Math.cos(i)*.0068),.725+Math.sin(i)*.0068-.012*Math.cos(r),Math.cos(r)*(ee+Math.cos(i)*.0068)+.004])}D.push(z(t,.0078,{n:130}))}let k={col:0xa88a58,rough:.9,fuzz:.4,mot:.2,worn:.3},A=ee+.014,j=(e,t)=>z([[e*.006,.712,A],[e*.022,.68,A+.012],[e*.02,.64,A+.016],[e*.03,.64-t,A+.022]],[.0085,.0085,.0085,.0095]);e.part(V(.003,...D,G(R([0,.712,A+.002],[.021,.0175,.017]),.003,(e,t)=>.0026*Math.sin((e*1.2+t)*520))),k,{cell:.0062},q(Q.body));let te=[1,-1].map(t=>Ha(e,[[t*.012,.704,A+.006],[t*.03,t>0?.565:.59,A+.022]],[0,0,1],{max:.8,hz:t>0?1.8:2.1})[0]);if(e.part(G(H(j(1,.075),j(-1,.05),...[1,-1].map(e=>R([e*.03,e>0?.561:.586,A+.022],[.0125,.0105,.0115]))),.002,(e,t)=>.0014*Math.sin((t+e)*620)),k,{cell:.0058},Ai(q(Q.body),[e=>te[e>0?0:1],(e,t)=>I(.708,.688,t)])),t.hat!==`hood`){let{r:i,z:a}=n.neck,o=Da(Z(t.trimColor,6969928,.35),{grain:[.0018,0,0,0],uv:7,mot:.2}),s=Pa(r+.01,n.neck),c=[],l=[];for(let e=0;e<=56;e++){let t=e/56*1.94,n=.75+t*Br,r=i+.017+.0135*t,o=Math.sin(n)*r*1.03,u=a+Math.cos(n)*r,d=1.206-.024*t-.03*(.5+.5*Math.cos(n))+.004*Math.sin(n*2+1);for(let e=0;e<16&&s.f(o,d,u)<.0125;e++)d+=.004;c.push([o,d,u]),l.push(.0215*(.85+.15*Math.sin(Math.min(1,e/6)*1.57)))}e.part(G(V(.012,z(c,l,{n:112}),z(Array.from({length:25},(e,t)=>{let n=c[Math.round(8+t/24*(56/1.94))],r=c[Math.min(56,Math.round(8+t/24*(56/1.94)+56/1.94))];return t<21?$r(n,r,.5):$r(n,r,.25)}),.02,{n:60})),.008,(e,t,n)=>{let r=Math.atan2(e,n-a);return .0036*qr(Gr(r,1.3,t*19,6))+.0016*Math.sin(t*420+3*Math.sin(r*2))}),o,{cell:.0074},q(Q.chest));let u=Ia(r+.0145),d=(e,t,n)=>io(u,e,t)+n,f=.046,p=a+i+.05,m=[[.041999999999999996,1.148,p-.014],[f,1.1119999999999999,Math.max(p-.004,d(f,1.1119999999999999,.016))],[.053,1.04,d(.053,1.04,.015)],[.056999999999999995,.965,d(.056999999999999995,.965,.013)],[.059,.893,d(.059,.893,.013)]],h=[[.034,1.144,p-.014],[.018,1.1099999999999999,Math.max(p-.012,d(.018,1.1099999999999999,.011))],[.0049999999999999975,1.055,d(.0049999999999999975,1.055,.011)],[-.0010000000000000009,.998,d(-.0010000000000000009,.998,.011)]],g=Ha(e,[m[1],m[3],m[4]],[0,0,1],{max:1}),_=Ha(e,[h[1],h[3]],[0,0,1],{max:1,hz:2}),v=(e,t)=>G(z(e,t,{flat:[.1,.06,1],k:3.1,n:26}),.004,(e,t)=>.0024*Math.sin((e+.09*t)*300+1.4*Math.sin(t*22))),y=(e,t)=>H(...Array.from({length:7},(n,r)=>{let i=e[0]+(r/3-1)*t*.86,a=Wr(r,71);return ni([i,e[1]+.004,e[2]],[i+.003*(a-.5),e[1]-.026-.006*a,e[2]+.001],.0035,.0026)}));e.part(V(.003,v(h,[.014,.023,.026,.0265]),y(h[3],.026)),o,{cell:.0062},Ua(q(Q.chest),_,[1.1099999999999999])),e.part(V(.003,v(m,[.014,.024,.0275,.0285,.0285]),y(m[4],.028)),o,{cell:.0062},Ua(q(Q.chest),g,[1.1079999999999999,.965])),e.part(G(R([.041999999999999996,1.134,p],[.03,.026,.0185],[0,.35,.2]),.005,(e,t)=>.0028*Math.sin((e*1.1-t*.5)*260)),o,{cell:.0068},q(Q.chest))}e.part(La(.058),Da(X(a,.5)),{cell:.0135},q(Q.body)),Ra(e,4863010,o)}function lo(e,t,n){let r=Math.max(0,n.r-.055),i=[[.05,1.12,.112],[.088,1.158,.08],[.124,1.19,.015],[.1,1.2,-.075],[0,1.2,-.122],[-.1,1.2,-.075],[-.124,1.19,.015],[-.088,1.158,.08],[-.05,1.12,.112]].map(([e,t,i])=>{let a=Math.hypot(e,i-n.z)||1;return[e+e/a*r,t,i+(i-n.z)/a*r]});for(let e=0;e<i.length;e++){let n=i[e];e&&e<8&&t.f(n[0],n[1],n[2])<.009&&(i[e]=bi(t,n,.009))}let a=ri(i,60),o=[];for(let e=0;e<3;e++)for(let t=0;t<46;t++){let n=(t+.5*(e&1))/45.5,r=a[Math.min(60,Math.round(n*60))],i=Wr(t,e+30),s=Math.atan2(r[0],r[2])+.5*(Wr(t,e+40)-.5),c=Math.sin(s),l=Math.cos(s),u=[.5,-.1,-.75][e],d=.024+.006*Math.sin(n*Math.PI),f=[r[0]+c*d*Math.cos(u),r[1]+d*Math.sin(u),r[2]+l*d*Math.cos(u)],p=.25+.75*Math.sin(n*Math.PI)**.55,m=(.024+.013*i)*p;o.push(ni(f,[f[0]+c*m*.62,f[1]-m*(.55+.25*e),f[2]+l*m*.62],.0088*(.5+.5*p),.0012))}let s=G(V(.008,z(i,[.01,.022,.03,.034,.036,.034,.03,.022,.01],{n:40}),...o),.004,(e,t,n)=>.0024*Gr(Math.atan2(e,n),26,t*34,3));e.part(s,{col:7296316,rough:.92,fuzz:1,mot:.25,grain:[0,0,.002,0],uv:[26,5,14,14],tint:(e,t,n,r,i,a,o)=>{Y(o,J(0xb89468),.5*I(0,.9,i)),Y(o,J(2759698),.55*I(0,.6,L(e*60,t*22,n*60)))}},{cell:.0062},q(Q.chest))}let uo=[-.5,0,-.5,.5,1.4,.75];function fo(e,t,n,r){let i=n.a,a=t.outfitColor,o=Z(X(a,.42),2761758,.35),s=K(Za(i,.053+r*.5,14,1));if(n.all){e.part(s,Da(o),{cell:.007},n.skin),Qa(e,n,s,4861984,t.trimColor);return}let c=Xi[t.species],l=c.s>.97,u=Zi[1]+.022/$i(c),d=.012,f=B((e,t,n)=>{let r=ta(c,e,t,n);return na(r[0],r[1],r[2])},[-9,-9,-9,9,9,9]),p=B((e,t,n)=>t>.49?f.f(e,t,n)-d-.021-.004:1,[-9,-9,-9,9,9,9]),m=Ia(r+.004),h=V(.06,ui(m,.017),K(z([i.S,$r(i.S,i.E,.55),$r(i.S,i.E,.94)],[.09,.092,.096],{n:8})),K(ni([.13,1,-.06],[.2,.6,-.085],.085,.1)),ai([0,.7,-.085],[.2,.32,.07],.06),...l?[K(ai([.226,.4,-.065],[.04,.2,.1],.036))]:[]),g=G(h,.018,(e,t,n)=>.014*I(0,.07,n)*I(.86,.98,t)),_=U(U(V(.03,G(V(.05,Pa(r+.004,n.neck),R([0,.57,.005],[.178+r,.13,.143+r]),K(ni([.09,.55,.05],[.11,.55,.2],.086,.08))),.012,Ea(.9,15)),s),p,.006),B((e,t,n)=>Math.max(-.008-g.f(e,t,n),t-1.165,n-.01,1-t),[-.2,1,-.3,.2,1.165,.01]),.004);e.part(_,Da(o),Ma,n.skin),e.part(Di(n.neck.z,e=>n.neck.r+.0105+(t.species===`mushroom`?.009:.0025)*Math.cos(e),ao(1.186,.03),[[.001,-.026],[0,.011]],.0058),Da(X(o,1.25)),{cell:.0048},q(Q.chest));let v=V(.03,W(_,B((e,t)=>Math.abs(t-.735)-.09,Ba)),Ia(r+.01));e.line(()=>Si(Wa(v,(e,t)=>.735-t*.05,72),v,.0205,.0078,{wave:(e,t)=>.14*I(.62,.8,Math.abs(t))}),Oa(4861984),q(Q.body)),to(e,[0,.728,io(v,0,.728)+.0105],.023,.018,0,Z(t.trimColor,ja,.4)),Qa(e,n,s,4861984,t.trimColor);let y=(e,t,n)=>{let r=Math.atan2(e,n+.02);return .0135*I(1.12,.65,t)*Math.sin(r*11+1.6*Gr(r,2,t*1.6,3)+.4*Math.sin(t*5))+.0065*qr(Gr(r,2.6,t*2.6,9))*I(1.2,1.05,t)},b=U(G(ui(g,.007),.024,(e,t,n)=>Math.max(-.006,y(e,t,n)*I(.44,.54,t))),ui(f,d),.02),x=W(ui(g,-.0185),B((e,t,n)=>.033-f.f(e,t,n),uo),.012),S=(e,t)=>F(.08,.215,I(1.13,.9,e))+.012*Math.sin(e*21+(t>0?0:2))*I(1.1,.9,e),C=(e,t,n)=>{let r=Math.abs(e)-S(t,e),i=n+.045+.115*I(.68,.56,t);return r<0&&i>0?Math.min(-r,i):-Math.hypot(Math.max(r,0),Math.max(-i,0))},w=(e,t,n)=>{let r=Math.max(n-Math.abs(e-t),0)/n;return Math.min(e,t)-r*r*n*.25},T=(e,t,n)=>w(w((Math.abs(e)-i.S[0])*i.dU[0]+(t-i.S[1])*i.dU[1]+(n-i.S[2])*i.dU[2]-.222-.006*Math.sin(e*60+t*25),n-.008,.05),1.108-t,.04),E=(e,t)=>l?.25+.007*Math.sin(e*38+t*9):u,D=B((e,t,n)=>Math.max(C(e,t,n),E(e,n)-t,T(e,t,n),n-.24),[-.46,.14,-.35,.46,1.3,.25]),O=W(U(b,x,.004),D,.006),ee=J(Z(t.trimColor,a,.3)),k=J(t.trimColor),A=$r(i.S,i.E,.72),[j,te]=[1,-1].map(t=>e.hang({at:[A[0]*t,A[1]-.03,A[2]-.05],to:[A[0]*t,A[1]-.36,A[2]-.075],on:Q.up+(t>0?0:Q.per),turn:Q.chest,sag:1,hz:1.05,drag:.3,max:.45})),[ne,re]=[1,-1].map(t=>l?e.hang({at:[t*.232,.58,-.06],to:[t*.24,.27,-.06],on:Q.body,also:[Q.chest,.45],sag:.55,hz:.95,drag:.22,max:.35,wall:{on:Q.body,n:[t,0,0],give:0}}):Q.body),ie=(e,t,n)=>{let r=Qr(i.E,i.S),a=Vr(((Math.abs(e)-i.S[0])*r[0]+(t-i.S[1])*r[1]+(n-i.S[2])*r[2])/(Ji*Ji),0,1);return i.S[1]+r[1]*a-t},ae=Ai(xa(i,!1,!0),[e=>e>0?j:te,(e,t,n)=>.85*I(.12,.24,Math.abs(e))*I(.05,.16,ie(e,t,n))*Vr((t-.5)/.52,0,1)],[e=>e>0?ne:re,(e,t)=>l?I(.56,.4,t)*I(.16,.215,Math.abs(e)):0]),oe=e=>f.f(e[0],e[1],e[2])>.016&&(e[1]<1.13||Math.hypot(e[0],e[2]-n.neck.z)>n.neck.r+.075);e.part(O,Da(a,{tint:(e,t,n,r,i,a,o)=>{Y(o,ee,.8*I(.0075,.0045,Math.abs(x.f(e,t,n)))),Y(o,k,I(-.003,.0015,D.f(e,t,n)-Math.max(b.f(e,t,n),-x.f(e,t,n))))}}),{cell:.0092,shell:.021},ae);let se=(e,t,n)=>Math.max(C(e,t,n),E(e,n)-t,T(e,t,n),n-.24)+.0085;e.line(()=>Si(Ei(gi(b,se,.0115,.0095),oe),b,.0104,.0058),Da(t.trimColor,{fuzz:.2,rough:.5,worn:.2}),ae),t.hat!==`hood`&&lo(e,b,n.neck);let M=Math.max(.128+r,io(b,.085,1.105)-.002),ce=e=>V(.002,G(R([e,1.105,M],[.0235,.0235,.0085]),.002,(t,n)=>.0014*Math.cos(Math.atan2(t-e,n-1.105)*8)),oi([e,1.105,M+.003],.021,.0036,[Math.PI/2,0,0]));e.part(H(ce(.064),ce(-.064)),ka(t.trimColor,{rough:.3,fine:.25}),{cell:.0036},q(Q.body),!1);let le=[];for(let e=0;e<9;e++){let t=(e+.5)/9,n=F(-.044,.044,t);le.push(oi([n,1.099-.021*Math.sin(t*Math.PI),M+.0065],.0056,.0027,e&1?[Math.PI/2,0,0]:[.25,0,(t-.5)*-1.2]))}let N=e.hang({at:[0,1.106,M+.004],to:[0,1.078,M+.0065],on:Q.chest,sag:1,hz:2.8,drag:.12,max:.9,wall:{on:Q.chest,n:[0,0,1],give:.001}});e.part(H(...le),ka(t.trimColor,{rough:.3}),{cell:.0024},Ai(q(Q.chest),[N,e=>I(.046,.02,Math.abs(e))]),!1),e.part(La(.06),Da(X(o,.8)),{cell:.0135},q(Q.body)),Ra(e,3351578,4863010)}let po={human:0,elf:-.008,orc:.022,goblin:-.01,lizardfolk:.006,mushroom:.012};function mo(e,t,n,r){let i=ra(n),a={a:i,skin:xa(i,r),f:e,all:r,neck:Na[t.species]},o=po[t.species];return{robe:Ja,leather:ro,plate:so,rags:co,cloak:fo}[t.outfit](e,t,a,o),qa(a,t),i}Dr.bumpmap_pars_fragment=Dr.bumpmap_pars_fragment.replace(`normalize( dFdx( surf_pos.xyz ) )`,`normalize( dFdx( surf_pos.xyz ) + vec3( 0.0, 0.0, 1e-12 ) )`).replace(`normalize( dFdy( surf_pos.xyz ) )`,`normalize( dFdy( surf_pos.xyz ) + vec3( 0.0, 0.0, 1e-12 ) )`).replace(`normalize( abs( fDet ) * surf_norm - vGrad )`,`normalize( ( abs( fDet ) + 1e-6 ) * surf_norm - vGrad )`);function ho(t,n,r,i=1){if(typeof document>`u`)return new we;let a=document.createElement(`canvas`);a.width=t,a.height=n,r(a.getContext(`2d`));let o=new Yn(a);return o.colorSpace=m,o.anisotropy=4,i!==1&&(o.wrapS=o.wrapT=e,o.repeat.set(i,i)),o}let go=(e,t,n)=>[e,t,n],_o=(e,t,n,r,i=[0,0,0],a=Ri())=>{let o=new Ki(t,e);n(o);let s=new Gn(o.build(),a);return s.castShadow=s.receiveShadow=!0,s.position.set(...i),r.add(s),s},vo=(e,t,n,r,i={})=>({col:e,rough:.08,emi:i.emi??.25,ao:.5,tint:(e,a,o,s,c,l,u)=>{let d=9,f=0;for(let i of r){let r=Math.hypot(e-i[0]-Math.sign(i[0])*t[0]*n,a-i[1]-t[1]*n,o-i[2]-t[2]*n);r<d&&(d=r,f=Math.abs(e-i[0]-Math.sign(i[0])*t[0]*n))}let p=i.slit?I(.26,.16,f/n)*I(.95,.8,d/n):I((i.pupil??.6)+.08,i.pupil??.6,d/n);Y(u,[.004,.004,.004],p),d/n>1.05&&Pi(u,.35)}});function yo(e,t){let n={col:2237230,rough:.36,fuzz:.7,mot:.18,grain:[0,0,9e-4,0],uv:[22,8,22,8],ao:1.2,tint:(e,t,n,r,i,a,o)=>{Y(o,J(2771578),.35*I(.1,.9,i)+.12*L(e*90,t*60,n*60)),Y(o,J(3811930),.25*I(0,.5,L(e*40+9,t*40,n*40)))}};_o(`pet:ravenB`,t,e=>{let t=G(V(.02,R([0,.066,.004],[.033,.036,.05],[.42,0,0]),R([0,.09,.03],[.025,.028,.026])),.003,(e,t,n)=>.0015*Math.sin((n*1.2-t)*380+Math.sin(e*260)*1.4));e.part(t,n,{cell:.0033});let r=[];for(let e=0;e<3;e++)for(let t=0;t<6-e;t++){let n=t/5,i=.098-.026*n-e*.004,a=.03-.022*e-.004*t,o=.024+.0085*Math.sin((n*.8+.1)*Math.PI);r.push(z([[o,i,a],[o+.007,i-.012,a-.034],[o-.002,i-.029-.006*e,a-.066-.006*e]],[.0068,.0078,.0022],{flat:[1,.35,0],k:2.1,n:8}))}e.part(K(V(.0012,...r)),n,{cell:.0028});let i=[];for(let e=-2;e<=2;e++)i.push(z([[e*.003,.055,-.036],[e*.0066,.034,-.078],[e*.0098,.018,-.11+Math.abs(e)*.006]],[.0062,.0078,.0042],{flat:[0,1,-.5],k:2.6,n:6}));e.part(V(.001,...i),n,{cell:.0029});let a=[ni([.014,.042,.006],[.015,.006,.01],.0065,.003)];for(let e of[-.45,0,.45])a.push(z([[.015,.006,.01],[.015+Math.sin(e)*.012,.0062,.01+Math.cos(e)*.014],[.015+Math.sin(e)*.017,4e-4,.01+Math.cos(e)*.021]],[.0028,.0025,8e-4],{n:5}));a.push(z([[.015,.006,.01],[.015,.005,-.004],[.015,0,-.01]],[.0028,.0024,8e-4],{n:5})),e.part(K(V(.002,...a)),{col:3486255,rough:.5,worn:.4},{cell:.0023})},e);let r=new et;return r.position.set(0,.104,.04),e.add(r),_o(`pet:ravenH`,t,e=>{let t=G(V(.012,R([0,.01,.006],[.0215,.0215,.0245]),R([0,-.012,-.004],[.021,.02,.022])),.002,(e,t,n)=>9e-4*Math.sin((t-n*.6)*620+Math.sin(e*330))*I(.02,0,t));e.part(t,n,{cell:.0024});let r=V(.002,z([[0,.011,.02],[0,.0115,.038],[0,.0055,.054],[0,-.0015,.0605]],[.0092,.0074,.0044,.001],{flat:[1,0,0],k:1.25}),z([[0,.0035,.02],[0,.0025,.036],[0,.0015,.051]],[.0068,.0046,.0012]));e.part(r,{col:2894378,rough:.3,worn:.3},{cell:.0021});let i=[];for(let e=0;e<6;e++)i.push(ni([(e-2.5)*.0028,.0155,.021],[(e-2.5)*.0032,.0165,.034],.0016,6e-4));e.part(H(...i),n,{cell:.0018},null,!1);let a=[go(.0172,.0155,.0165),go(-.0172,.0155,.0165)];e.part(K(ti(a[0],.0058)),vo(0xffb020,[.86,.2,.45],.0058,a,{pupil:.62,emi:.5}),{cell:.0015},null,!1)},r),{root:e,kind:`raven`,head:r,extra:[],own:[]}}function bo(e,t){let n=[];for(let e=0;e<34;e++){let t=Wr(e,1)*Br,r=.25+Wr(e,2)*1.05;n.push(ti([Math.cos(t)*Math.cos(r)*.052,.034+Math.sin(r)*.029,-.004+Math.sin(t)*Math.cos(r)*.05],.0024+.0034*Wr(e,3)))}let r={col:7310652,rough:.34,soft:.5,mot:.22,grain:[0,7e-4,8e-4,0],uv:26,ao:1.2,tint:(e,t,n,r,i,a,o)=>{Y(o,J(0xd8cc8a),I(.03,.012,t)*.85+.3*I(-.1,-.9,i)),Y(o,J(4018720),.75*I(.08,.3,L(e*44,t*44,n*44))*I(.02,.04,t)),Y(o,J(0xa86a34),.5*I(.3,.55,L(e*85,t*85,n*85)))}};return _o(`pet:toadB`,t,e=>{let t=B((e,t,n)=>Math.max(Math.abs(t-.0375-.006*(e/.035)**2+.0035*Math.cos(e*70))-.0011,.03-n,Math.abs(e)-.037)*.8,[-.04,.02,.02,.04,.06,.08]),i=V(.016,R([0,.032,-.008],[.056,.034,.05]),R([0,.038,.034],[.041,.024,.03]),K(ti([.0245,.0615,.034],.0135)));i=V(.004,i,...n),i=V(.008,i,K(z([[.044,.024,-.02],[.066,.03,-.006],[.062,.014,.012],[.05,.006,.022]],[.02,.0175,.01,.0065])),K(z([[.036,.022,.03],[.05,.018,.046],[.045,.006,.062]],[.0115,.0085,.0062])));let a=[];for(let[e,t,n,r]of[[.045,.062,4,.016],[.05,.022,4,.022]])for(let i=0;i<n;i++){let o=(i/(n-1)-.5)*1.7+.2;a.push(ni([e,.0045,t],[e+Math.sin(o)*r,.0032,t+Math.cos(o)*r],.0036,.0028))}e.part(U(V(.005,i,K(V(.002,...a))),t,.002),r,{cell:.0032});let o=[go(.027,.0655,.0395),go(-.027,.0655,.0395)];e.part(K(ti(o[0],.0103)),{...vo(0xe0a020,[.55,.1,.82],.0103,o,{pupil:.55,emi:.3})},{cell:.0022},null,!1)},e),{root:e,kind:`toad`,head:null,extra:[_o(`pet:toadS`,t,e=>{e.part(R([0,0,0],[.027,.014,.018]),{...r,tint:(e,t,n,r,i,a,o)=>Y(o,J(0xe4d89c),.85)},{cell:.0034})},e,[0,.0265,.043])],own:[]}}function xo(e,t){let n={col:4867664,rough:.92,fuzz:1,mot:.18,grain:[0,0,.0016,0],uv:[34,8,24,10],ao:1.15,tint:(e,t,n,r,i,a,o)=>{Y(o,J(2170662),.7*I(.15,.6,Math.sin((t*1.1+Math.abs(r)*.012)*190+2*L(e*40,t*40,n*40)))*I(.5,-.4,a)),Y(o,J(9077908),.35*I(.4,1,i))}},r=(e,t,n)=>.0011*L(e*210,t*70,n*210)+7e-4*L(e*420,t*130,n*420),i=(e,t)=>Y(e,J(0xe8e0d6),t);_o(`pet:catB`,t,e=>{let t=V(.018,R([0,.04,-.018],[.042,.04,.046]),R([0,.073,.012],[.03,.042,.029],[.18,0,0]),K(R([.03,.028,-.006],[.02,.027,.034])),K(ni([.0145,.06,.026],[.0145,.01,.036],.0135,.0095)),K(R([.015,.0085,.043],[.0105,.0085,.0145])),K(R([.034,.008,.026],[.011,.008,.018])));e.part(G(W(t,si([0,6e-4,0],[0,-1,0]),.002),.003,r),{...n,tint:(e,t,r,a,o,s,c)=>{n.tint(e,t,r,a,o,s,c),i(c,.92*I(.016,.008,Math.abs(e)-.012*I(.05,.09,t))*I(.02,.034,r)*I(.04,.055,t)),i(c,.9*I(.022,.014,t)*I(.02,.03,r))}},{cell:.0034}),e.part(G(z([[0,.02,-.055],[.034,.013,-.062],[.066,.012,-.03],[.066,.012,.014],[.046,.012,.046],[.026,.014,.062]],[.0125,.0125,.0118,.011,.0105,.0075],{n:24}),.003,r),{...n,tint:(e,t,n,r,a,o,s)=>{Y(s,J(2170662),.75*I(.1,.6,Math.sin(Math.atan2(e-.01,n)*16))),i(s,.9*I(.045,.055,n))}},{cell:.0033})},e);let a=new et;return a.position.set(0,.12,.024),e.add(a),_o(`pet:catH`,t,e=>{let a=K(V(.003,z([[.0165,.018,-.002],[.0225,.033,-.004],[.0265,.047,-.005]],[.0125,.0082,.0012],{flat:[.3,0,1],k:2.2,n:8}))),o=K(z([[.0175,.021,.0055],[.0225,.032,.0035],[.0258,.042,.001]],[.0075,.0048,6e-4],{flat:[.3,0,1],k:1.8,n:6})),s=V(.011,R([0,.003,0],[.0325,.0275,.028]),K(R([.0135,-.007,.011],[.016,.0135,.0145])),R([0,-.012,.018],[.0095,.0085,.0095]));s=V(.003,s,K(R([.0062,-.0068,.0275],[.0078,.0062,.0062]))),s=U(V(.006,s,a),o,.002),e.part(G(s,.003,(e,t,n)=>r(e,t,n)*.6),{...n,tint:(e,t,r,a,s,c,l)=>{n.tint(e,t,r,a,s,c*.4,l),i(l,.92*I(0,-.004,t)*I(.012,.024,r)),i(l,.85*I(.0045,.0028,Math.abs(e))*I(.012,.02,r)*I(.02,.012,t)),t>.016&&Y(l,J(0xc98a88),I(.002,-.0015,o.f(e,t,r))*.85)}},{cell:.0024}),e.part(V(.0015,R([0,-.0016,.0325],[.0036,.0024,.0024]),ni([0,-.003,.0328],[0,-.008,.0325],9e-4)),{col:0xc4716e,rough:.35,soft:.7},{cell:.0014},null,!1);let c=[go(.0132,.0062,.0205),go(-.0132,.0062,.0205)];e.part(K(ti(c[0],.0078)),vo(0xb8e84a,[.36,.05,.93],.0078,c,{slit:!0,emi:.45}),{cell:.0016},null,!1);let l=[];for(let e=0;e<3;e++)l.push(ni([.012,-.006-e*.0024,.0295],[.042,-.002-e*.0062,.026],65e-5,3e-4));e.part(K(H(...l)),{col:0xf0ece6,rough:.6},{cell:.0011/Math.max(1,t*.75)},null,!1)},a),{root:e,kind:`cat`,head:a,extra:[],own:[]}}function So(e,t){let n=new tr({vertexColors:!0,color:0xffffff,transparent:!0,opacity:.62,roughness:.06,clearcoat:1,clearcoatRoughness:.04,emissive:0xf5a34,emissiveIntensity:.55,depthWrite:!1});_o(`pet:slimeIn`,t,e=>{let t=[];for(let e=0;e<9;e++){let n=Wr(e,1)*Br,r=.012+.022*Wr(e,2);t.push(ti([Math.cos(n)*r,.014+.05*Wr(e,3),Math.sin(n)*r-.008],.0018+.0032*Wr(e,4)))}e.part(H(...t),{col:0xc8ffe0,rough:.1,emi:.35},{cell:.0018},null,!1),e.part(V(.001,B((e,t,n)=>{let r=(e+.012)*.8+(t-.022)*.6,i=-(e+.012)*.6+(t-.022)*.8;return Math.max(Math.hypot(r,n+.008)-.0115,Math.abs(i)-.0016)},[-.03,0,-.03,.01,.045,.02])),{col:0xe0b040,metal:.8,rough:.3,emi:.15},{cell:.0021});let n=[go(.0165,.043,.032),go(-.0165,.043,.032)];e.part(K(ti(n[0],.0088)),{col:0xf4fff4,rough:.05,emi:.3,tint:(e,t,n,r,i,a,o)=>{Math.hypot(Math.abs(e)-.0155,t-.042,n-.0402)<.0062&&(o[0]=o[1]=o[2]=.006)}},{cell:.0014},null,!1),e.part(z([[-.007,.0285,.0405],[0,.026,.0425],[.007,.0285,.0405]],[8e-4,.0016,8e-4]),{col:670240,rough:.4},{cell:.0011},null,!1)},e);let r=_o(`pet:slimeOut`,t,e=>{let t=V(.02,R([0,.03,0],[.051,.045,.049]),R([.004,.066,-.004],[.022,.022,.022]),R([0,.008,0],[.064,.012,.062]),K(R([.05,.006,.03],[.018,.0075,.016])),R([-.03,.006,-.05],[.02,.0075,.014]));e.part(G(W(t,si([0,4e-4,0],[0,-1,0]),.004),.004,(e,t,n)=>.0022*L(e*45,t*45,n*45)+.0026*Math.max(0,Math.sin(Math.atan2(e,n)*6+1))*I(.05,.02,t)),{col:4910226,rough:.06,ao:.4,tint:(e,t,n,r,i,a,o)=>{Y(o,J(821846),.65*I(.045,.005,t)),Y(o,J(0xb8ffd0),.4*I(.055,.085,t))}},{cell:.0036})},e,[0,0,0],n);return r.renderOrder=2,{root:e,kind:`slime`,head:null,extra:[r],own:[n]}}let Co=null;function wo(){if(Co)return Co;if(typeof document>`u`)return new we;let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`),n=t.createRadialGradient(64,64,0,64,64,64);for(let e=0;e<=12;e++){let t=e/12;n.addColorStop(t,`rgba(255,255,255,${((1-t)**2.6).toFixed(3)})`)}return t.fillStyle=n,t.fillRect(0,0,128,128),Co=new Yn(e)}function To(e,t){let n=_o(`pet:wisp`,t,e=>{let t=V(.012,ti([0,0,0],.03),z([[0,.012,0],[.006,.042,-.006],[-.004,.066,-.014],[.006,.086,-.026]],[.022,.0135,.0068,8e-4],{n:12}),z([[.014,.01,-.004],[.026,.034,-.01],[.024,.05,-.02]],[.012,.006,6e-4]),z([[-.014,.008,-.004],[-.026,.028,-.008],[-.03,.046,-.02]],[.012,.006,6e-4]));e.part(G(t,.003,(e,t,n)=>.0016*Kr(e*60,t*40,n*60)),{col:9101311,rough:.4,emi:1.05,ao:0,tint:(e,t,n,r,i,a,o)=>{Y(o,J(0xf4ffff),I(.4,1,a)*I(.03,0,Math.hypot(e,t))*.85),Y(o,J(2783999),.8*I(.02,.08,t))}},{cell:.0029}),e.part(K(R([.0095,.002,.0278],[.0036,.0062,.003])),{col:666186,rough:.3},{cell:.0016},null,!1)},e);n.castShadow=!1;let r=new fn({map:wo(),color:4895999,transparent:!0,opacity:.55,blending:2,depthWrite:!1}),i=new En(r);i.scale.setScalar(.26),e.add(i);let a=[];for(let t=0;t<3;t++){let n=new En(r);n.scale.setScalar(.022-t*.004),e.add(n),a.push(n)}return{root:e,kind:`wisp`,head:null,extra:[i,...a],own:[r]}}function Eo(e,t){if(e===`none`)return null;let n=new et;return{raven:yo,toad:bo,cat:xo,slime:So,wisp:To}[e](n,t)}let Do=(e,t,n={})=>{let r=J(X(e,.42)),i=J(X(e,1.5));return{col:e,rough:.5,grain:[0,0,.0011,0],uv:t===1?[26,2.2,26,26]:t===0?[2.2,26,2.2,26]:[2.2,26,26,2.2],worn:.65,ao:1.15,...n,tint:(e,a,o,s,c,l,u)=>{let d=t===1?[60,3,60]:t===0?[3,60,60]:[60,60,3],f=L(e*d[0],a*d[1],o*d[2]),p=L(e*d[0]*.3+5,a*d[1]*.4,o*d[2]*.3);Y(u,r,Vr(.28+f*.55+p*.3,0,.8)),Y(u,i,Vr(-f*.3+p*.25,0,.45)),n.tint?.(e,a,o,s,c,l,u)}}},Oo={col:3947066,rough:.5,metal:.8,grain:[0,0,9e-4,0],uv:9,mot:.2,worn:.7,ao:1.2},ko=(e,t=!0)=>{let n=new Gn(e.build(),Ri());return n.castShadow=t,n.receiveShadow=!0,n.userData.dynamic=!0,n},Ao=null,jo=null;function Mo(e){Ao??=new Nn({color:0,transparent:!0,opacity:.62,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,map:ho(128,128,e=>{let t=e.createRadialGradient(64,64,20,64,64,64);t.addColorStop(0,`rgba(255,255,255,1)`),t.addColorStop(.55,`rgba(255,255,255,0.75)`),t.addColorStop(.78,`rgba(255,255,255,0.25)`),t.addColorStop(1,`rgba(255,255,255,0)`),e.clearRect(0,0,128,128),e.fillStyle=t,e.fillRect(0,0,128,128)})}),jo??=new Xn(2,2).rotateX(-Math.PI/2);let t=new Gn(jo,Ao);return t.scale.setScalar(e),t.position.y=.0012,t.renderOrder=1,t.userData.dynamic=!0,t}function No(e,t=1){let n=new et,r=new Ki(1.5,`mug:${t}`),i=.112,a=e=>.0465-.0052*Vr(e/i,0,1)+.0016*Math.sin(Vr(e/i,0,1)*Math.PI),o=G(B((e,t,n)=>Math.max(Math.hypot(e,n)-a(t),-t,t-i)*.96,[-.05,0,-.05,.05,i,.05]),.003,(e,t,n)=>-.0022*Math.exp(-Math.abs(Math.sin(Math.atan2(e,n)*11/2))/.09)),s=B((e,t,n)=>Math.max(Math.hypot(e,n)-a(t)+.0062,.095-t),[-.05,.092,-.05,.05,.122,.05]),c=V(.004,z([[a(.088)-.002,.09,0],[.066,.098,0],[.08,.08,0],[.078,.05,0],[.064,.027,0],[a(.026)-.002,.027,0]],[.0082,.0078,.0072,.007,.0072,.0082],{n:20}),ti([.071,.101,0],.0078));r.part(V(.003,U(o,s,.0025),c),Do(e,1,{rough:.55}),{cell:.0033});let l=e=>W(B((e,t,n)=>Math.hypot(e,n)-a(t)-.0026,[-.052,e-.008,-.052,.052,e+.008,.052]),B((t,n)=>Math.abs(n-e)-.0058,[-1,e-.008,-1,1,e+.008,1]),.0012);r.part(H(l(.019),l(.087),...[.019,.087].flatMap(e=>[.9,-.9].map(t=>ti([Math.sin(t)*(a(e)+.0022),e,Math.cos(t)*(a(e)+.0022)],.0024)))),Oo,{cell:.0027});let u=[];for(let e=0;e<46;e++){let n=Wr(e,t)*Br,r=.0375*Math.sqrt(Wr(e,t+1)),i=.0036+.0056*Wr(e,t+2);u.push(ti([Math.cos(n)*r,.106+.0075*(1-(r/.0375)**2)+.003*Wr(e,t+3),Math.sin(n)*r],i))}return u.push(z([[Math.sin(2.2)*.037,.114,Math.cos(2.2)*.037],[Math.sin(2.2)*.0445,.108,Math.cos(2.2)*.0445],[Math.sin(2.2)*.0455,.08,Math.cos(2.2)*.0455]],[.0068,.0058,.0036])),r.part(V(.003,R([0,.105,0],[.0385,.0085,.0385]),...u),{col:0xf2e4c0,rough:.7,soft:.8,ao:1.1,tint:(e,t,n,r,i,a,o)=>Y(o,J(0xc08a3a),.5*I(.5,-.3,i)+.2*I(.03,.04,Math.hypot(e,n)))},{cell:.0031}),n.add(ko(r),Mo(.082)),n}let $={head:0,neck:1,jaw:2,browL:3,browR:4,cornerL:5,cornerR:6,lidUL:7,lidUR:8,lidDL:9,lidDR:10,eyeL:11,eyeR:12,earL:13,earR:14,low:15},Po={human:{eye:{x:.0415,y:.004,z:.0765,r:.0235,tilt:.04,up:.44,down:.4,yaw:.1},mouth:{y:-.079,z:.1,w:.031,bow:.002},jaw:{y:-.02,z:-.01},brow:[.043,.041,.098],ear:[.101,-.008,-.008],band:{y:.062,rx:.106,rz:.121,z:-.01,tilt:-.1},open:.1},elf:{eye:{x:.0395,y:.006,z:.078,r:.0235,tilt:.2,up:.42,down:.34,yaw:.12},mouth:{y:-.083,z:.095,w:.027,bow:.003},jaw:{y:-.02,z:-.01},brow:[.041,.043,.096],ear:[.094,0,-.012],band:{y:.066,rx:.1,rz:.116,z:-.012,tilt:-.1},open:.1},orc:{eye:{x:.0445,y:.012,z:.0835,r:.0205,tilt:-.06,up:.2,down:.32,yaw:.1},mouth:{y:-.077,z:.12,w:.047,bow:-.006},jaw:{y:-.015,z:-.015},brow:[.046,.043,.112],ear:[.12,.006,-.012],band:{y:.064,rx:.115,rz:.127,z:-.008,tilt:-.08},open:.1},goblin:{eye:{x:.0475,y:.012,z:.071,r:.0285,tilt:.14,up:.36,down:.42,yaw:.16},mouth:{y:-.073,z:.093,w:.052,bow:.012},jaw:{y:-.02,z:-.01},brow:[.047,.052,.094],ear:[.1,.004,-.01],band:{y:.062,rx:.108,rz:.115,z:-.01,tilt:-.1},open:.1},lizardfolk:{eye:{x:.066,y:.044,z:.045,r:.0265,tilt:.05,up:.42,down:.4,yaw:.72},mouth:{y:-.043,z:.18,w:.052,bow:.008},jaw:{y:-.03,z:-.03},brow:[.066,.076,.06],ear:[.09,.01,-.03],band:{y:.07,rx:.096,rz:.11,z:-.035,tilt:-.12},open:.07},mushroom:{eye:{x:.044,y:-.012,z:.081,r:.0235,tilt:-.08,up:.34,down:.46,yaw:.16},mouth:{y:-.071,z:.11,w:.024,bow:.004},jaw:{y:-.03,z:0},brow:[.044,.028,.098],ear:[.1,0,0],band:{y:.142,rx:.13,rz:.13,z:-.01,tilt:-.06},open:.08}};function Fo(e,t,n,r,i=0){let{jaw:a,mouth:o,open:s}=e,c=o.bow*(t/o.w)**2,l=Math.atan2(o.y+c-a.y,o.z-a.z)-s*.5+i,u=Math.atan2(n-a.y,Math.max(.004,r-a.z)),d=F(.012,.4,I(o.w*.72,o.w*1.9,Math.abs(t)));return I(l+d,l-d,u)*I(-.03,.03,r-a.z)*I(-.2,-.155,n)}let Io=(e,t)=>fi(e,.02,e=>{let n=Fo(t,e[0],e[1],e[2])*t.open;if(n<1e-4)return;let r=e[1]-t.jaw.y,i=e[2]-t.jaw.z,a=Math.cos(n),o=Math.sin(n);e[1]=t.jaw.y+r*a+i*o,e[2]=t.jaw.z-r*o+i*a});function Lo(e,t=.034){let{mouth:n,jaw:r,open:i}=e,a=(n.z-r.z)*i*.5,o=[0,n.y-a,n.z-.004];return B((e,r,i)=>{let s=n.bow*(e/n.w)**2,c=e/(n.w*1.02),l=Math.sqrt(Math.max(1e-4,1-Math.min(1,c*c))),u=Math.max(Math.abs(e)-n.w*.98,o[2]-t-i);return Math.max(Math.abs(r-o[1]-s)-a*.94*l,u)},[-n.w-.004,o[1]-a-.02,o[2]-t-.004,n.w+.004,o[1]+a+.02,1])}let Ro=[];function zo(e,t){t.sort((e,t)=>t[1]-e[1]);let n=0;for(let e=0;e<4;e++)n+=t[e]?.[1]??0;for(let r=0;r<4;r++)e.i[r]=t[r]?.[0]??0,e.w[r]=(t[r]?.[1]??0)/(n||1)}function Bo(e,t={}){return(n,r,i,a)=>{let o=Ro;o.length=0;let s=I(-.12,-.215,r-Math.max(0,i)*.25)*I(.075,.03,i);s>.001&&o.push([$.neck,s]);let c=1-s,l=n>0?0:1,u=Math.abs(n),d=Fo(e,n,r,i)*c,f=.62*Hr(Math.hypot(u-e.mouth.w*1.12,r-e.mouth.y-e.mouth.bow,(i-e.mouth.z+.012)*.6),.021)*c,p=.92*Hr(Math.hypot((u-e.brow[0])*.55,r-e.brow[1],(i-e.brow[2])*.4),.02)*I(e.eye.y+e.eye.r*.7,e.eye.y+e.eye.r*1.25,r)*c,m=t.ears?I(t.ears,t.ears+.03,u)*c:0;f>.004&&o.push([$.cornerL+l,f]),p>.004&&o.push([$.browL+l,p]),m>.004&&o.push([$.earL+l,m]);let h=Math.min(1,f+p+m),g=d*(1-h);g>.001&&o.push([$.jaw,g]),o.push([$.head,Math.max(0,c-h-g)]),zo(a,o)}}function Vo(e,t,n,r={}){let{eye:i}=e,a=i.r,o=r.big??.62,s=[[0,0],[.16,0],[.3,0],[.31,1],[.5,1],[.7,1],[.86,1],[.95,2],[1.06,2],[1.12,3],[1.5,3],[2.1,3],[2.9,3],[4,3],[5,3]],c=[],l=[],u=[],d=[],f=Math.cos(i.yaw*t),p=Math.sin(i.yaw*t);s.forEach(([e,n])=>{for(let s=0;s<36;s++){let d=s/36*Br,m=e*o;if(r.slit&&n<2){let t=e<=.305?.3:e;m=(e<=.305?e/.3:1)*o*(e<=.305?F(.13,.86,Math.abs(Math.sin(d))**6):F(F(.13,.86,Math.abs(Math.sin(d))**6),.95,(t-.31)/.6))}let h=1+.035*Math.max(0,1-(m/(o*1.1))**2),g=Math.sin(m)*Math.cos(d),_=Math.sin(m)*Math.sin(d),v=Math.cos(m),y=g*f+v*p,b=-g*p+v*f;c.push(t*i.x+y*a*h,i.y+_*a*h,i.z+b*a*h),l.push(y,_,b),u.push(n+s/36*.5+e*10)}});for(let e=0;e<s.length-1;e++)for(let t=0;t<36;t++){let n=e*36+t,r=e*36+(t+1)%36;d.push(n,n+36,r,r,n+36,r+36)}let m=J(n),h=J(X(n,.32)),g=J(Z(n,0xffffff,.35)),_=J(0xefe6d8),v=J(0xc98a78),y=0;return{raw:{pos:Float32Array.from(c),nor:Float32Array.from(l),idx:Uint32Array.from(d),n:c.length/3},paint:{col:0xffffff,rough:.12,emi:.1,tint:(e,t,n,r,o,c,l)=>{let u=y%36,d=Math.floor(y/36)%s.length,[f,p]=s[d];if(y=(y+1)%(s.length*36),p===0)l[0]=l[1]=l[2]=.004;else if(p===1){let e=.75+.5*Wr(u,4);for(let n=0;n<3;n++)l[n]=F(g[n],m[n],I(.31,.8,f))*e*(.75+.5*I(i.y+a*.3,i.y-a*.4,t))}else p===2?(l[0]=h[0]*.6,l[1]=h[1]*.6,l[2]=h[2]*.6):(l[0]=_[0],l[1]=_[1],l[2]=_[2],Y(l,v,I(1.4,3,f)*.7),Pi(l,F(1,.5,I(i.y+a*.1,i.y+a*.75,t))))}}}}function Ho(e,t,n,r=1.15){let{eye:i}=e,a=i.r*r,o=i.r*1.045,s=n?i.up:-i.down,c=n?1:-1,l=[[o,.16],[o,.02],[F(o,a,.55),-.035],[a*.995,.015],[a*1.012,.1],[a,.3],[a,.62],[a,1],[a,1.5],[a*.97,2]],u=[],d=[],f=l.length,p=Math.cos(i.tilt*t),m=Math.sin(i.tilt*t),h=Math.cos(i.yaw*t),g=Math.sin(i.yaw*t),_=(e,t,n)=>{let r=e*p-t*m,i=e*m+t*p;return[r*h+n*g,i,-r*g+n*h]};for(let e=0;e<=22;e++){let n=F(-1.5,1.5,e/22),r=Math.cos(n),a=Math.sin(n);for(let[e,n]of l){let o=s+c*n,l=_(a*e,Math.sin(o)*r*e,Math.cos(o)*r*e);u.push(t*i.x+l[0],i.y+l[1],i.z+l[2])}}for(let e=0;e<22;e++)for(let t=0;t<f-1;t++){let r=e*f+t,i=r+1,a=r+f,o=a+1;n?d.push(r,a,i,i,a,o):d.push(r,i,a,i,o,a)}let v=u.length/3,y=new Float32Array(v*3);for(let e=0;e<d.length;e+=3){let[t,n,r]=[d[e]*3,d[e+1]*3,d[e+2]*3],i=u[n]-u[t],a=u[n+1]-u[t+1],o=u[n+2]-u[t+2],s=u[r]-u[t],c=u[r+1]-u[t+1],l=u[r+2]-u[t+2],f=a*l-o*c,p=o*s-i*l,m=i*c-a*s;for(let e of[t,n,r])y[e]=y[e]+f,y[e+1]=y[e+1]+p,y[e+2]=y[e+2]+m}for(let e=0;e<v;e++){let t=Math.hypot(y[e*3],y[e*3+1],y[e*3+2])||1;y[e*3]/=t,y[e*3+1]/=t,y[e*3+2]/=t}return{pos:Float32Array.from(u),nor:y,idx:Uint32Array.from(d),n:v}}function Uo(e,t,n,r,i){let a=0,o=J(r),s=J(i);return{...e,mot:0,grain:[0,0,2e-4,0],tint:(e,r,i,c,l,u,d)=>{let f=a++%10;Y(d,s,n?.24:.12),f>=1&&f<=3&&Y(d,o,n?.92:.45),t&&f===0&&Pi(d,.7)}}}function Wo(e,t,n,r,i={}){if(!(n.face&&n.species!==`lizardfolk`))for(let[a,o,s,c]of[[1,$.eyeL,$.lidUL,$.lidDL],[-1,$.eyeR,$.lidUR,$.lidDR]]){let l=Vo(t,a,n.eyes,i);e.raw(l.raw,l.paint,q(o)),e.raw(Ho(t,a,!0),Uo(r,t,!0,i.lash??1839114,i.shadow??X(n.skin,.72)),q(s)),e.raw(Ho(t,a,!1),Uo(r,t,!1,i.lash??1839114,i.shadow??X(n.skin,.72)),q(c))}}function Go(e,t,n,r,i={}){let{mouth:a,jaw:o,open:s}=e,c=a.z-o.z,l=a.w*(i.w??.8),u=t?a.y+.004:a.y-c*s-.004,d=t?-1:1,f=[];for(let e=0;e<n;e++){let o=(e+.5)/n*2-1,s=o*l,c=a.z-(i.back??.013)-.022*o*o,p=u+a.bow*o*o,m=l/n*.98,h=r*(i.sharp?.75+.5*Wr(e,t?1:2):1-.25*Math.abs(o));f.push(i.sharp?ni([s,p-d*.004,c],[s,p+d*h,c+.002],m*.95,9e-4):ai([s,p+d*h*.35,c],[m,h*.65,.0045],.0025,[0,o*.7,0]))}return V(8e-4,...f)}let Ko={col:0xeadfc0,rough:.32,soft:.3,ao:.8};function qo(e,t,n,r={}){let i=n.map(e=>({...e,c:J(e.c)})),a=J(r.lips??0x9a4a40),o=J(2755594),s=Lo(t,.05),c=J(r.under??X(e.skin,.6)),l=t.mouth,u=(l.z-t.jaw.z)*t.open;return{col:e.skin,rough:.52,soft:.85,grain:[0,0,7e-4,0],uv:9,mot:.07,...r,tint:(e,t,n,d,f,p,m)=>{let h=Math.abs(e);for(let e of i){let r=e.k*Hr(Math.hypot(h-e.at[0],t-e.at[1],n-e.at[2]),e.r);r>.004&&Y(m,e.c,r)}Y(m,c,.35*I(.1,-.9,f)*I(-.08,-.14,t));let g=e/(l.w*1.02),_=l.bow*g*g;if(Math.abs(g)<1.15&&n>l.z-.035){let i=l.y-u/2+_,c=Math.abs(t-i)-u/2*Math.sqrt(Math.max(0,1-Math.min(1,g*g))),d=(t>i?.0095:.0125)*(1-.75*g*g);Y(m,a,(r.lipK??.6)*I(d+.002,d-.002,c)*I(1.12,.9,Math.abs(g)));let f=I(l.z-.012-.022*g*g,l.z-.019-.022*g*g,n)*I(.004,-.001,s.f(e,t,Math.min(n,l.z-.01)));f>0&&Y(m,o,f)}r.extra?.(e,t,n,d,f,p,m)}}}function Jo(e){let t=e.spec,n=e.face||t.mouth.z>.15?12:40,r=[0,-.012,.004],i=e.face??e.skull,a=/* @__PURE__ */ new Float32Array(2025),o=(e,t)=>{let n=(e/44*2-1)*1.22,r=F(-1.12,.74,t/44);return[Math.sin(n)*Math.cos(r),Math.sin(r),Math.cos(n)*Math.cos(r)]};for(let e=0;e<=44;e++)for(let t=0;t<=44;t++){let n=o(t,e),s=.3;for(let e=0;e<60;e++){let e=i.f(r[0]+n[0]*s,r[1]+n[1]*s,r[2]+n[2]*s);if(e<8e-4||(s-=e*.75,s<.05))break}a[e*45+t]=s}let s=a,c=(e,t,n)=>e[Vr(n,0,44)*45+Vr(t,0,44)];for(let e=0;e<n;e++){let t=new Float32Array(s.length);for(let r=0;r<=44;r++)for(let i=0;i<=44;i++){let o=(4*c(s,i,r)+2*(c(s,i-1,r)+c(s,i+1,r)+c(s,i,r-1)+c(s,i,r+1))+c(s,i-1,r-1)+c(s,i+1,r-1)+c(s,i-1,r+1)+c(s,i+1,r+1))/16;t[r*45+i]=e<n-1?Math.max(o,a[r*45+i]):o}s=t}let l=new Float32Array(s.length*3),u=new Float32Array(s.length*2),d=[],f=[],p=[],m=Bo(t),h={i:[0,0,0,0],w:[1,0,0,0]};for(let e=0;e<=44;e++)for(let n=0;n<=44;n++){let i=e*45+n,a=o(n,e),c=Math.min(n,44-n,e,44-e)/44,g=s[i]+.0052*I(-.02,.1,c)+.0012,_=r[0]+a[0]*g,v=r[1]+a[1]*g,y=r[2]+a[2]*g;m(_,v,y,h),f.push(...h.i),p.push(...h.w);let b=-Fo(t,_,v,y)*t.open,x=v-t.jaw.y,S=y-t.jaw.z,C=Math.cos(b),w=Math.sin(b);l.set([_,t.jaw.y+x*C+S*w,t.jaw.z-x*w+S*C],i*3),u.set([n/44,e/44],i*2),n<44&&e<44&&d.push(i,i+1,i+44+2,i,i+44+2,i+44+1)}return{pos:l,uv:u,idx:d,si:f,sw:p}}function Yo(e,t=1.02,n=.8){let{eye:r}=e,i=r.r,a=i*.92;return K(R([r.x+Math.sin(r.yaw)*a,r.y+4e-4,r.z+Math.cos(r.yaw)*a],[i*t,i*n,i*.92],[0,r.yaw,r.tilt]))}let Xo=(e,t,n,r=1.7,i=13)=>z(e,[t*.7,t,t*.92,t*.62,t*.12],{flat:n,k:r,n:i}),Zo=(e,t={})=>{let n=J(X(e,.5)),r=J(Z(e,0xffe0b0,.3));return{col:e,rough:.55,fuzz:.35,grain:[0,0,.0035,0],uv:[14,1.6,1.6,14],ao:1.15,...t,tint:(e,t,i,a,o,s,c)=>{let l=L(e*90,t*14,i*90);Y(c,n,Vr(.35-l*.5,0,.8)),Y(c,r,Vr(l*.4+o*.2,0,.5))}}},Qo={cell:.0034,dx:e=>Math.abs(e)<.066?1:Math.abs(e)<.084?1.3:.85,dy:e=>e<-.13?2:e<.075?1:1.6,dz:e=>e>.045?1:1.25};function $o(e,t,n){let r=Po.human,i=r.eye,a=R([0,.034,-.012],[.1,.103,.117]),o=V(.034,a,R([0,-.036,.022],[.078,.082,.079]));o=V(.03,o,K(z([[.074,-.03,-.004],[.066,-.082,.016],[.036,-.112,.056],[0,-.12,.072]],[.02,.021,.02,.019])),ti([0,-.115,.075],.0195)),o=V(.024,o,K(R([.053,-.03,.066],[.03,.021,.025],[0,.5,-.35]))),o=V(.018,o,K(z([[.008,.032,.103],[.036,.041,.099],[.068,.03,.071]],[.0105,.0125,.01]))),o=U(o,K(R([i.x,i.y+.001,i.z+.028],[.0285,.0205,.018],[0,.18,.05])),.014),o=V(.013,o,K(R([i.x,i.y,i.z],[i.r*1.2,i.r*1.16,i.r*1.06]))),o=U(o,Yo(r),.0035);let s=V(.011,z([[0,.022,.1],[0,-.004,.115],[0,-.03,.13]],[.0085,.0098,.0135]),ti([0,-.0345,.1295],.0138),K(R([.0145,-.038,.1155],[.0098,.0092,.012],[0,.4,0])));t.face||(o=V(.012,o,s)),t.face||(o=U(o,K(R([.0088,-.0475,.1215],[.0044,.0055,.0062],[.3,.3,.2])),.004)),o=V(.012,o,R([0,-.07,.083],[.036,.026,.02])),o=U(o,ni([0,-.052,.114],[0,-.066,.1115],.003,.0042),.008);let c=r.mouth.y;o=V(.0045,o,K(z([[0,c+.0045,.1025],[.009,c+.0062,.1025],[.022,c+.0034,.097],[.034,c+.0012,.0865]],[.0048,.0052,.0042,.0018])),z([[-.029,c-.0045,.09],[-.012,c-.0082,.1015],[0,c-.0085,.101],[.012,c-.0078,.0995],[.029,c-.0045,.09]],[.0025,.0064,.0072,.0064,.0025])),o=U(o,R([0,c-.0215,.104],[.016,.0055,.008]),.012);let l=rs(r.ear,1);o=V(.007,o,K(l)),o=V(.026,o,ni([0,-.09,-.022],[0,-.235,-.028],.05,.054),K(z([[.055,-.06,-.03],[.036,-.14,.006],[.014,-.2,.024]],.012)),ti([0,-.147,.026],.0085));let u=Lo(r),d=U(Io(o,r),u,.002),f=qo(t,r,[{at:[.052,-.032,.09],r:.032,c:Z(t.skin,0xe0705c,.42),k:.42},{at:[0,-.034,.142],r:.017,c:Z(t.skin,0xdc6450,.5),k:.45},{at:[.103,-.005,-.008],r:.03,c:Z(t.skin,0xb83020,.5),k:.45},{at:[.042,-.016,.1],r:.014,c:X(t.skin,.72),k:.22},{at:[.012,.012,.1],r:.012,c:X(t.skin,.6),k:.4}],{lips:Z(t.skin,0x9a2f2a,.6),extra:(e,n,r,i,a,o,s)=>{let c=I(-.045,-.075,n)*I(-.16,-.12,n)*I(-.02,.03,r)*(1-Hr(Math.hypot(e,(n+.083)*1.4),.022));Y(s,J(Z(t.skin,2761760,.6)),.34*c*(.75+.6*L(e*260,n*260,r*260)))}});e.part(d,f,Qo,Bo(r)),e.part(Go(r,!0,8,.009),Ko,{cell:.0032},q($.head),!1),Wo(e,r,t,f);let p=4860952;t.hat!==`mask`&&!t.face&&ns(e,r,p,[[.014,.0395,.1125],[.032,.048,.1095],[.053,.0475,.0965],[.071,.036,.073]],.0058);let m=[];for(let e=0;e<17;e++){let t=e/16,n=F(.092,-.1,t),r=Wr(e,3),i=Math.sqrt(Math.max(0,1-((n+.012)/.121)**2)),a=.103*i,o=.108*i;m.push(Xo([[.046,.034+o*.93,n],[.012,.046+o*1.08+.004*r,n+.006],[-a*.62,.043+o*.9,n-.004],[-a*1.08,.036+o*.3,n-.014],[-a*1.06,.03-o*(.34+.12*r),n-.03]],.0125+.004*r,[-.35,.94,0],1.35)),m.push(Xo([[.046,.034+o*.93,n],[.064*Math.min(1,i*1.4),.036+o*.94,n],[a*.92,.034+o*.62,n-.006],[a*1.09,.03+o*.08,n-.016],[a*1.05,.026-o*(.36+.12*r),n-.03]],.0118+.004*Wr(e,12),[.75,.66,0],1.35))}m.push(Xo([[.05,.123,.078],[.022,.138,.1],[-.022,.126,.112],[-.062,.092,.1],[-.094,.05,.07]],.0185,[-.3,.6,.75],1.4,9)),m.push(Xo([[.05,.122,.078],[.068,.108,.082],[.084,.08,.074],[.098,.046,.05],[.1,.01,.028]],.0135,[.7,.4,.6],1.5));for(let e=0;e<9;e++){let t=F(-1.35,1.35,e/8),n=Math.sin(t),r=-Math.cos(t),i=Wr(e,7);m.push(Xo([[n*.03,.137,-.018+r*.045],[n*.076,.096,-.012+r*.098],[n*.103,.03,-.012+r*.126],[n*.095,-.014,-.016+r*.115],[n*.078,-.042,-.02+r*.094],[n*.066,-.064-i*.01,-.02+r*.08]],.018,[n,.1,r],1.7))}let h=V(.005,W(ui(a,.007),si([0,.058,.052],[0,-.62,.95]),.012),...m,K(Xo([[.1,.03,.022],[.1,.006,.021],[.0965,-.016,.022],[.093,-.034,.024],[.09,-.046,.027]],.0085,[1,0,0],2)));return h=es(h,r,n,a),h=U(h,K(ui(l,.0035)),.004),e.part(h,Zo(p),{cell:.0056},ts(r)),{spec:r,skull:o,hair:h}}function es(e,t,n,r){if(n===`none`)return e;let i=t.band.y-(n===`hood`?.05:.004),a=B((e,n,r)=>n-i-Math.tan(t.band.tilt)*-r,[-1,-1,-1,1,1,1]);return B((t,i,o)=>{let s=e.f(t,i,o),c=a.f(t,i,o);if(c<-.02)return s;let l=Math.max(s,r.f(t,i,o)-(n===`hood`?.0105:.004));return F(s,l,I(-.02,.004,c))},e.b)}let ts=(e,t=-.1,n=-.24)=>(e,r,i,a)=>{let o=I(t,n,r)*.75;a.i=[$.head,$.neck,0,0],a.w=[1-o,o,0,0]};function ns(e,t,n,r,i,a={}){let o=r.length,s=[];for(let e=0;e<9;e++){let t=e/8,n=t*(o-1),a=Math.min(o-2,Math.floor(n)),c=r[a],l=r[a+1],u=n-a,d=[F(c[0],l[0],u),F(c[1],l[1],u),F(c[2],l[2],u)],f=[l[0]-c[0],l[1]-c[1],l[2]-c[2]],p=Math.hypot(...f),m=F(.75,-.15,t),h=i*(.75+.55*Math.sin(Math.PI*Math.min(1,t*.85+.15)));s.push(ni([d[0]-f[0]/p*h*.8,d[1]-f[1]/p*h*.8-h*.35,d[2]-f[2]/p*h*.8],[d[0]+f[0]/p*h*1.5,d[1]+f[1]/p*h*1.5+h*m,d[2]+f[2]/p*h*1.5],h*.85,h*.28))}let c=V(a.ridge?.004:.002,...s);e.part(K(c),{...Zo(n),ao:.6},{cell:.0034},(e,t,n,r)=>{r.i=[e>0?$.browL:$.browR,$.head,0,0],r.w=[.92,.08,0,0]},!1)}function rs(e,t){let[n,r,i]=e,a=R([n+.004*t,r,i],[.0085*t,.031*t,.0195*t],[.12,-.35,-.12]);return a=U(a,R([n+.012*t,r+.003*t,i+.001*t],[.0075*t,.021*t,.012*t],[.12,-.35,-.12]),.004*t),V(.0035*t,a,z([[n+.004*t,r+.006*t,i+.016*t],[n+.009*t,r+.027*t,i+.006*t],[n+.0135*t,r+.021*t,i-.013*t],[n+.0125*t,r-.004*t,i-.0175*t],[n+.006*t,r-.026*t,i-.004*t]],[.0034*t,.0042*t,.0042*t,.0036*t,.0046*t]),ti([n+.003*t,r-.028*t,i+.003*t],.0068*t),ti([n+.0055*t,r-.004*t,i+.0145*t],.0044*t))}function is(e,t,n,r,i={}){let[a,o,s]=e,c=[a+t[0]*.45,o+t[1]*.42-(i.droop??0),s+t[2]*.45],l=[a+t[0],o+t[1],s+t[2]],u=Math.hypot(...t),d=t[0]/u,f=t[1]/u,p=t[2]/u,m=.35,h=.94,g=m*d+h*p,_=m-d*g,v=-f*g,y=h-p*g,b=Math.hypot(_,v,y);_/=b,v/=b,y/=b;let x=[_,v,y],S=[[a-d*.012,o-f*.012,s-p*.012],[a+t[0]*.2,o+t[1]*.18-(i.droop??0)*.6,s+t[2]*.2],c,l],C=z(S,[n*.55,n*.98,n*.72,n*.27],{flat:x,k:n/r,n:12}),w=(e,t)=>[e[0]+_*t,e[1]+v*t,e[2]+y*t];C=U(C,z(S.map(e=>w(e,r*.95)),[n*.3,n*.7,n*.42,n*.02],{flat:x,k:n*.7/(r*.95),n:12}),r*.5),C=V(r*.6,C,z([w(S[0],r*.3),w([F(a,c[0],.55),F(o,c[1],.55)+n*.12,F(s,c[2],.55)],r*.25)],[r*.5,r*.25]));let T=f*y-p*v,E=p*_-d*y,D=d*v-f*_,O=Math.max(.0034,r*.36);for(let e of[-1,1])C=V(.004,C,z(S.slice(1).map((t,r)=>{let i=n*[.84,.6,0][r]*e;return[t[0]+T*i,t[1]+E*i,t[2]+D*i]}),[O*.7,O,O*.8],{n:10}));return i.notch&&(C=U(C,ti([a+t[0]*.66,o+t[1]*.6+n*.52,s+t[2]*.66],n*.3),.003)),C}function as(e,t,n){let r=Po.elf,i=r.eye,a=R([0,.036,-.014],[.093,.104,.112]),o=V(.034,a,R([0,-.036,.022],[.068,.084,.073]));o=V(.026,o,K(z([[.066,-.028,0],[.056,-.08,.02],[.026,-.116,.058],[0,-.127,.072]],[.017,.0155,.0145,.0135])),ti([0,-.1235,.0725],.0145)),o=V(.022,o,K(R([.05,-.021,.069],[.03,.0145,.02],[0,.55,-.5]))),o=V(.018,o,K(z([[.008,.034,.0985],[.034,.044,.095],[.064,.044,.066]],[.008,.0092,.008]))),o=U(o,K(R([i.x,i.y+.001,i.z+.027],[.0285,.0185,.0165],[0,.2,.22])),.013),o=V(.012,o,K(R([i.x,i.y,i.z],[i.r*1.2,i.r*1.16,i.r*1.06]))),o=U(o,Yo(r),.0035),t.face||(o=V(.01,o,z([[0,.025,.096],[0,-.004,.1115],[0,-.035,.126]],[.0066,.0072,.009]),ti([0,-.0378,.1245],.0096),K(R([.0098,-.041,.1135],[.0074,.0075,.0095],[0,.4,0])))),t.face||(o=U(o,K(R([.0062,-.0485,.118],[.0032,.0045,.0052],[.3,.3,.2])),.0035)),o=V(.012,o,R([0,-.073,.0785],[.031,.026,.0185])),o=U(o,ni([0,-.055,.1085],[0,-.07,.106],.0027,.0038),.007);let s=r.mouth.y;o=V(.0042,o,K(z([[0,s+.0055,.0995],[.0085,s+.0085,.0992],[.019,s+.0048,.0935],[.0295,s+.002,.083]],[.0056,.0066,.005,.0016])),z([[-.025,s-.004,.0855],[-.011,s-.0085,.0965],[0,s-.0092,.0985],[.011,s-.0085,.0965],[.025,s-.004,.0855]],[.0024,.0076,.0086,.0076,.0024])),o=U(o,R([0,s-.0215,.099],[.013,.005,.007]),.011);let c=is([.086,-.004,-.008],n===`hood`?[.012,.03,-.062]:t.hat===`wizard`||t.hat===`plague`?[.094,.03,-.056]:[.092,.066,-.052],.0245,.0092);o=V(.009,o,K(c)),o=V(.024,o,ni([0,-.09,-.022],[0,-.235,-.028],.042,.046),K(z([[.048,-.06,-.028],[.031,-.14,.002],[.012,-.2,.018]],.0095)));let l=U(Io(o,r),Lo(r),.002),u=qo(t,r,[{at:[.052,-.024,.084],r:.031,c:Z(t.skin,0xe88078,.4),k:.4},{at:[0,-.038,.134],r:.013,c:Z(t.skin,0xc8453a,.5),k:.45},{at:[.16,.05,-.05],r:.045,c:Z(t.skin,0xc8453a,.55),k:.55},{at:[.044,.02,.095],r:.016,c:Z(t.skin,8014442,.5),k:.4}],{lips:Z(t.skin,0xa8343c,.62),rough:.46,lipK:.7,extra:(e,n,r,i,a,o,s)=>{let c=L(e*210,n*210,r*210);Y(s,J(Z(t.skin,9062952,.6)),.55*I(.5,.62,c)*Hr(Math.hypot(Math.abs(e)-.025,(n+.02)*1.3),.028))}});e.part(l,u,{...Qo,dz:e=>1},Bo(r,{ears:.1})),e.part(Go(r,!0,8,.0085),Ko,{cell:.0032},q($.head),!1),Wo(e,r,t,u,{big:.68,lash:1182216,shadow:Z(t.skin,6961754,.45)});let d=0xd9bd78;t.hat!==`mask`&&!t.face&&ns(e,r,9071160,[[.013,.041,.107],[.031,.052,.1035],[.05,.0575,.091],[.069,.0545,.066]],.0042);let f=[];for(let e=0;e<14;e++){let t=e/13,n=F(.088,-.078,t),r=Wr(e,5),i=Math.sqrt(Math.max(.02,1-((n+.014)/.116)**2)),a=.096*i,o=.109*i,s=F(1,.3,t);f.push(Xo([[.001,.038+o*.985,n],[a*.55,.044+o*.84,n-.008],[Math.max(a*1.03,.05),.034+o*.42-.004*r,n-.03*s],[F(.094,a,t),.018-.03*t,F(-.052,-.112,t)],[.05*s+.012,-.062-.012*t,F(-.098,-.118,t)]],.0155,[.66,.75,0],1.6,12))}for(let e=0;e<9;e++){let t=F(0,1.45,e/8),n=Math.sin(t),r=-Math.cos(t),i=Wr(e,9);f.push(z([[n*.035,.134,-.02+r*.045],[n*.074,.098,-.014+r*.092],[n*.098,.01,-.02+r*.114],[n*.086,-.036-.004*i,-.034+r*.096],[n*.05,-.072,-.052+r*.074],[n*.012,-.094,-.072+r*.052]],[.011,.0165,.019,.0185,.0155,.011],{flat:[n,.35,r],k:1.5,n:18}))}let p=(e,t,n,r)=>{let i=I(-.094,-.128,t)*I(-.1,-.125,n),a=I(-.125,-.185,t)*i;r.i=[$.head,$.neck,$.low,0],r.w=[1-i,i-a,a,0]},m=K(V(.006,W(ui(a,.0055),si([0,.06,.05],[0,-.62,.95]),.01),...f));if(m=U(m,K(B((e,t,n)=>c.f(e,t,n)-.0035,c.b)),.004),m=es(m,r,n,a),e.part(m,Zo(d,{rough:.45}),{cell:.0046},p),n!==`hood`){let n=G(V(.004,...[-1,0,1].map(e=>z([[e*.004,-.09,-.118],[e*.007,-.112,-.15],[e*.013,-.142,-.188],[e*.017+.002,-.19,-.208],[e*.013-.002,-.25,-.208],[e*.004,-.315+.012*Math.abs(e),-.2]],[.0105,.009,.0125,.014,.011,.002],{flat:[0,.2,1],k:1.35,n:22}))),.002,(e,t,n)=>.0012*Math.sin(e*420+3*L(t*20,n*20,2))),r=e.hang({at:[0,-.118,-.156],to:[.002,-.19,-.208],on:$.neck,also:[$.head,.5],sag:.35,hz:1.7,drag:.22,max:.5,wall:{on:$.low,n:[0,0,-1],give:.006}}),i=e.hang({at:[.002,-.19,-.208],to:[0,-.3,-.203],on:r,sag:.7,hz:1.5,drag:.2,max:.7,wall:{on:$.low,n:[0,0,-1],give:.004}});e.part(n,Zo(d,{rough:.45}),{cell:.0046},Ai(q($.head),[r,(e,t)=>I(-.108,-.14,t)*(1-I(-.18,-.205,t))],[i,(e,t)=>I(-.18,-.205,t)]));let o=(e,t)=>{let n=[...e],r=.0015;for(let e=0;e<9;e++){let e=Math.min(m.f(n[0],n[1],n[2]),a.f(n[0],n[1],n[2]))-t,i=[0,1,2].map(e=>{let t=[...n],i=[...n];return t[e]+=r,i[e]-=r,Math.min(m.f(...t),a.f(...t))-Math.min(m.f(...i),a.f(...i))}),o=Math.hypot(...i)||1;for(let t=0;t<3;t++)n[t]=n[t]-i[t]/o*e}return n},s=[[.074,.062,.056],[.092,.056,.022],[.104,.05,-.02],[.104,.034,-.062],[.082,.002,-.106],[.046,-.044,-.136],[.012,-.088,-.132]];e.line(()=>{let e=ri(s,96).map(e=>o(e,.004));for(let t=0;t<14;t++)e=e.map((t,n)=>n&&n<e.length-1?[0,1,2].map(r=>(e[n-1][r]+2*t[r]+e[n+1][r])/4):t);e=e.map((e,t)=>{let n=o(e,.0036),r=Math.hypot(e[0],e[1]-.02,e[2]+.02);return Math.hypot(n[0],n[1]-.02,n[2]+.02)>r&&t?n:e});for(let t=0;t<6;t++)e=e.map(e=>Math.min(m.f(...e),a.f(...e))<.003?o(e,.0036):e).map((e,t,n)=>t&&t<n.length-1?[0,1,2].map(r=>(n[t-1][r]+2*e[r]+n[t+1][r])/4):e);let t=e.map(e=>{let t=Math.hypot(e[0],e[1]-.02,e[2]+.02),n=0;for(;n<.03&&Math.min(m.f(e[0]*(1+n/t),.02+(e[1]-.02)*(1+n/t),-.02+(e[2]+.02)*(1+n/t)),a.f(e[0]*(1+n/t),.02+(e[1]-.02)*(1+n/t),-.02+(e[2]+.02)*(1+n/t)))<.0034;)n+=8e-4;return n}),n=t.map((e,n)=>Math.max(...t.slice(Math.max(0,n-5),n+6)));for(let e=0;e<8;e++)n=n.map((e,t)=>(n[Math.max(0,t-1)]+2*e+n[Math.min(n.length-1,t+1)])/4);return e=e.map((e,t)=>{let r=1+n[t]/Math.hypot(e[0],e[1]-.02,e[2]+.02);return[e[0]*r,.02+(e[1]-.02)*r,-.02+(e[2]+.02)*r]}),ki(_i([0,1,2].map(t=>({closed:!1,c:[0,.02,-.02],p:e.map((n,r)=>{let i=e[Math.max(0,r-1)],a=e[Math.min(e.length-1,r+1)],o=[a[0]-i[0],a[1]-i[1],a[2]-i[2]],s=[n[0],n[1]-.02,n[2]+.02],c=Math.hypot(...s),l=[o[1]*s[2]-o[2]*s[1],o[2]*s[0]-o[0]*s[2],o[0]*s[1]-o[1]*s[0]],u=Math.hypot(...l)||1,d=r*.36+t*Br/3,f=.45+.55*Math.min(1,r/14,(e.length-1-r)/10),p=Math.cos(d)*.0046*f,m=Math.sin(d*2)*.0019;return[n[0]+l[0]/u*p+s[0]/c*m,n[1]+l[1]/u*p+s[1]/c*m,n[2]+l[2]/u*p+s[2]/c*m]})})),m,.0041,.0034,8,0))},Zo(d,{rough:.45}),p),e.part(V(.002,oi([0,-.101,-.1335],.0145,.0044,[.95,0,0]),oi([0,-.106,-.1405],.0135,.0032,[.95,0,0])),{col:t.trimColor,metal:.85,rough:.3},{cell:.003},q($.head),!1)}return{spec:r,skull:o,hair:m}}function os(e,t,n){let r=Po.orc,i=r.eye,a=r.mouth.y,o=R([0,.034,-.012],[.107,.1,.12]),s=V(.036,o,R([0,-.044,.024],[.094,.077,.086]));s=V(.03,s,K(z([[.09,-.028,-.002],[.09,-.086,.022],[.053,-.114,.074],[0,-.121,.095]],[.024,.029,.027,.024])),R([0,-.117,.097],[.03,.02,.021])),s=V(.024,s,K(R([.066,-.021,.069],[.031,.021,.026],[0,.6,-.3]))),s=V(.018,s,z([[-.083,.031,.069],[-.05,.043,.1035],[0,.0335,.1145],[.05,.043,.1035],[.083,.031,.069]],[.014,.0195,.0165,.0195,.014])),s=U(s,K(R([i.x,i.y-.003,i.z+.027],[.028,.0165,.018],[0,.18,-.08])),.013),s=V(.012,s,K(R([i.x,i.y,i.z],[i.r*1.24,i.r*1.2,i.r*1.08]))),s=U(s,Yo(r,1.02,.7),.0035),t.face||(s=V(.013,s,z([[0,.026,.11],[0,.004,.12],[0,-.022,.134]],[.013,.0145,.0185]),R([0,-.029,.135],[.0205,.0145,.0155]),K(R([.0235,-.033,.1225],[.0145,.0125,.0145],[0,.4,0])))),t.face||(s=U(s,K(R([.0145,-.043,.133],[.0072,.0062,.0078],[.25,.3,.3])),.004)),s=U(s,B((e,t,n)=>Math.hypot(t-.017-.3*e*e*20,n-.131)-.0026,[-.02,.006,.12,.02,.03,.14]),.006),s=U(s,K(ni([.0075,.033,.135],[.0095,.058,.1245],.0028,.001)),.006),s=V(.014,s,R([0,-.072,.101],[.054,.027,.0245])),s=U(s,K(z([[.038,-.03,.12],[.056,-.055,.108],[.063,-.086,.09]],[8e-4,.0014,6e-4])),.006),s=V(.005,s,K(z([[0,a+.0045,.1245],[.018,a+.0055,.1225],[.036,a+.0025,.1115],[.05,a-.0035,.094]],[.0055,.0058,.005,.0018])),K(z([[0,a-.0085,.1275],[.02,a-.0085,.1255],[.038,a-.0085,.1125],[.049,a-.0085,.0955]],[.009,.009,.0072,.0025]))),s=U(s,R([0,a-.0245,.1275],[.024,.0055,.008]),.012);let c=is([.105,.006,-.008],n===`hood`?[.004,.026,-.05]:[.06,.036,-.03],.0265,.0108,{notch:!0});s=V(.01,s,K(c)),s=V(.032,s,ni([0,-.08,-.03],[0,-.235,-.036],.068,.076),K(z([[.078,-.05,-.03],[.058,-.14,.004],[.024,-.2,.026]],.017))),s=G(s,.002,(e,t,n)=>.0013*Math.max(0,L(e*70,t*70,n*70))*I(-.02,.05,t));let l=ni([-.068,.062,.091],[-.05,-.052,.108],.0024,.0022);s=U(s,l,.003);let u=U(Io(s,r),Lo(r),.002),d=qo(t,r,[{at:[0,-.032,.148],r:.024,c:Z(t.skin,0x9a4a30,.45),k:.6},{at:[.066,-.02,.09],r:.024,c:Z(t.skin,9067056,.4),k:.4},{at:[.045,.012,.105],r:.026,c:X(t.skin,.5),k:.55},{at:[.15,.03,-.03],r:.03,c:Z(t.skin,0x9a4a30,.5),k:.5}],{lips:Z(t.skin,3810328,.55),lipK:.65,rough:.56,grain:[0,28e-5,7e-4,0],uv:14,mot:.16,soft:.6,extra:(e,n,r,i,a,o,s)=>{Y(s,J(X(t.skin,.62)),.55*I(.1,.5,Kr(e*26,n*26,r*26))*I(0,.07,n)),Y(s,J(Z(t.skin,0xe8b8a0,.6)),.75*I(.0055,.001,l.f(e,n,r))),a>.4&&Pi(s,1.06)}});e.part(u,d,{...Qo,dx:e=>Math.abs(e)<.075?1:Math.abs(e)<.1?1.2:.85,dz:e=>e>.045?1:1.1},Bo(r,{ears:.115})),e.part(Go(r,!0,8,.01,{w:.72}),Ko,{cell:.0034},q($.head),!1);let f=(r.mouth.z-r.jaw.z)*r.open,p=z([[.0315,a-.012-f,.114],[.037,a+.004-f,.1265],[.0405,a+.021-f,.1265],[.0405,a+.0375-f,.1185]],[.0088,.0082,.0056,9e-4],{n:10});e.part(K(G(p,.001,(e,t)=>6e-4*Math.sin(t*900))),{col:0xe9dcb8,rough:.35,soft:.35,tint:(e,t,n,r,i,o,s)=>Y(s,J(8018480),.75*I(a+.012-f,a-.008-f,t))},{cell:.003},q($.jaw),!1),e.part(oi([.0385,a+.0105-f,.1275],.0076,.0021,[.12,0,-.1]),{col:0xc89a3a,metal:.9,rough:.28},{cell:.0022},q($.jaw),!1),Wo(e,r,t,d,{big:.6,lash:X(t.skin,.3),shadow:X(t.skin,.55)}),t.hat!==`mask`&&!t.face&&ns(e,r,1840658,[[.013,.0445,.1325],[.033,.0565,.1255],[.058,.058,.1075],[.079,.0465,.083]],.0068);let m=[];for(let e=0;e<11;e++){let t=e/11*Br,n=Math.sin(t),r=Math.cos(t);m.push(Xo([[n*.056,.114-.012*Math.abs(n),-.03+r*.06],[n*.036,.136,-.032+r*.04],[n*.016,.151,-.036+r*.018]],.0135,[n,1,r],1.5,5))}if(n===`none`)for(let e=0;e<9;e++){let t=e/9*Br,n=Math.sin(t),r=Math.cos(t),i=Wr(e,2);m.push(z([[n*.008,.15,-.036+r*.008],[n*.017,.182,-.048+r*.016],[n*.026,.183-.01*i,-.082+r*.018],[n*.026+.006*(i-.5),.136-.018*i,-.12+r*.018],[n*.022,.075-.04*i,-.144+r*.012]],[.0085,.0125,.0125,.01,.0016],{n:10}))}let h=V(.004,...m);if(n!==`none`&&(h=es(h,r,n,o)),n===`none`){let t=e.hang({at:[0,.158,-.037],to:[0,.182,-.082],on:$.head,sag:.12,hz:2.6,drag:.2,max:.3}),n=e.hang({at:[0,.182,-.082],to:[0,.075,-.148],on:t,turn:$.head,sag:.45,hz:1.7,drag:.18,max:.9,wall:{on:$.head,n:[0,.35,-1],give:.004}});e.part(h,Zo(1709330),{cell:.0054},Ai(q($.head),[t,(e,t,n)=>I(.158,.178,t)*(1-I(-.075,-.1,n))],[n,(e,t,n)=>I(-.075,-.1,n)*I(.02,.05,t)])),e.part(G(oi([0,.157,-.037],.0165,.0068,[-.25,0,0]),8e-4,(e,t,n)=>6e-4*Math.sin(Math.atan2(e,n+.037)*16)),{col:0xe4d6b0,rough:.5,worn:.4},{cell:.0036},q($.head))}return{spec:r,skull:s,hair:null}}function ss(e,t,n){let r=Po.goblin,i=r.eye,a=r.mouth.y,o=V(.036,R([0,.032,-.014],[.102,.09,.109]),R([0,-.038,.02],[.079,.066,.071]));o=V(.026,o,K(z([[.076,-.026,0],[.062,-.07,.024],[.026,-.104,.056],[0,-.116,.07]],[.015,.0145,.0135,.0125])),R([0,-.1165,.0755],[.0125,.0125,.0145])),o=V(.022,o,K(R([.06,-.027,.059],[.024,.019,.022],[0,.6,-.4]))),o=V(.017,o,K(z([[.009,.03,.0935],[.044,.053,.088],[.082,.05,.05]],[.0095,.0118,.0098]))),o=U(o,K(R([i.x,i.y+.001,i.z+.03],[.035,.025,.019],[0,.22,.14])),.014),o=V(.013,o,K(R([i.x,i.y,i.z],[i.r*1.2,i.r*1.16,i.r*1.06]))),o=U(o,Yo(r),.0035),t.face||(o=V(.015,o,z([[0,.028,.088],[0,.011,.113],[0,-.015,.141],[0,-.041,.153]],[.0115,.0155,.0182,.0132],{n:12}),ti([.001,-.0465,.1505],.0122),K(R([.0148,-.0305,.118],[.0128,.0118,.021],[.3,.25,0])))),t.face||(o=U(o,K(R([.0135,-.0415,.124],[.0055,.005,.0095],[.35,.2,.2])),.004)),t.face||(o=U(o,K(ni([.014,.006,.12],[.017,0,.109],.0014)),.005)),o=V(.012,o,R([0,-.071,.078],[.052,.024,.02])),o=U(o,K(z([[.027,-.028,.106],[.054,-.045,.089],[.066,-.066,.068]],[9e-4,.0018,8e-4])),.007),o=V(.004,o,K(z([[0,a+.0035,.0975],[.022,a+.005,.095],[.042,a+.0098,.08],[.056,a+.0165,.0605]],[.0042,.0044,.0038,.0022])),K(z([[0,a-.0055,.0955],[.022,a-.0035,.093],[.042,a+.0035,.078],[.055,a+.012,.0605]],[.0055,.0055,.0045,.002]))),t.face||(o=V(.006,o,ti([-.063,-.037,.0765],.0048),ti([.0165,-.099,.0835],.0038),ti([.0105,.003,.137],.0038)));let s=is([.09,.006,-.008],n===`hood`?[.008,.024,-.088]:[.158,.034,-.052],n===`hood`?.028:.0385,.0115,{notch:!0,droop:.008});o=V(.011,o,K(s)),o=V(.024,o,ni([0,-.075,-.026],[0,-.235,-.032],.036,.04),K(z([[.05,-.05,-.03],[.03,-.14,0],[.012,-.2,.014]],.0085))),o=G(o,.002,(e,t,n)=>.0014*L(e*60,t*60,n*60)*I(.02,.06,t));let c=U(Io(o,r),Lo(r),.0018),l=qo(t,r,[{at:[0,-.04,.17],r:.026,c:Z(t.skin,0xc04a30,.55),k:.75},{at:[.06,-.028,.08],r:.022,c:Z(t.skin,0xb05a30,.45),k:.5},{at:[.18,.02,-.03],r:.055,c:Z(t.skin,0xc85a40,.55),k:.6},{at:[.047,.004,.09],r:.03,c:Z(X(t.skin,.55),5910608,.35),k:.55}],{lips:Z(t.skin,5909024,.55),lipK:.6,rough:.5,grain:[0,22e-5,6e-4,0],uv:15,mot:.15,soft:.8,extra:(e,n,r,i,a,o,s)=>Y(s,J(X(t.skin,.6)),.6*I(.12,.45,L(e*45,n*45,r*45))*I(.02,.07,n))});if(e.part(c,l,{...Qo,dx:e=>Math.abs(e)<.075?1:.95,dz:e=>e>.045?1:1.05},Bo(r,{ears:.1})),e.part(H(Go(r,!0,11,.0105,{sharp:!0,w:.88,back:.011})),{...Ko,col:0xe0d090},{cell:.003},q($.head),!1),e.part(H(Go(r,!1,10,.0095,{sharp:!0,w:.8,back:.013})),{...Ko,col:0xd8c888},{cell:.003},q($.jaw),!1),Wo(e,r,t,l,{big:.6,lash:X(t.skin,.28),shadow:Z(X(t.skin,.6),5910608,.4)}),t.hat!==`mask`&&!t.face&&ns(e,r,2894362,[[.014,.044,.1085],[.036,.061,.1025],[.06,.0655,.0835],[.081,.058,.057]],.0052),n!==`hood`&&e.part(oi([.146,-.0135,-.012],.0105,.0022,[Math.PI/2,.2,0]),{col:0xd0a040,metal:.9,rough:.28},{cell:.0022},q(e.hang({at:[.146,-.0035,-.012],to:[.146,-.0235,-.012],on:$.earL,sag:1,hz:2.6,drag:.07,max:1.2})),!1),n===`none`){let t=[];for(let e=0;e<7;e++){let n=e/7*Br,r=Math.sin(n)*.012,i=Math.cos(n)*.012,a=Wr(e,6);t.push(z([[r,.115,-.02+i],[r*1.6,.15,-.026+i*1.4],[r*2.6+.012*(a-.5),.172+.012*a,-.044+i*1.5],[r*3.4+.03*(a-.5),.165+.02*a,-.07+i*1.6]],[.007,.0062,.0046,9e-4],{n:8}))}let n=e.hang({at:[0,.125,-.022],to:[0,.17,-.055],on:$.head,sag:.04,hz:3.4,drag:.11,max:.5});e.part(V(.005,...t),Zo(3814432),{cell:.0044},Ai(q($.head),[n,(e,t)=>I(.122,.165,t)]))}return{spec:r,skull:o,hair:null}}function cs(e,t,n){let r=Po.lizardfolk,i=r.eye,a=r.mouth.y,o=V(.034,R([0,.026,-.034],[.086,.078,.1]),R([0,.004,.056],[.058,.045,.088],[.16,0,0]),R([0,-.014,.14],[.045,.031,.05],[.12,0,0]));o=V(.026,o,z([[0,-.056,-.02],[0,-.066,.06],[0,-.064,.13],[0,-.0585,.158]],[.047,.036,.0265,.0185]),K(R([.064,-.036,.008],[.026,.034,.04]))),o=V(.013,o,K(z([[.022,.028,.142],[.04,.05,.095],[.064,.0755,.052],[.078,.073,.006],[.07,.06,-.035]],[.0055,.0082,.0125,.0118,.006]))),o=U(o,K(R([i.x+.02,i.y,i.z+.02],[.03,.0265,.031],[0,.72,0])),.013),o=V(.011,o,K(R([i.x,i.y,i.z],[i.r*1.2,i.r*1.2,i.r*1.2]))),o=U(o,Yo(r,1.05,.9),.0035),o=V(.008,o,K(R([.0195,.0085,.1735],[.0115,.0098,.0125],[.2,.4,.2]))),o=U(o,K(R([.0235,.011,.1815],[.0062,.0045,.0075],[.2,.5,.4])),.004);let s=(e,t)=>K(z([[0,a+e,.1865],[.026,a+e+.001,.1735],[.045,a+e+.004,.125],[.058,a+e+.01,.075],[.069,a+e+.021,.035]],[t,t,t,t*.85,t*.4],{n:14}));o=V(.006,o,s(.0045,.0062),s(-.0055,.0062)),o=U(o,s(0,.0016),.0032),o=V(.036,o,z([[0,-.02,-.05],[0,-.12,-.044],[0,-.235,-.034]],[.064,.058,.063]),R([0,-.105,.012],[.028,.05,.036])),o=G(o,.004,(e,t,n)=>{let r=Math.atan2(e,t+.02)*.085,a=n*88,o=r*88+(Math.floor(a)&1)*.5,s=1-Math.hypot((a-Math.floor(a)-.5)*1.5,(o-Math.floor(o)-.5)*1.6);return .0036*I(0,.6,s)*I(-.005,.03,t)*I(.02,.07,Math.hypot(Math.abs(e)-i.x,t-i.y,n-i.z)*1.4)});let c=[];for(let e=0;e<6;e++){let t=e/5,n=F(.045,-.055,t);c.push(ni([.072+.01*Math.sin(t*3),-.052+.014*t,n],[.098+.012*Math.sin(t*3),-.066+.02*t,n-.018],.0085,8e-4))}o=V(.006,o,K(H(...c)));let l=Lo({...r,mouth:{...r.mouth,z:.186}},.075),u=U(Io(o,r),l,.0018),d=J(Z(t.skin,0xf0e2b0,.68)),f=J(X(t.skin,.52)),p=J(Z(t.skin,t.trimColor,.45)),m=qo(t,{...r,mouth:{...r.mouth,z:.186}},[{at:[.066,.044,.06],r:.034,c:X(t.skin,.5),k:.55}],{lips:X(t.skin,.6),lipK:.4,rough:.42,soft:.35,grain:[0,0,4e-4,.0026],uv:6.5,mot:.12,worn:.35,extra:(e,t,n,r,i,a,o)=>{Y(o,d,.85*Math.max(I(-.045,-.07,t)*I(.35,-.3,i),I(-.08,-.12,t)*I(-.03,.02,n))),Y(o,f,.65*I(.03,.085,t+.02*L(e*30,t*30,n*30))),Y(o,p,.7*I(.15,.4,Math.sin(n*95+3*L(e*20,t*20,n*20)))*I(.02,.05,t)*I(.13,.08,n))}});if(e.part(u,m,{cell:.0044,dx:e=>Math.abs(e)<.08?1:1.6,dy:e=>e<-.12?1.9:1,dz:e=>e>0?1:1.5},Bo(r)),e.part(((e,t,n)=>{let r=[];for(let i=0;i<9;i++){let o=(i+.5)/9,s=F(.012,.05,o**.7),c=F(.178,.09,o**1.4),l=a+e+.004*o;r.push(ni([s,l,c],[s+.001,l+t*(.008+.005*Wr(i,n)),c+.001],.0027,6e-4))}return K(H(...r))})(.001,-1,1),Ko,{cell:.0029},q($.head),!1),Wo(e,r,t,m,{slit:!0,big:.95,lash:X(t.skin,.25),shadow:X(t.skin,.55)}),n===`none`){let n=[],r=[];for(let e=0;e<7;e++){let t=e/6,i=F(.55,-1.95,t),a=[0,.026+Math.cos(i)*.07,-.034+Math.sin(i)*.092],o=.07*Math.sin(Math.PI*(.22+.68*t))+.012,s=[0,a[1]+Math.cos(i-.45)*o,a[2]+Math.sin(i-.45)*o];r.push(a,s),n.push(z([a,[0,(a[1]+s[1])/2+.003,(a[2]+s[2])/2],s],[.0072,.0046,9e-4],{n:6}))}let i=[];for(let e=0;e<6;e++){let t=r[e*2],n=r[e*2+1],a=r[e*2+2],o=r[e*2+3];for(let e=0;e<9;e++){let r=(e+.5)/9,s=1-.4*Math.sin(r*Math.PI);i.push(ni([0,F(t[1],a[1],r),F(t[2],a[2],r)],[0,F(t[1],a[1],r)+(F(n[1],o[1],r)-F(t[1],a[1],r))*s,F(t[2],a[2],r)+(F(n[2],o[2],r)-F(t[2],a[2],r))*s],.0046,.0036))}}e.part(V(.003,...n,V(.008,...i)),{col:t.trimColor,rough:.5,soft:.7,mot:.2,tint:(e,n,r,i,a,o,s)=>{let c=Math.hypot(n-.026,(r+.034)*.8);Y(s,J(X(t.skin,.55)),.8*I(.095,.07,c))}},{cell:.0042,dx:()=>.7},q($.head))}return{spec:r,skull:o,hair:null}}let ls=e=>e.species===`mushroom`&&e.outfit===`rags`&&e.hat!==`hood`;function us(e,t,n){let r=Po.mushroom,i=r.eye,a=r.mouth.y,o=V(.03,z([[0,.09,-.008],[0,.03,-.004],[0,-.05,.004],[0,-.115,0],[0,-.235,-.02]],[.082,.09,.103,.09,.062],{n:14}),K(R([.052,-.046,.066],[.034,.029,.031])),R([0,-.088,.078],[.036,.022,.02]));o=G(o,.003,(e,t,n)=>.0016*Math.sin(Math.atan2(e,n)*26+2*L(e*20,t*9,n*20))*(I(.075,.02,n)+I(-.1,-.14,t))*.8),o=V(.016,o,K(z([[.014,.018,.093],[.044,.026,.089],[.074,.012,.066]],[.0065,.0085,.006]))),o=U(o,K(R([i.x,i.y,i.z+.03],[.029,.023,.017],[0,.2,0])),.013),o=V(.012,o,K(R([i.x,i.y,i.z],[i.r*1.2,i.r*1.16,i.r*1.06]))),o=U(o,Yo(r),.0035),t.face||(o=V(.012,o,R([0,-.039,.118],[.0165,.0142,.0165]))),o=V(.0045,o,K(z([[0,a+.0042,.112],[.012,a+.005,.109],[.026,a+.003,.099]],[.0046,.0046,.0018])),z([[-.022,a-.003,.1005],[0,a-.0075,.1105],[.022,a-.003,.1005]],[.002,.0064,.002]));let s=U(Io(o,r),Lo(r,.026),.002),c=qo(t,r,[{at:[.056,-.044,.09],r:.026,c:Z(t.skin,0xe05a48,.5),k:.65},{at:[0,-.039,.134],r:.016,c:Z(t.skin,0xe05a48,.5),k:.55},{at:[.044,-.006,.098],r:.024,c:X(t.skin,.66),k:.35}],{lips:Z(t.skin,0x9a4038,.45),rough:.62,soft:1,extra:(e,n,r,i,a,o,s)=>{Y(s,J(X(t.skin,.62)),.5*I(-.1,-.2,n)),Y(s,J(X(t.skin,.55)),.55*I(.03,.085,n))}});e.part(s,c,{...Qo,dy:e=>e<-.12?1.9:e<.04?1:1.8},Bo(r)),Wo(e,r,t,c,{big:.7,lash:2759186,shadow:X(t.skin,.68)}),ls(t)||e.part(B((e,t,n)=>{let r=Math.atan2(e,n),i=Math.hypot(e,n),a=.006*Math.sin(r*9)+.004*Math.sin(r*4+1),o=I(-.118,-.156,t+a*.7),s=F(.088,.128,o)+.0035*Math.sin(r*18)*o;return Math.max(Math.abs(i-s)-.01,t- -.116,-.158+a-t)*.7},[-.14,-.172,-.14,.14,-.108,.14]),{col:Z(t.skin,0xfff4e0,.35),rough:.7,soft:.8},{cell:.005,shell:.009},q($.head));let l=(e,t,n)=>{let r=Math.atan2(e,n),i=Math.hypot(e,n+.006),a=.006*Math.sin(r*3+1)+.004*Math.sin(r*5),o=.212+a,s=t-.052-a*.6,c=Math.hypot(i/o,Math.max(0,s)/.142);return s>=0?(c-1)*.12:Math.max((i/o-1)*o,-s)},u=B((e,t,n)=>{let r=l(e,t,n),i=.052+.034*(1-(Math.hypot(e,n+.006)/.212)**2)-t;return Math.max(r,i*.9)-.0095},[-.24,.028,-.24,.24,.212,.24]),d=[];for(let e=0;e<15;e++){let t=e*2.39996,n=F(1.38,.24,((e+.6)/15)**.8),r=.01+.0125*Wr(e,8),i=Math.sin(t)*Math.cos(n)*.217,a=Math.cos(t)*Math.cos(n)*.217-.006,o=.055+Math.sin(n)*.149;d.push(G(R([i,o,a],[r*1.15,r*.62,r*1.15],[Math.cos(t)*(1.35-n)*.9,0,-Math.sin(t)*(1.35-n)*.9]),.003,(e,t,n)=>.0022*L(e*130,t*130,n*130)))}e.part(u,{col:0xb03424,rough:.34,soft:.45,mot:.1,grain:[0,0,8e-4,0],tint:(e,t,n,r,i,a,o)=>{let s=Math.hypot(e,n);Y(o,J(6951952),.55*I(.12,.215,s)*I(-.1,.4,i)),Y(o,J(0xd86038),.4*I(.12,0,s)),Y(o,J(0xe0c096),I(.053,.046,t+.002*L(e*50,0,n*50)))}},{cell:.0092},q($.head));let f=B((e,t,n)=>{let r=Math.atan2(e,n+.006),i=Math.hypot(e,n+.006),a=Math.abs((r/Br*52+400)%1-.5)/52*Br*i;return Math.max(a-.0022,.042+.034*(1-(i/.2)**2)-t,t-.075-.03*(1-(i/.2)**2),i-.198,.082-i)*.75},[-.2,.038,-.206,.2,.11,.194]);return e.part(f,{col:0xe8cfa8,rough:.8,soft:.6},{cell:.0062,dy:()=>1.6},q($.head),!1),e.part(H(...n===`none`?d:d.slice(5)),{col:0xf2e6cc,rough:.75,soft:.5},{cell:.0052},q($.head)),{spec:r,skull:V(.01,o,u),hair:null,face:o}}function ds(e,t,n){switch(t.species){case`elf`:return as(e,t,n);case`orc`:return os(e,t,n);case`goblin`:return ss(e,t,n);case`lizardfolk`:return cs(e,t,n);case`mushroom`:return us(e,t,n);default:return $o(e,t,n)}}let fs=e=>e===`none`||e===`mask`?`none`:e===`hood`?`hood`:`band`,ps=q($.head),ms=0xd9a93f,hs=(e,t={})=>{let n=J(X(e,.5)),r=J(Z(e,0xffe8c8,.16));return{col:e,rough:.88,fuzz:.6,grain:[5e-4,0,5e-4,0],uv:13,mot:.14,worn:.25,ao:1.1,...t,tint:(e,i,a,o,s,c,l)=>{Y(l,n,.35*I(.1,-.9,s)),Y(l,r,.45*I(.3,1,s)),t.tint?.(e,i,a,o,s,c,l)}}},gs=(e,t={})=>({col:e,rough:.36,metal:.78,grain:[0,0,4e-4,0],uv:7,mot:.1,worn:.8,ao:1.15,...t}),_s=(e,t={})=>({col:e,rough:.55,grain:[0,9e-4,4e-4,0],uv:14,mot:.18,worn:.6,ao:1.1,...t}),vs=e=>{let t=e>>16&255,n=e&255;return{col:e,rough:.45,metal:t>150&&t-n>60?.5:.05,grain:[6e-4,0,0,0],uv:20,worn:.35}};var ys=class{sp;p;m;rx;rz;top;constructor(e,t){this.sp=e;let n=e.band,r=n.y;if(e===Po.mushroom)for(r=.3;r>n.y&&t.f(n.rx*1.03,r,n.z)>.001;)r-=.0015;this.p=[0,r,n.z],this.m=Jr(n.tilt,0,0),this.rx=n.rx,this.rz=n.rz;let i=.36;for(;i>.02&&t.f(0,i,n.z)>.001;)i-=.002;this.top=Math.max(.012,i-r)}on(e){return pi(e,this.p,this.m)}crown(e,t,n=()=>[0,0]){let{rx:r,rz:i}=this,a=Math.min(r,i);return B((o,s,c)=>{let l=Vr(s,0,e),[u,d]=n(l),f=t(l);return Math.max((Math.hypot((o-u)/r,(c-d)/i)-f)*a*.86,s-e,-.012-s)},[-r*1.5,-.014,-i*1.9,r*1.5,e,i*1.5])}brim(e,t,n=.0046,r=()=>0){let{rx:i,rz:a}=this,o=Math.min(i,a);return B((s,c,l)=>{let u=Math.hypot(s/i,l/a),d=Math.atan2(s,l),f=e+r(d),p=Vr((u-1)/(f-1),0,1);return(Math.hypot(Math.max(0,(u-f)*o),Math.abs(c-t(p,d)))-n)*.82},[-i*(e+.12),-.07,-a*(e+.12),i*(e+.12),.07,a*(e+.12)])}ring(e,t,n){let{rx:r,rz:i}=this,a=Math.min(r,i);return B((o,s,c)=>Math.hypot((Math.hypot(o/r,c/i)-t)*a,s-e)-n,[-r*t-n,e-n,-i*t-n,r*t+n,e+n,i*t+n])}out(e){let t=this.m;return[t[0]*e[0]+t[1]*e[1]+t[2]*e[2]+this.p[0],t[3]*e[0]+t[4]*e[1]+t[5]*e[2]+this.p[1],t[6]*e[0]+t[7]*e[1]+t[8]*e[2]+this.p[2]]}in(e,t,n){let r=this.m,i=e-this.p[0],a=t-this.p[1],o=n-this.p[2];return[r[0]*i+r[3]*a+r[6]*o,r[1]*i+r[4]*a+r[7]*o,r[2]*i+r[5]*a+r[8]*o]}round(e,t=96){return{closed:!0,p:Array.from({length:t},(n,r)=>this.out(e(r/t*Br)))}}flop(e,t,n,r){let i=[0,1,2,3].map(i=>e.hang({at:this.out(this.at(i*Br/4,1.02,0)),to:this.out(this.at(i*Br/4,t,-.012)),on:$.head,sag:.05,hz:n*(1+.06*i),drag:.14,max:r}));return Ai(ps,...i.map((e,n)=>[e,(e,r,i)=>{let a=this.in(e,r,i),o=Math.hypot(a[0]/this.rx,a[2]/this.rz),s=Math.max(0,Math.cos(Math.atan2(a[0],a[2])-n*Br/4));return a[1]>.05?0:.95*Vr((o-1.08)/(t-1.08),0,1)**1.3*s*s}]))}at(e,t,n){return[Math.sin(e)*this.rx*t,n,Math.cos(e)*this.rz*t]}};let bs=(e,t,n,r=5)=>{let i=Math.abs((Math.atan2(e,t)/Br*r+100.5)%1-.5)*2;return Math.hypot(e,t)-n*F(.42,1,i**1.5)};function xs(e,t,n){let{rx:r,rz:i}=n,a=X(t.outfitColor,.75),o=Math.max(.15,n.top+.075),s=e=>{let t=e/o;return[.012*Math.sin(t*3.2),-.05*t*t]},c=n.crown(o,e=>{let t=e/o;return F(1.05,.33,t**.92)+.03*Math.sin(t*11)*t},s),l=s(o),u=z([[l[0],o-.03,l[1]+.01],[l[0]+.004,o+.045,l[1]-.026],[l[0]+.026,o+.082,l[1]-.075],[l[0]+.048,o+.066,l[1]-.12],[l[0]+.055,o+.036,l[1]-.138]],[r*.35,r*.25,r*.17,r*.1,.005],{n:22}),d=G(V(.03,c,u),.014,(e,t,n)=>{let r=Math.atan2(e,n);return I(.035,.075,t)*(.0055*Math.sin(t*78+1.9*Gr(r,1.3,t*9,2)+.8*Math.cos(r+2.6))+.0045*qr(Gr(r,1.8,t*13,5)))}),f=(e,t)=>-.001-.026*e*e*(.75+.25*Math.cos(2*t))+e*(.013*Math.sin(2*t+.9)+.006*Math.sin(5*t+2)),p=e=>.05*Math.sin(3*e+1),m=n.brim(2.02,f,.0058,p),h=V(.016,d,m),g=n.flop(e,2,2.3,.13),_=e.hang({at:n.out([l[0],o-.02,l[1]]),to:n.out([l[0]+.02,o+.078,l[1]-.066]),on:$.head,sag:.12,hz:1.9,drag:.16,max:.4}),v=e.hang({at:n.out([l[0]+.02,o+.078,l[1]-.066]),to:n.out([l[0]+.055,o+.036,l[1]-.138]),on:_,sag:.35,hz:1.6,drag:.15,max:.9}),y=Ai(g,[_,(e,t,r)=>{let i=n.in(e,t,r);return I(o-.055,o+.045,i[1])*(1-I(l[1]-.045,l[1]-.09,i[2])*I(o,o+.02,i[1]))}],[v,(e,t,r)=>{let i=n.in(e,t,r);return I(l[1]-.045,l[1]-.09,i[2])*I(o,o+.02,i[1])}]);e.part(n.on(h),hs(a),{cell:.0064,shell:.0116},y);let b=n.on(m),x=n.round(e=>n.at(e,2.02+p(e),f(1,e)),120),S=n.on(c);e.line(()=>_i([x],b,.0082,.0082,10,-.35),hs(t.trimColor,{fuzz:.2,rough:.5,worn:.2}),y),e.line(()=>Si([n.round(e=>{let t=F(1.05,.33,(.021/o)**.92),n=s(.021);return[Math.sin(e)*r*t+n[0],.021,Math.cos(e)*i*t+n[1]]})],S,.0135,.0062,{wave:(e,t)=>.18*I(.62,.8,Math.abs(t))}),vs(t.trimColor),ps);let C=[],w=e=>F(1.05,.33,(e/o)**.92)*r;[[-.55,.075,.016],[.95,.09,.012],[.1,.118,.0125],[2.3,.08,.016],[-1.7,.095,.014],[-2.7,.12,.011],[1.6,.13,.009]].forEach(([e,t,n],r)=>{let i=w(t);C.push(W(ui(d,.0034),B((a,o,c)=>{let l=Math.atan2(a-s(t)[0],c-s(t)[1])-e;l>Math.PI&&(l-=Br),l<-Math.PI&&(l+=Br);let u=l*i,d=o-t;return r===0?Math.max(Math.hypot(u,d)-n,n*.86-Math.hypot(u-n*.5,d-n*.2)):bs(u,d,n)},[-.2,t-n,-.25,.2,t+n,.2]),.001))}),e.part(n.on(H(...C)),vs(Z(t.trimColor,0xfff0c0,.25)),{cell:.0034},y,!1);let T=i*1.05+.007;e.part(n.on(H(B((e,t,n)=>{let r=Math.abs(e)-.0165,i=Math.abs(t-.021)-.015,a=Math.hypot(Math.max(r,0),Math.max(i,0))+Math.min(Math.max(r,i),0);return Math.hypot(a,n-T+0)-.0032},[-.022,0,T-.004,.022,.042,T+.004]),ni([-.016,.021,T],[.012,.021,T+.003],.0022))),gs(ms),{cell:.0032},ps,!1)}function Ss(e,t,n,r){let i=t.outfitColor,a=n.sp;if(t.species===`mushroom`){let n=[[0,.15,-.09],[0,.17,-.19],[0,.135,-.262],[0,.066,-.286]],r=V(.05,R([0,.052,-.005],[.24,.186,.24]),z(n,[.1,.06,.034,.013],{n:18})),a=G(r,.014,(e,t,n)=>{let r=Math.atan2(e,n);return Math.max(-.001,.0065*Math.sin(r*13+2*Gr(r,2,t*6,1))*I(.2,.06,t)+.005*qr(Gr(r,2,t*9,4)))}),o=e.hang({at:n[1],to:n[3],on:$.head,sag:.5,hz:1.7,drag:.18,max:.7,wall:{on:$.head,n:[0,0,-1],give:.012}}),s=Ai(ps,[o,(e,t,n)=>I(-.215,-.262,n)*I(.03,.06,t)]),c=B((e,t,n)=>{let r=Math.atan2(e,n);return(.072-.03*I(.4,-.9,Math.cos(r))+.008*Math.sin(r*9)-t)*.9},[-.3,0,-.32,.3,.3,.3]),l=U(W(a,c,.006),ui(r,-.024),.004);e.part(l,hs(i),{cell:.0086,shell:.023},s);let u=(e,t)=>{let n=Math.atan2(e,t);return .072-.03*I(.4,-.9,Math.cos(n))+.008*Math.sin(n*9)};e.line(()=>Si(gi(a,(e,t,n)=>u(e,n)+.0095-t,.012,.009,[-.32,0,-.34,.32,.13,.32]),a,.0105,.0046,{wave:(e,t)=>.2*I(.65,.82,Math.abs(t))}),vs(t.trimColor),s);return}let o=t.species===`lizardfolk`?1.06:a.band.rx/.106,s=a.band.z+.01,c=(e,t)=>(Math.hypot(e/(.089*o),(t+.008)/(.13*o))-1)*.086,l=[[0,.085*o,-.075+s],[0,.118*o,-.15+s],[0,.088*o,-.206+s],[0,.022*o,-.226+s]],u=V(.055,R([0,.016,-.026+s],[.143*o,.171*o,.159*o]),z(l,[.095*o,.06*o,.036*o,.014],{n:18}),R([0,-.198,-.024],[.164,.102,.136])),d=G(u,.016,(e,t,n)=>{let r=Math.atan2(e,n+.03);return Math.max(-.0015,.0068*Math.sin(t*62+2.4*Math.abs(r)+1.5*Gr(r,2,t*6,2))*I(-.06,-.13,t)+.0062*qr(Gr(r,1.8,t*7,9))+.004*Math.sin(Math.hypot(e,t)*120)*I(.02,.07,n)*I(-.12,0,t))}),f=B((e,t,n)=>Math.max(c(e,t),0-n),[-.12*o,-.17,0,.12*o,.15,.4]),p=(e,t)=>-.216-.046*Math.exp(-((e/.058)**2))*I(-.02,.06,t)+.0065*Math.sin(Math.atan2(e,t)*6),m=B((e,t,n)=>(p(e,n)-t)*.8,[-.3,-.3,-.3,.3,.4,.3]),h=W(U(U(d,W(ui(u,-.0205),si([0,-.135,0],[0,-1,0]),.01),.004),f,.009),m,.006),g=Ai((e,t,n,r)=>{let i=I(-.07,-.15,t),a=I(-.13,-.2,t);r.i=[$.head,$.neck,$.low,0],r.w=[1-i,i*(1-a),i*a,0]},[e.hang({at:l[1],to:l[3],on:$.head,sag:.5,hz:1.7,drag:.18,max:.7,wall:{on:$.head,n:[0,0,-1],give:.01}}),(e,t,n)=>I(-.152+s,-.205+s,n)*I(-.03,0,t)]);e.part(h,hs(i,{tint:(e,t,n,r,i,a,o)=>{u.f(e,t,n)<-.006&&Pi(o,.5)}}),{cell:.0078,shell:.0195},g),e.line(()=>Si(gi(d,(e,t)=>.0105-c(e,t),.0095,.008,[-.15*o,-.2,.012,.15*o,.17,.3]),d,.0086,.0046,{wave:(e,t)=>.2*I(.65,.82,Math.abs(t))}),vs(t.trimColor),g),e.line(()=>Si(gi(d,(e,t,n)=>p(e,n)+.0095-t,.0115,.009,[-.21,-.3,-.21,.21,-.15,.2]),d,.0084,.0042),vs(t.trimColor),g)}function Cs(e,t,n){let{rx:r,rz:i}=n,a=n.top+.018,o=9408920,s=G(W(R([0,-.004,0],[r+.013,a,i+.013]),si([0,-.016,0],[0,-1,0]),.003),.008,(e,t,n)=>.0055*Hr(e,.0065)+.0035*Hr(n,.0065)*I(.01,.03,t)+.0012*L(e*70,t*70,n*70));e.part(n.on(s),gs(o),{cell:.0062},ps);let c=W(ui(s,.0055),B((e,t)=>Math.abs(t+.003)-.0135,[-1,-.03,-1,1,.02,1]),.003);e.part(n.on(c),gs(Z(t.trimColor,ms,.35),{rough:.36}),{cell:.0056},ps);let l=[];for(let e=0;e<14;e++){let t=n.at((e+.5)/14*Br,1,0),r=Math.hypot(t[0],t[2]);l.push(ti([t[0]*(1+.0195/r),-.003,t[2]*(1+.0195/r)],.0048))}if(e.part(n.on(H(...l)),gs(o),{cell:.0038},ps,!1),t.species!==`lizardfolk`&&t.species!==`mushroom`){let r=i+(t.species===`goblin`?.03:.022);e.part(n.on(V(.004,ai([0,-.03,r-.004],[.0105,.034,.0036],.003,[.1,0,0]),R([0,-.058,r-.007],[.0135,.012,.0042]))),gs(o),{cell:.0045},ps)}let u=z([[r-.004,.028,-.006],[r+.045,.03,-.004],[r+.088,.062,.006],[r+.1,.118,.022],[r+.09,.158,.034]],[.029,.0285,.0225,.0125,.0018],{n:24});e.part(n.on(K(G(u,.004,(e,t)=>.0018*Math.sin((e*.9+t*1.5)*330)*I(r+.095,r+.06,e-t*.1)))),{col:0xe4d3ac,rough:.42,soft:.25,mot:.15,worn:.2,grain:[0,0,4e-4,0],uv:[30,6,30,6],tint:(e,t,n,i,a,o,s)=>{let c=I(r+0,r+.02,Math.abs(e));Y(s,J(4863008),.75*(1-c)),Y(s,J(3022870),.8*I(.16,.22,t))}},{cell:.0056},ps),e.part(n.on(K(V(.003,pi(oi([0,0,0],.0285,.0062),[r+.014,.028,-.006],Jr(0,0,Math.PI/2-.05)),pi(oi([0,0,0],.0295,.0045),[r+.026,.0285,-.006],Jr(0,0,Math.PI/2-.05))))),gs(Z(t.trimColor,ms,.35)),{cell:.0046},ps,!1)}function ws(e,t,n,r){let{rx:i,rz:a}=n,o=Math.min(i,a),s=1.05,c=e=>1-Math.abs((e/Br*8%1+1.5)%1-.5)*2,l=B((e,t,n)=>{let r=.02+.036*c(Math.atan2(e,n))**1.6,l=s+.14*Vr(t,0,.06)/.06;return Math.max((Math.abs(Math.hypot(e/i,n/a)-l)*o-.0042)*.9,(t-r)*.62,-.012-t)},[-i*1.3,-.014,-a*1.3,i*1.3,.062,a*1.3]),u=gs(ms,{rough:.24,worn:.55}),d=[],f=[],p=[],m=[];for(let e=0;e<8;e++){let t=e/8*Br,r=n.at(t,1.185,.062);d.push(ti(r,.0078),R(n.at(t,1.17,.052),[.005,.006,.005]));let i=n.at(t+Br/8/2,1.1,.006),a=e%2?.0068:.0092,o=n.at(t,1.102,.006);(e%2?f:p).push(ti(o,a)),m.push(pi(oi([0,0,0],a*1.05,.0022,[Math.PI/2,0,0]),n.at(t,1.095,.006),Jr(0,t,0))),m.push(ti(i,.0036))}e.part(n.on(H(l,n.ring(-.011,s,.0062),n.ring(.0195,1.095,.0034))),u,{cell:.0044,shell:.0084},ps),e.part(n.on(H(...d,...m)),u,{cell:.0036},ps,!1),e.part(n.on(H(...p)),{col:Z(t.trimColor,0xd01030,t.trimColor===0xc9a227?1:.35),rough:.06,emi:.35,soft:.8},{cell:.0034},ps,!1),e.part(n.on(H(...f)),{col:2121936,rough:.06,emi:.35,soft:.8},{cell:.0034},ps,!1);let h=W(ui(r.hair?V(.012,r.skull,W(r.hair,n.on(B((e,t,n)=>Math.max(.002-t,(Math.hypot(e/i,n/a)-1.02)*i),[-1,0,-1,1,1,1])),.003)):r.skull,.0065),n.on(B((e,t,n)=>Math.max(-.006-t,(Math.hypot(e/i,n/a)-1.03)*i*.9),[-i*1.1,-.02,-a*1.1,i*1.1,.25,a*1.1])),.003);e.part(V(.014,h,n.on(G(W(R([0,-.012,0],[+i,Math.max(.05,n.top+.022),+a]),si([0,-.01,0],[0,-1,0])),.006,(e,t,n)=>.0045*Math.cos(Math.atan2(e,n)*8)*I(.02,.08,Math.hypot(e,n))))),hs(6951974,{fuzz:1,grain:[0,0,4e-4,0]}),{cell:.0072},ps)}function Ts(e,t,n,r){let{rx:i,rz:a,sp:o}=n,s=3485740,c=o.eye,l=o.mouth,u=G(n.crown(n.top+.05,e=>1.06-.9*e**1.2+.05*I(n.top+.02,n.top+.05,e)*-1),.006,(e,t,r)=>.003*qr(Gr(Math.atan2(e,r),2,t*14,3))-.006*Hr(Math.hypot(e,r)-.03,.02)*I(n.top+.02,n.top+.05,t)),d=(e,t)=>.002-.012*e*e*Math.cos(2*t)-.01*e*e,f=n.brim(1.9,d,.0056),p=n.flop(e,1.9,3,.09);e.part(n.on(V(.01,u,f)),hs(s),{cell:.0068,shell:.0112},p);let m=n.on(f),h=n.on(u);e.line(()=>_i([n.round(e=>n.at(e,1.9,d(1,e)),110)],m,.0072,.0072,10,-.35),hs(X(s,1.25),{fuzz:.2}),p),e.line(()=>Si([n.round(e=>n.at(e,1.06-.9*.02**1.2,.02))],h,.0132,.0056,{wave:(e,t)=>.18*I(.62,.8,Math.abs(t))}),vs(t.trimColor),ps);let g=l.z-.012,_=g+.165,v=V(.028,ui(r.skull,.0075),R([0,-.012,.028],[.074,.075,.09])),y=(e,n)=>(Math.hypot(Math.max(0,c.z+.02-n)/(t.species===`lizardfolk`?.034:.052),(e+.022)/.088)-1)*.055,b=B((e,n,r)=>Math.max(y(n,r),t.species===`mushroom`?n-.03:-1),[-.13,-.13,c.z-.05,.13,.08,.4]),x=t.species===`orc`?1.46:1,S=z([[0,-.022,g-.05],[0,-.024,g+.02],[0,-.034,g+.075],[0,-.055,g+.13],[0,-.082,_]],[.052*x,.045*x,.032*(1+(x-1)*.6),.017,.0035],{n:24}),C=V(.024,W(v,b,.006),S),w=G(W(C,b,.004),.004,(e,t,n)=>-.0022*Hr(e,.0022)*I(g,g+.03,n)+.0016*L(e*60,t*60,n*30)),T=K(ni([c.x*1.02,c.y,c.z-.02],[c.x*1.16,c.y,c.z+.1],+c.r));e.part(U(w,T,.004),_s(8215100),{cell:.0054},ps),e.line(()=>_i(gi(C,(e,t,n)=>y(t,n)+.0016,.0075,.007,[-.13,-.13,c.z-.045,.13,t.species===`mushroom`?.03:.08,.3]),C,.0042,.0042,8,0),_s(5913896),ps);let E=((e,t)=>{let n=.3;for(;n>0&&w.f(e,t,n)>6e-4;)n-=Math.max(8e-4,w.f(e,t,n)*.7);return n})(c.x*1.05,c.y),D=pi(V(.002,oi([0,0,0],c.r*1.08,.0052,[Math.PI/2,0,0]),oi([0,0,.004],c.r*.98,.0032,[Math.PI/2,0,0])),[c.x*1.06,c.y,E+.001],Jr(0,c.yaw+.12,0));e.part(K(D),gs(0xb08a44),{cell:.0036},ps,!1);let O=[];for(let e=0;e<11;e++){let t=e/10,n=F(-0,-.05,t**1.6),r=F(g+.03,_-.045,t),i=F(.043,.02,t);O.push(ni([-.0068,n+i*.92-.024,r],[.0068,n+i*.92-.024,r+.003],.0017))}let ee=O.map(e=>e);if(e.part(H(...ee),{col:0xc8b48a,rough:.8},{cell:.003},ps,!1),t.species!==`elf`&&t.species!==`goblin`&&t.species!==`orc`){let n=r.hair?H(r.skull,r.hair):r.skull;e.line(()=>{let e=Array.from({length:60},(e,r)=>{let i=F(.98,Br-.98,r/59),a=t.species===`human`?.034*I(1.02,1.5,Math.min(i,Br-i)):0,o=.2;for(;;){let e=n.f(Math.sin(i)*o,-.012+a,Math.cos(i)*o);if(e<8e-4||o<.03)break;o-=Math.max(.001,e*.7)}return{g:i,q:o,y:-.012+a}});for(let t=0;t<8;t++){let t=e.map(e=>e.q);for(let n=1;n<59;n++)e[n].q=Math.max(t[n]-6e-4,(t[n-1]+2*t[n]+t[n+1])/4)}return _i([{closed:!1,c:[0,-.012,0],p:e.map(({g:e,q:t,y:n})=>[Math.sin(e)*t,n,Math.cos(e)*t])}],n,.0072,.0026,10,.4)},_s(3810840),ps)}}function Es(e,t,n){let r=n.spec,i=r.eye,a=r.band.rx/.106,o=r.mouth.y+.0165,s=t.species===`lizardfolk`,c=(e,t)=>{let n=Math.abs(e),r=.03*I(.045,.1,n);return Math.max((Math.hypot(n/(.107*a),(t-.008)/(.084*a))-1)*.082*a-r*I(0,.04,t)*.55,o+.02*I(.012,.06,n)-t)},l=V(.012,s?B((e,t,r)=>{let i=.0075,a=n.skull.f;return(a(e+i,t,r)+a(e-i,t,r)+a(e,t+i,r)+a(e,t-i,r)+a(e,t,r+i)+a(e,t,r-i)+a(e,t,r))/7-.0085},n.skull.b):ui(n.skull,.0058),R([0,.026,i.z-.06],[.07*a,.04,.073])),u=K(B((e,t,n)=>{let r=Math.cos(i.tilt+.1),a=Math.sin(i.tilt+.1),o=(e-+i.x)*r+(t-i.y)*a,c=-(e-i.x)*a+(t-i.y)*r,l=i.r*(s?1.12:1.06);return Math.max((Math.hypot(o/(l*1.12),c/(l*.82))-1)*l*.8,i.z-.03-n)},[0,i.y-.05,0,.12,i.y+.05,.4])),d=B((e,n,r)=>Math.max(c(e,n),(s?-.01:.024)-r,t.species===`mushroom`?n-.034:-1),[-.16,-.14,-.04,.16,.13,.4]),f=U(W(l,d,.004),u,.005);e.part(f,{col:0xf1e9dc,rough:.2,soft:.35,mot:.03,ao:1,tint:(e,t,n,r,a,o,s)=>{n>0&&t<i.y-i.r&&Y(s,J(0xc25a58),.32*Hr(Math.hypot(Math.abs(e)-i.x*1.25,t-i.y+.044),.02))}},{cell:.0042},ps);let p=(e,t)=>{let n=.3;for(;n>0&&l.f(e,t,n)>6e-4;)n-=Math.max(8e-4,l.f(e,t,n)*.7);return[e,t,n]},m=vs(t.trimColor),h=e=>c(e[0],e[1])<-.0035&&e[2]>(s?-.008:.026)&&(t.species!==`mushroom`||e[1]<.03);e.line(()=>_i(gi(l,(e,t)=>c(e,t)+.002,.0062,.006,[-.15,-.12,s?-.01:.024,.15,t.species===`mushroom`?.032:.13,.3]),l,.0029,.0029,8,.1),m,ps),e.line(()=>{let e=i.r*1.36,t=Math.min(e*1.1,i.x-.0105),n={closed:!0,p:Array.from({length:44},(n,r)=>{let a=r/44*Br,o=Math.cos(a);return p(i.x+o*(o>0?e*1.12:t),i.y+Math.sin(a)*e*.86)})},r=.0105*a,o={closed:!1,p:Array.from({length:30},(e,t)=>{let n=t/29,a=-.6+n*5.2,o=r*(1-.62*n);return p(i.x*1.22+Math.cos(a)*o,i.y+i.r*1.36*.86+r*1.25+Math.sin(a)*o)})};return ki(_i([...Ei([n],e=>h(e)&&e[0]>.006),...Ei([o],h)],l,.0017,.0015,7,.15))},m,ps);let g=p(0,i.y+.034);e.part(pi(oi([0,0,0],.0078,.0015,[Math.PI/2,0,0]),[g[0],g[1],g[2]+6e-4],[1,0,0,0,1.32,0,0,0,1]),m,{cell:.0024},ps,!1),e.part(R(g,[.0062,.0092,.0048]),{col:0x9a1c34,rough:.05,emi:.35,soft:.8},{cell:.0024},ps,!1)}function Ds(e,t,n,r){let i=r.hair?H(r.skull,r.hair):r.skull,a=Array.from({length:72},(e,t)=>{let r=t/72*Br,a=1.35;for(;a>.7;){let e=n.out(n.at(r,a,0)),t=i.f(e[0],e[1],e[2]);if(t<.0045)break;a-=Math.max(.003,t*6)}return a});for(let e=0;e<5;e++){let e=a.slice();for(let t=0;t<72;t++)a[t]=Math.max(e[t]-.004,(e[(t+72-1)%72]+2*e[t]+e[(t+1)%72])/4)}let o=e=>{let t=(e/Br%1+1)%1*72,n=Math.floor(t);return F(a[n%72],a[(n+1)%72],t-n)},s=[];for(let e=0;e<3;e++){let t=[];for(let r=0;r<=90;r++){let i=r/90*Br,a=i*7+e*Br/3,s=n.at(i,o(i),0),c=Math.hypot(s[0],s[2]);t.push([s[0]*(1+Math.cos(a)*.0064/c),-.002+Math.sin(a)*.0066,s[2]*(1+Math.cos(a)*.0064/c)])}s.push(z(t,.0047,{n:92}))}e.part(n.on(H(...s)),{col:5925684,rough:.8,mot:.25,tint:(e,t,n,r,i,a,o)=>Y(o,J(5914662),.6*I(0,.5,L(e*30,4,n*30)))},{cell:.0042},ps);let c=[],l=[0xff9ac0,0xfff0a0,t.trimColor,0xffffff,0xd08aff],u=l.map(()=>[]),d=[],f=.0062/n.rx;for(let e=0;e<22;e++){let t=(e+.5)/22*Br,r=n.at(t,o(t)+f,.003+.008*(Wr(e,3)-.3)),i=.55*(Wr(e,5)-.3),a=Xr(Jr(0,t+(Wr(e,7)-.5)*2.1,0),Jr(-i,0,0));c.push(pi(G(R([0,0,.0125],[.0078,.0029,.0175]),.002,e=>-.0012*Hr(e,.0016)),r,a))}e.part(n.on(H(...c)),{col:5212732,rough:.6,soft:.5,mot:.2,tint:(e,t,n,r,i,a,o)=>{Y(o,J(0xa8c860),.35*I(.2,1,i))}},{cell:.0033},ps,!1);for(let e=0;e<9;e++){let t=e/9*Br,r=e%2?.85:1.15,i=n.at(t,o(t)+f*1.5,.006+e%3*.003),a=Xr(Jr(0,t,0),Jr(-.42+.25*(Wr(e,9)-.5),0,Wr(e,8)*3)),s=e%3==1?7:5,c=[],p=.0165*r;for(let e=0;e<s;e++){let t=e/s*Br;c.push(pi(R([0,p*.62,.0018],[p*(s===5?.46:.33),p*.6,.0029],[.34,0,0]),[0,0,0],Jr(0,0,t)))}u[e%l.length].push(pi(V(.0015,...c),i,a)),d.push(pi(R([0,0,.0035],[p*.3,p*.3,p*.26]),i,a))}u.forEach((t,r)=>{t.length&&e.part(n.on(H(...t)),{col:l[r],rough:.55,soft:.8,ao:1.2,mot:.05},{cell:.0029},ps,!1)}),e.part(n.on(H(...d)),{col:0xe8b030,rough:.8,grain:[0,0,.002,0],uv:40},{cell:.003},ps,!1)}function Os(e,t,n){let r=new ys(Po[t.species],n.skull);switch(t.hat){case`wizard`:return xs(e,t,r);case`hood`:return Ss(e,t,r,n);case`horned`:return Cs(e,t,r);case`crown`:return ws(e,t,r,n);case`plague`:return Ts(e,t,r,n);case`mask`:return Es(e,t,n);case`flowers`:return Ds(e,t,r,n);default:return}}let ks={seat:1.75,own:1.15,pet:1.5};function As(e){let t=e.getAttribute(`position`),n=e.getAttribute(`skinIndex`),r=e.getAttribute(`skinWeight`),i=[],a={i:[0,0,0,0],w:[0,0,0,0]};for(let e=0;e<t.count;e++){let o=ea(t.getY(e));if(o<=0)continue;let s=0;i.length=0;for(let t=0;t<4;t++){let a=r.getComponent(e,t),o=n.getComponent(e,t);a<=0||(o===Q.body?s+=a:i.push([o,a]))}s&&(i.push([Q.chest,s*o]),o<1&&i.push([Q.body,s*(1-o)]),ji(i,a),n.setXYZW(e,...a.i),r.setXYZW(e,...a.w))}}let js=e=>{let t=e.bake();return{mesh:t,shade:Gi(t),loose:e.loose}},Ms={body({look:e,detail:t}){let n=new Ki(t,`body:${e.outfit}:${e.species}${e.hat===`hood`?`|hood`:``}`,Q.count),r=mo(n,e,aa,!1),i=js(n);return As(Ui(i.mesh)),{...i,frame:r}},own({look:e}){let t=new Ki(ks.own,`own:${e.outfit}:${e.species}`,Q.count),n=mo(t,e,oa,!0);return{...js(t),frame:n}},head({look:e,detail:t}){let n=new Ki(t,`head:${e.species}:${e.hat}${e.face?`|photo`:``}${ls(e)?`|scarf`:``}`,16),r=ds(n,e,fs(e.hat));return Os(n,e,r),{...js(n),mask:e.face?Jo(r):null}},pet:({pet:e,detail:t})=>Hi(()=>Eo(e,t)),mug:({color:e})=>Hi(()=>No(e,e&15))};async function Ns(e,t){return await Bi,Ms[e](t)}let Ps=self;function Fs(e,t){if(ArrayBuffer.isView(e))t.add(e.buffer);else if(e&&typeof e==`object`)for(let n of Object.values(e))Fs(n,t);return t}self.onmessage=e=>{let{id:t,k:n,o:r}=e.data;Ns(n,r).then(e=>Ps.postMessage({id:t,r:e},[...Fs(e,/* @__PURE__ */ new Set)]),e=>Ps.postMessage({id:t,err:String(e)}))}})();
//# sourceMappingURL=sculptor-Bc0_Bb1S.js.map