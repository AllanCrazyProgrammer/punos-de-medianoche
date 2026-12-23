// Escultura por campos de distancia, ruido 3D, rasterizado UV y utilidades de horneado.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <omp.h>
typedef float f32;
static inline f32 mn(f32 a,f32 b){return a<b?a:b;} static inline f32 mx(f32 a,f32 b){return a>b?a:b;}
static inline f32 cl(f32 x,f32 a,f32 b){return x<a?a:(x>b?b:x);}
/* ---------- ruido ---------- */
static inline uint32_t h3(int x,int y,int z,uint32_t s){uint32_t h=s*0x9E3779B1u; h^=(uint32_t)x*0x85EBCA77u; h=(h<<13)|(h>>19); h*=0xC2B2AE3Du; h^=(uint32_t)y*0x27D4EB2Fu; h=(h<<13)|(h>>19); h*=0x165667B1u; h^=(uint32_t)z*0x9E3779B1u; h^=h>>15; h*=0x85EBCA77u; h^=h>>13; h*=0xC2B2AE3Du; h^=h>>16; return h;}
static const f32 G3[16][3]={{1,1,0},{-1,1,0},{1,-1,0},{-1,-1,0},{1,0,1},{-1,0,1},{1,0,-1},{-1,0,-1},{0,1,1},{0,-1,1},{0,1,-1},{0,-1,-1},{1,1,0},{-1,1,0},{0,-1,1},{0,-1,-1}};
static inline f32 gr(uint32_t h,f32 x,f32 y,f32 z){const f32*g=G3[h&15];return g[0]*x+g[1]*y+g[2]*z;}
static inline f32 fade(f32 t){return t*t*t*(t*(t*6-15)+10);} static inline f32 lp(f32 a,f32 b,f32 t){return a+(b-a)*t;}
static f32 perlin(f32 x,f32 y,f32 z,uint32_t s){int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z);x-=X;y-=Y;z-=Z;f32 u=fade(x),v=fade(y),w=fade(z);
 return lp(lp(lp(gr(h3(X,Y,Z,s),x,y,z),gr(h3(X+1,Y,Z,s),x-1,y,z),u),lp(gr(h3(X,Y+1,Z,s),x,y-1,z),gr(h3(X+1,Y+1,Z,s),x-1,y-1,z),u),v),
           lp(lp(gr(h3(X,Y,Z+1,s),x,y,z-1),gr(h3(X+1,Y,Z+1,s),x-1,y,z-1),u),lp(gr(h3(X,Y+1,Z+1,s),x,y-1,z-1),gr(h3(X+1,Y+1,Z+1,s),x-1,y-1,z-1),u),v),w);}
// mode 0 fbm, 1 ridged, 2 turbulencia
void noise3(const f32*P,long n,f32 fx,f32 fy,f32 fz,int oct,f32 gain,int seed,int mode,f32*out){
#pragma omp parallel for schedule(static,4096)
 for(long i=0;i<n;i++){f32 x=P[3*i]*fx+seed*7.13f,y=P[3*i+1]*fy+seed*3.77f,z=P[3*i+2]*fz-seed*5.31f,a=1,s=0,t=0;
  for(int o=0;o<oct;o++){f32 v=perlin(x,y,z,seed+o*31); if(mode==1){v=1-fabsf(v)*1.6f;v=v*v;} else if(mode==2)v=fabsf(v); s+=a*v;t+=a;a*=gain;x=x*2.03f+1.7f;y=y*2.03f-3.1f;z=z*2.03f+0.9f;} out[i]=s/t;}}
