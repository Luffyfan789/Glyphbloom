import { stemEnd } from './collection.js';
import { randomStream } from '../specimen.js';
import { add, blend, curve, TAU } from './forms.js';

// A branch list is shared by the WebGL sculptor and the ink illustration.
// Keep the random stream independent of tessellation and drawing order.
export function botanicalPlan(specimen) {
  const random=randomStream(specimen.seed ^ 0x666c6f72);
  const vary=x=>(random()-.5)*x;
  const {sin,cos}=Math;
  const green=['#477047','#71975c','#526743','#549266'];
  const jade=['#448075','#94af8c','#527b73','#63a599'];
  const wine=['#802c48','#943c4b','#863a57','#593046'];
  const honey=['#ecc66d','#bc8142','#ffe4a4','#dcac59'];
  const pick=colors=>colors[Math.floor(random()*colors.length)];
  const stemColor=specimen.variety==='blossom' ? '#684334' : '#5e7d53';
  const cut=stemEnd(specimen.variety);
  const stems=[], blades=[], heads=[];
  const points=(path,r,tint=stemColor)=>{
    stems.push({path,r,tint});
    return t=>curve(...path,t);
  };
  const move=(x,y,z)=>[x+vary(.045),y+vary(.055),z+vary(.045)];
  function stem(end,r=.014,bend=0,tint=stemColor) {
    const [x,y,z]=end;
    return points([[vary(.247),cut+vary(.133),vary(.21)],
      [-x*.235,-.88,0],[x*.48+bend+vary(.13),y*.82-.115,z*.56],end],r,tint);
  }
  function twig(start,end,bend,r=.006,tint=stemColor) {
    return points([start,add(blend(start,end,.33),bend),
      add(blend(start,end,.67),bend),end],r,tint);
  }
  function blade(type,p,dir,width,tint) {
    blades.push({type,p,dir,width,tint,salt:random()*TAU});
  }
  function head(type,p,r,tint,tilt=0) {
    heads.push({type,p,r,tint,tilt,salt:random()*TAU});
  }
  function flower(type,x,y,z,r,tint,tilt=0) {
    const p=move(x,y,z);
    stem(p,.015+Math.min(.009,r*.025),vary(.34));
    head(type,p,r*(1+vary(.085)),tint,tilt+vary(.18));
  }

  // A right and a left leaflet alternate along each bowed stem.
  function spray(x,y,z,pigments=green,type='point',size=.3) {
    const tip=move(x,y,z), branch=stem(tip,.014,vary(.27));
    const count=type==='fern' ? 11 : 5;
    const aspect=({ivy:.55,point:.31,fern:.165,oak:.365,coin:.48})[type];
    for(let i=0;i<=count;i++) {
      const f=i/count, base=branch(.53+.432*f), s=(i%2 ? -1 : 1)*Math.sign(x);
      const len=size*(1-.36*f+vary(.18));
      const dir=i===count ? [x*.055,len*.69,.036]
        : [(x*.41+.85*s)*len,(.74+vary(.85))*len,vary(.136)];
      blade(type,base,dir,len*aspect,pick(pigments));
    }
  }
  function lance(x,y,z,width,pigments=green,type='sword') {
    const foot=[x*.29,-.014,z*.53];
    stem(foot,.014);
    blade(type,foot,[.71*x+vary(.072),y+vary(.071),.47*z],width,pick(pigments));
  }
  function cluster(type,x,y,z,size,tint) {
    const path=stem(move(x,y,z),.013,.18*Math.sign(x));
    const n=type==='star' ? 7 : 5;
    for (let i=0;i<n;i++) {
      const f=i/(n-1), p=path(.667+f*.332);
      const a=i%2 ? 1 : -1;
      const tip=add(p,[.17*a*(1-f*.59),.095+vary(.072),.059+vary(.058)]);
      twig(p,tip,[.033*a,.016,.017]);
      head(type,tip,size*(1-.41*f+vary(.19)),tint,vary(.97));
    }
  }
  function grain(x,y,z,kind,bend) {
    const tint=kind==='wheat' ? '#d1aa6b' : '#91a86d';
    const tip=move(x,y,z), stalk=stem(tip,.009,bend,tint);
    const n=kind==='oat' ? 5 : 9;
    for (let i=0;i<n;i++) {
      const f=i/(n-1), p=stalk(.734+.265*f);
      const s=i%2 ? -1 : 1, a=(kind==='oat' ? 1.9 : .52)*s + x*.38;
      const r=(1-.31*f)*(.142+vary(.03));
      if(kind==='lavender') {
        for(let j=0;j<3;j++) {
          const rad=TAU*j/3+f*5.6, q=add(p,[cos(rad),0,sin(rad)],r*.36);
          head('grain',q,r*.48,pick(['#9575c9','#dbc0fc','#b9b2fb']),a*.35);
        }
      } else {
        const q=add(p,[sin(a)*.067,.033+cos(a)*.055,vary(.041)]);
        twig(p,q,[0,.008,0],.0035,tint);
        head('grain',q,r,pick(honey),a);
        if (kind==='wheat') {
          const end=add(q,[sin(a*.6)*.092,.14,vary(.045)]);
          twig(q,end,[0,0,0],.0026,'#ffe1a2');
        }
      }
    }
  }

  function cherries(x,y,z,lean) {
    const path=stem(move(x,y,z),.028,lean);
    for(let i=0;i<5;i++) {
      const f=i/4, sign=i%2 ? 1 : -1;
      const node=path(.63+.362*f);
      const end=add(node,[sign*(.27-.115*f),.144+vary(.105),vary(.17)]);
      const branch=twig(node,end,[sign*.048,-.066,.018],.0094);
      const mid=branch(.57);
      const bud=add(mid,[.078*sign,-.119,.043]);
      twig(mid,bud,[0,0,.017],.004);
      blade('point',mid,[.126*sign,.154,.025],.051,pick(green));
      head('cherry',end,.118-.034*f,pick(['#ffb3c7','#ffe5de','#ffd4da']),vary(1.8));
      head(i%2 ? 'bud' : 'cherry',bud,.061,'#ff95aa',.37*sign);
      head('cherry',mid,.076,'#fff1de',f);
    }
  }

  switch (specimen.variety) {
    case 'rose':
      for (const [x,y,z] of [[-1.03,1.4,-.28],[-.79,1.64,-.24],[-.54,1.82,-.28],
        [.66,1.89,-.22],[1,1.43,-.29],[1.184,1.05,-.14],[-1,.89,.08],[.814,.76,.14]])
        spray(x,y,z,green,'ivy',.323);
      for (const [x,y,z,r,c] of [[-.889,1.287,.083,.291,'#fcbea4'],[-.738,.753,.416,.336,'#f29191'],
        [-.341,.517,.517,.201,'#ffd6be'],[.434,.454,.542,.242,'#bc2147'],
        [.774,.866,.332,.309,'#ffe1bf'],[.852,1.47,-.017,.163,'#d32c55']])
        flower('rose',x,y,z,r,c);
      for(const [x,y,z] of [[-1.085,.981,.075],[.64,1.81,.03],[1.097,1.285,.05],[-.402,1.79,-.19]])
        flower('bud',x,y,z,.14,'#ee4464',x*.45);
      cluster('star',-1.089,1.516,.026,.096,'#ffe9c9');
      cluster('star',.991,1.558,-.148,.082,'#fff2d9');
      break;

    case 'sunflower':
      for(const [x,y] of [[-1.061,1.06],[1.005,1.08],[-.7,1.62],[.717,1.54]])
        spray(x,y,-.23,green,'oak',.368);
      for (const [x,y] of [[-1.233,1.393],[-.932,1.604],[-.596,1.836],[-.151,1.852],
        [.61,1.835],[.919,1.639],[1.206,1.396]]) grain(x,y,-.31,'wheat',x*.07);
      for (const [x,y,z,r] of [[-.876,1.115,.182,.209],[.722,.684,.29,.211],
        [.885,1.289,.082,.148],[-.537,.448,.468,.185],[.281,.325,.5,.14]])
        flower('daisy',x,y,z,r,'#ffefc7');
      flower('aster',-.781,.783,.37,.19,'#669dff');
      flower('aster',.842,1.025,.164,.225,'#4072ec');
      flower('aster',.027,.376,.501,.165,'#558eff');
      break;

    case 'lily':
      for(const [x,y,z,w] of [[-1.289,1.612,-.33,.179],[-.809,2.075,-.365,.133],
        [-.394,1.87,-.34,.077],[.287,1.817,-.42,.124],[.908,1.74,-.31,.126],
        [1.348,1.324,-.238,.163],[-.986,.91,.213,.166],[.79,.857,.139,.199]])
        lance(x,y,z,w,jade);
      flower('lilyBud',-.997,1.588,-.083,.249,'#ffad52',-.435);
      flower('lilyBud',-.502,1.888,-.173,.196,'#ffc37a',-.22);
      flower('lilyBud',1.037,1.237,-.073,.175,'#ff9b45',.8);
      cluster('orchid',1.061,1.654,.083,.212,'#fff1bb');
      cluster('orchid',-.861,.966,.271,.177,'#ffdc87');
      flower('orchid',.477,.472,.491,.228,'#fff9dc');
      flower('orchid',.044,.281,.53,.116,'#ffd371');
      break;

    case 'dahlia':
      for(const [x,y] of [[-1.137,1.12],[-.727,1.673],[-.34,1.916],[.376,1.93],
        [.792,1.677],[1.098,1.286]]) spray(x,y,-.295,wine,'oak',.355);
      for (const [x,y,z,r,color] of [[-.969,1.181,.117,.331,'#ff9f6e'],[-.678,.624,.451,.371,'#e04b75'],
        [.75,.761,.321,.359,'#ffce8c'],[1.013,1.345,-.034,.294,'#ea668e'],[.157,.366,.541,.264,'#ff9f81'],
        [-.792,1.59,-.125,.258,'#b92a58']]) flower('ball',x,y,z,r,color);
      for(const side of [-1,1]) {
        const branch=stem(move(1.21*side,1.256,-.01),.014,.201*side);
        for(let i=0;i<16;i++) {
          const f=i/16;
          head('grain',branch(.638+.35*f),.118-.036*f,pick(wine),i%2?.74:-.74);
        }
      }
      break;

    case 'cornflower':
      for(const [x,y] of [[-1.144,1.135],[-.616,1.717],[1.117,1.012],[.77,1.547]])
        spray(x,y,-.214,jade,'fern',.27);
      for(const [x,y] of [[-1.192,1.539],[-.769,1.703],[-.47,1.94],[.525,1.873],[1.146,1.45]])
        grain(x,y,-.153,'lavender',-.16*x);
      for(const [x,y] of [[-.902,1.596],[.173,1.973],[.871,1.81],[1.209,1.241]])
        grain(x,y,-.351,'oat',.13*x);
      for(const [x,y,z] of [[-.98,1.28,.144],[.868,1.26,.123],[-.563,.64,.36],[.609,.632,.352]])
        cluster('daisy',x,y,z,.119,'#fffbea');
      flower('aster',.824,.855,.326,.22,'#6da9f8');
      flower('aster',-.78,.89,.309,.198,'#468af6');
      break;

    case 'poppy':
      for(const [x,y] of [[-1.132,1.244],[-.722,1.588],[1.141,1.261],[.812,1.36]])
        spray(x,y,-.263,green,'fern',.3);
      for(const [x,y,z,r] of [[-.958,1.663,-.145,.162],[.653,1.795,-.198,.14],
        [1.037,1.257,.013,.117],[-.72,.748,.31,.146]])
        flower('pod',x,y,z,r,'#809d74',x*.44);
      for(const [x,y] of [[-1.201,1.254],[-.568,1.989],[.259,1.947],[.922,1.561]])
        grain(x,y,-.359,'oat',-.33*x);
      flower('bud',-1.078,1.162,.135,.186,'#f52025',-.784);
      flower('bud',.87,.947,.244,.179,'#ff4134',.591);
      cluster('daisy',-1.159,1.286,.04,.142,'#ffdf88');
      cluster('daisy',.85,1.513,.021,.121,'#fff6c6');
      flower('daisy',-.357,.466,.545,.147,'#ffe7a7');
      flower('daisy',.382,.476,.517,.173,'#fff1cb');
      break;

    case 'lotus':
      for (const [x,y,z,r] of [[-.827,1.245,-.345,.579],[.723,1.334,-.356,.568],
        [-.764,.821,.081,.447],[.784,.836,.069,.45],[-.117,1.707,-.541,.375]]) {
        const p=move(x,y,z);
        stem(p,.019);
        head('pad',p,r,pick(jade),x*.53);
      }
      for(const [x,y] of [[-.936,1.956],[-.585,2.02],[.613,1.999],[1.171,1.619]])
        lance(x,y,-.446,.038,jade);
      flower('lilyBud',-.838,1.6,.083,.238,'#fa91ac',-.29);
      flower('lilyBud',1.063,1.193,.141,.181,'#ffc1bf',.555);
      flower('plate',.825,1.686,-.124,.147,'#d9b255',.32);
      flower('plate',-.611,.608,.433,.148,'#e7b967',-.41);
      flower('star',-.377,.482,.565,.176,'#fff0e6');
      flower('star',.473,.538,.512,.203,'#ffdad9');
      break;

    case 'blossom':
      cherries(-1.121,1.385,-.097,-.384);
      cherries(-.643,1.762,-.254,.187);
      cherries(.523,1.93,-.384,.052);
      cherries(1.14,1.723,-.157,-.251);
      cherries(1.136,.994,.09,.252);
      for (const x of [-.834,.807]) {
        cluster('cherry',x,.944,.313,.153,'#ffbacb');
        flower('cherry',x*.721,.585,.384,.196,'#ffe4dc');
      }
      flower('cherry',-.135,.422,.559,.162,'#ffcbdb');
      break;
  }

  // A low collar covers the stem junction. Each species has a different
  // leaf habit, from the divided field foliage to a broad blue-green pad.
  const profile={
    rose:['ivy',green,.121],sunflower:['oak',green,.153],lily:['sword',jade,.085],
    dahlia:['oak',wine,.118],cornflower:['point',jade,.059],poppy:['fern',green,.071],
    lotus:['coin',jade,.164],blossom:['point',green,.079],
  }[specimen.variety];
  if(profile) {
    const [type,palette,width]=profile;
    for (let i=0;i<8;i++) {
      const s=i%2 ? 1 : -1, f=i/8;
      const base=[s*(.052+f*.204),.167+.241*f,.481-f*.181];
      const len=type==='sword' ? .72 : .492;
      blade(type,base,[s*len*(.66+f*.544),vary(.226)+.129+f*.067,.084],width,pick(palette));
    }
  }
  return {stems,blades,heads};
}
