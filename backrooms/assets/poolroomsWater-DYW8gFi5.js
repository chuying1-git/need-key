import{U as t}from"./three.module-BgQLtEbt.js";import{dP as a,cT as o,ab as r,ax as n,e_ as l}from"./adventure-F4I53fbL.js";function c(i,e){return new a({transparent:!0,depthWrite:!1,side:n,clipping:!0,fog:!0,uniforms:{...l.clone(t.fog),time:{value:0},phase:{value:0},viscosity:{value:0},brightness:{value:1},tint:{value:new r(i)},well:{value:e??new o},wellStrength:{value:e?1:0}},vertexShader:`
      varying vec3 wp;
      uniform float time,viscosity;
      #include <clipping_planes_pars_vertex>
      #include <fog_pars_vertex>
      void main() {
        vec3 p=position;
        float speed=mix(1.,.27,viscosity);
        p.z+=(sin(p.x*1.7+time*.45*speed)+cos(p.y*1.3-time*.36*speed))*.012;
        vec4 world=modelMatrix*vec4(p,1.);
        wp=world.xyz;
        vec4 mvPosition=viewMatrix*world;
        gl_Position=projectionMatrix*mvPosition;
        #include <clipping_planes_vertex>
        #include <fog_vertex>
      }
    `,fragmentShader:`
      varying vec3 wp;
      uniform float time,phase,brightness,wellStrength,viscosity;
      uniform vec3 tint;
      uniform vec4 well;
      #include <clipping_planes_pars_fragment>
      #include <fog_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        vec2 p=wp.xz;
        float clock=time*mix(1.,.24,viscosity);
        float a=sin(p.x*1.01+p.y*.32+2.1*sin(p.y*.34+clock*.22));
        float b=cos(p.y*1.13-p.x*.17-clock*.25+1.8*sin(p.x*.29+p.y*.11));
        float lines=pow(clamp(.49+.28*a+.25*b,0.,1.),6.)*.25;
        float sheen=pow(max(0.,cos(p.y*.12-p.x*.095+(a+b)*.2+clock*.11)),13.);
        vec3 eye=normalize(cameraPosition-wp);
        float grazing=pow(1.-abs(eye.y),3.);
        vec2 fromEdge=min(p-well.xy,well.zw-p);
        float deep=wellStrength*smoothstep(-.28,1.75,min(fromEdge.x,fromEdge.y));
        vec3 water=tint*(.62+(a+b)*.052+lines)+sheen*tint*.18;
        water=mix(water,tint*vec3(.27,.49,.54)+vec3(.011,.028,.029),deep*.69);
        water+=grazing*vec3(.033,.053,.052);
        vec3 redWater=vec3(.096,.0024,.0068)*(.58+lines*.9+sheen*.38+grazing*.75);
        water=mix(water,redWater,phase);
        gl_FragColor=vec4(water*brightness,.55+deep*.10+grazing*.09+viscosity*.12);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }
    `})}export{c};