// worley: out f1,f2,id
void worley3(const f32*P,long n,f32 fx,f32 fy,f32 fz,int seed,f32 jit,f32*o1,f32*o2,f32*oid){
#pragma omp parallel for schedule(static,4096)
 for(long i=0;i<n;i++){f32 x=P[3*i]*fx,y=P[3*i+1]*fy,z=P[3*i+2]*fz;int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z);f32 a=9,b=9;uint32_t id=0;
  for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int q=-1;q<=1;q++){uint32_t h=h3(X+q,Y+j,Z+k,seed);f32 dx=X+q+.5f+jit*(((h&1023)/1023.f)-.5f)-x,dy=Y+j+.5f+jit*((((h>>10)&1023)/1023.f)-.5f)-y,dz=Z+k+.5f+jit*((((h>>20)&1023)/1023.f)-.5f)-z;f32 d=dx*dx+dy*dy+dz*dz;if(d<a){b=a;a=d;id=h;}else if(d<b)b=d;}
  o1[i]=sqrtf(a);o2[i]=sqrtf(b);oid[i]=((id*2654435761u)>>8&0xffff)/65535.f;}}
/* ---------- SDF ---------- */
// registro de 26 floats: type,op,k,round, a[3], b[3], r1,r2,ext, R[9], pad..
#define NF 26
static inline f32 sminf(f32 a,f32 b,f32 k){if(k<=0)return mn(a,b);f32 h=mx(k-fabsf(a-b),0)/k;return mn(a,b)-h*h*h*k*(1.f/6.f);}
static inline f32 prim(const f32*p,f32 x,f32 y,f32 z){int t=(int)p[0];const f32*a=p+4,*b=p+7,*R=p+13;
 if(t==1){ // cono redondeado a->b r1->r2
  f32 bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],r1=p[10],r2=p[11];f32 l2=bx*bx+by*by+bz*bz,rr=r1-r2,a2=l2-rr*rr;if(l2<1e-9f)return sqrtf((x-a[0])*(x-a[0])+(y-a[1])*(y-a[1])+(z-a[2])*(z-a[2]))-mx(r1,r2);f32 il2=1/l2;
  f32 px=x-a[0],py=y-a[1],pz=z-a[2];f32 yy=px*bx+py*by+pz*bz,zz=yy-l2;f32 cx=px*l2-bx*yy,cy=py*l2-by*yy,cz=pz*l2-bz*yy;f32 x2=cx*cx+cy*cy+cz*cz;f32 y2=yy*yy*l2,z2=zz*zz*l2;
  f32 k=(rr>0?1.f:(rr<0?-1.f:0.f))*rr*rr*x2; if((zz>0?1.f:-1.f)*a2*z2>k)return sqrtf(x2+z2)*il2-r2; if((yy>0?1.f:-1.f)*a2*y2<k)return sqrtf(x2+y2)*il2-r1; return (sqrtf(x2*a2*il2)+yy*rr)*il2-r1;}
 f32 dx=x-a[0],dy=y-a[1],dz=z-a[2];f32 X=R[0]*dx+R[1]*dy+R[2]*dz,Y=R[3]*dx+R[4]*dy+R[5]*dz,Z=R[6]*dx+R[7]*dy+R[8]*dz;
 if(t==0){f32 k0=sqrtf(X*X/(b[0]*b[0])+Y*Y/(b[1]*b[1])+Z*Z/(b[2]*b[2]));f32 k1=sqrtf(X*X/(b[0]*b[0]*b[0]*b[0])+Y*Y/(b[1]*b[1]*b[1]*b[1])+Z*Z/(b[2]*b[2]*b[2]*b[2]));if(k1<1e-6f)return -mn(b[0],mn(b[1],b[2]));return k0*(k0-1)/k1;}
 if(t==2){f32 r=p[3];f32 qx=fabsf(X)-b[0]+r,qy=fabsf(Y)-b[1]+r,qz=fabsf(Z)-b[2]+r;f32 ox=mx(qx,0),oy=mx(qy,0),oz=mx(qz,0);return sqrtf(ox*ox+oy*oy+oz*oz)+mn(mx(qx,mx(qy,qz)),0)-r;}
 if(t==3){f32 q=sqrtf(X*X+Z*Z)-b[0];return sqrtf(q*q+Y*Y)-b[1];}
 if(t==4){return X*b[0]+Y*b[1]+Z*b[2]-p[10];}
 if(t==5){ // cilindro redondeado eje Y: b0 radio b1 media altura
  f32 r=p[3];f32 q=sqrtf(X*X+Z*Z)-b[0]+r,w=fabsf(Y)-b[1]+r;return mn(mx(q,w),0)+sqrtf(mx(q,0)*mx(q,0)+mx(w,0)*mx(w,0))-r;}
 return 1e9f;}
static f32 evalp(const f32*pr,int np,f32 x,f32 y,f32 z){f32 st[8];int sp=0;f32 d=1e6f;
 for(int i=0;i<np;i++){const f32*p=pr+i*NF;int op=(int)p[1];f32 k=p[2];
  if(op>=10){if(op==10){st[sp++]=d;d=1e6f;}else{f32 g=d;d=st[--sp];if(op==11)d=sminf(d,g,k);else if(op==12)d=-sminf(-d,g,k);else if(op==13)d=-sminf(-d,-g,k);}continue;}
  f32 v=prim(p,x,y,z);
  if(op==0)d=sminf(d,v,k);else if(op==1)d=-sminf(-d,v,k);else if(op==2)d=-sminf(-d,-v,k);
  else if(op==3){/*pintar relieve: suma suave*/ f32 w=cl(1-(v/k),0,1);w=w*w*(3-2*w);d-=w*p[11];}
 }return d;}
void sdf_points(const f32*pr,int np,const f32*P,long n,f32*out){
#pragma omp parallel for schedule(static,2048)
 for(long i=0;i<n;i++)out[i]=evalp(pr,np,P[3*i],P[3*i+1],P[3*i+2]);}
void sdf_grid(const f32*pr,int np,const f32*o,f32 h,int nx,int ny,int nz,f32*out){ // out[x][y][z]; malla gruesa para saltar vacio
 int B=8;
#pragma omp parallel for collapse(2) schedule(dynamic,2)
 for(int bx=0;bx<nx;bx+=B)for(int by=0;by<ny;by+=B)for(int bz=0;bz<nz;bz+=B){
  int ex=bx+B<nx?bx+B:nx,ey=by+B<ny?by+B:ny,ez=bz+B<nz?bz+B:nz;f32 c=evalp(pr,np,o[0]+h*(bx+.5f*(B-1)),o[1]+h*(by+.5f*(B-1)),o[2]+h*(bz+.5f*(B-1)));
  f32 R=h*B*0.87f*1.9f; int skip=fabsf(c)>R*1.6f;
  for(int i=bx;i<ex;i++)for(int j=by;j<ey;j++)for(int k=bz;k<ez;k++){long q=((long)i*ny+j)*nz+k;out[q]=skip?c:evalp(pr,np,o[0]+h*i,o[1]+h*j,o[2]+h*k);}}}
void sdf_grad(const f32*pr,int np,const f32*P,long n,f32 e,f32*out){
#pragma omp parallel for schedule(static,1024)
 for(long i=0;i<n;i++){f32 x=P[3*i],y=P[3*i+1],z=P[3*i+2];f32 a=evalp(pr,np,x+e,y-e,z-e),b=evalp(pr,np,x-e,y-e,z+e),c=evalp(pr,np,x-e,y+e,z-e),d=evalp(pr,np,x+e,y+e,z+e);
  f32 gx=a-b-c+d,gy=-a-b+c+d,gz=-a+b-c+d,l=sqrtf(gx*gx+gy*gy+gz*gz)+1e-12f;out[3*i]=gx/l;out[3*i+1]=gy/l;out[3*i+2]=gz/l;}}
/* ---------- rasterizado UV ---------- */
// uv [nf*3*2] en 0..1 ; salida fid[H*W] (-1 vacio), bar[H*W*3]
void raster_uv(const f32*uv,int nf,int W,int H,int*fid,f32*bar,f32 pad){
 for(long i=0;i<(long)W*H;i++)fid[i]=-1;
 f32*best=(f32*)malloc(sizeof(f32)*W*H);for(long i=0;i<(long)W*H;i++)best[i]=1e9f;
 for(int f=0;f<nf;f++){const f32*q=uv+6*f;f32 x0=q[0]*W,y0=(1-q[1])*H,x1=q[2]*W,y1=(1-q[3])*H,x2=q[4]*W,y2=(1-q[5])*H;f32 ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabsf(ar)<1e-9f)continue;
  int ax=(int)floorf(mn(x0,mn(x1,x2))-pad),bx=(int)ceilf(mx(x0,mx(x1,x2))+pad),ay=(int)floorf(mn(y0,mn(y1,y2))-pad),by=(int)ceilf(mx(y0,mx(y1,y2))+pad);ax=ax<0?0:ax;ay=ay<0?0:ay;bx=bx>W-1?W-1:bx;by=by>H-1?H-1:by;
  f32 l0=sqrtf((x2-x1)*(x2-x1)+(y2-y1)*(y2-y1)),l1=sqrtf((x0-x2)*(x0-x2)+(y0-y2)*(y0-y2)),l2=sqrtf((x1-x0)*(x1-x0)+(y1-y0)*(y1-y0));
  for(int y=ay;y<=by;y++)for(int x=ax;x<=bx;x++){f32 px=x+.5f,py=y+.5f;f32 w1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/ar,w2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/ar,w0=1-w1-w2;
   f32 A=fabsf(ar);f32 e0=-w0*A/(l0+1e-6f),e1=-w1*A/(l1+1e-6f),e2=-w2*A/(l2+1e-6f);f32 e=mx(e0,mx(e1,e2));if(e>pad)continue;long i=(long)y*W+x;f32 s=e<0?0:e;if(s<best[i]){best[i]=s;fid[i]=f;bar[3*i]=w0;bar[3*i+1]=w1;bar[3*i+2]=w2;}}}
 free(best);}
// distancia a polilineas 3D: segs [m*8]: a,b,t0,t1 -> d, t, id
void segdist(const f32*P,long n,const f32*S,int m,f32 maxd,f32*od,f32*ot,int*oi){
#pragma omp parallel for schedule(dynamic,2048)
 for(long i=0;i<n;i++){f32 b=maxd*maxd;f32 bt=0;int bi=-1;f32 x=P[3*i],y=P[3*i+1],z=P[3*i+2];
  for(int j=0;j<m;j++){const f32*s=S+8*j;f32 dx=s[3]-s[0],dy=s[4]-s[1],dz=s[5]-s[2],px=x-s[0],py=y-s[1],pz=z-s[2];f32 L=dx*dx+dy*dy+dz*dz+1e-12f,t=cl((px*dx+py*dy+pz*dz)/L,0,1);f32 ex=px-t*dx,ey=py-t*dy,ez=pz-t*dz,d=ex*ex+ey*ey+ez*ez;if(d<b){b=d;bt=s[6]+(s[7]-s[6])*t;bi=j;}}
  od[i]=sqrtf(b);ot[i]=bt;oi[i]=bi;}}
// rellenar huecos por dilatacion iterada (uint8, ch canales), mask 1=valido
void dilate8(uint8_t*im,uint8_t*mask,int W,int H,int ch,int it){
 uint8_t*m2=(uint8_t*)malloc((long)W*H);
 for(int t=0;t<it;t++){memcpy(m2,mask,(long)W*H);long filled=0;
 #pragma omp parallel for reduction(+:filled)
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){long i=(long)y*W+x;if(mask[i])continue;int s[4]={0,0,0,0},c=0;for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){int X=x+k,Y=y+j;if(X<0||Y<0||X>=W||Y>=H)continue;long q=(long)Y*W+X;if(!mask[q])continue;c++;for(int h=0;h<ch;h++)s[h]+=im[q*ch+h];}
   if(c){for(int h=0;h<ch;h++)im[i*ch+h]=(uint8_t)((s[h]+c/2)/c);m2[i]=1;filled++;}}
  memcpy(mask,m2,(long)W*H);if(!filled)break;}
 free(m2);}
